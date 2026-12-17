import { useEffect, useMemo, useState } from "react";
import type { StudentProfile, Subject, Topic } from "@/lib/study-reference-data";
import { topicFromRow, type TopicRow } from "@/lib/database";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export type CourseDocument = {
  id: string;
  topicId: string;
  subject: Subject;
  title: string;
  language: StudentProfile["language"];
  level: StudentProfile["level"];
  classLevels: StudentProfile["classLevel"][];
  series: StudentProfile["series"][];
  questionCount?: number;
  topicCount?: number;
  wordCount?: number;
  markdownContent: string;
  updatedAt: string;
  accessStatus: "free_preview" | "premium" | "premium_locked";
  contentKind: "course" | "textbook" | "paper" | "cheatsheet";
  isLocked: boolean;
};

type ContentState = {
  topics: Topic[];
  documents: CourseDocument[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
};

function matchesProfile(profile: StudentProfile, topic: Topic) {
  return (
    topic.level === profile.level &&
    topic.classLevels.includes(profile.classLevel) &&
    topic.series.includes(profile.series) &&
    profile.subjects.includes(topic.subject)
  );
}

// Pending work belongs to this profile instance. A new login or profile change
// gets a new object even when the subject list and plan happen to match.
type Scope = {
  includeContent?: boolean;
  documentId?: string;
  kind?: CourseDocument["contentKind"];
  summary?: boolean | "outline";
  topics?: boolean;
};
const empty: ContentState = {
  topics: [],
  documents: [],
  loading: false,
  loaded: true,
  error: null,
};
const pending = new WeakMap<StudentProfile, Map<string, Promise<ContentState>>>();
export async function requestContent(
  profile: StudentProfile,
  { summary = false, includeContent = true, documentId, kind, topics: needTopics = false }: Scope,
): Promise<ContentState> {
  if (!supabase) return empty;
  const client = supabase;
  let documentsRequest = client.rpc(
    summary === "outline"
      ? "study_course_outlines"
      : summary
        ? "study_document_summaries"
        : includeContent
          ? "list_allowed_course_documents"
          : "list_allowed_course_documents_meta",
  );
  if (documentId) documentsRequest = documentsRequest.eq("id", documentId);
  if (kind) documentsRequest = documentsRequest.eq("content_kind", kind);
  const [topicsResult, documentsResult] = await Promise.all([
    needTopics
      ? client
          .from("topics")
          .select(
            "id, subject, title, description, level, class_levels, series, question_count, estimated_minutes",
          )
          .eq("level", profile.level)
          .contains("class_levels", [profile.classLevel])
          .contains("series", [profile.series])
          .in("subject", profile.subjects)
      : { data: [], error: null },
    documentsRequest,
  ]);
  const error = topicsResult.error ?? documentsResult.error;
  if (error) return { ...empty, error: error.message };
  const topics = ((topicsResult.data ?? []) as TopicRow[])
    .map(topicFromRow)
    .filter((t) => matchesProfile(profile, t));
  let documents = (
    (documentsResult.error ? [] : (documentsResult.data ?? [])) as Record<string, unknown>[]
  ).map((row): CourseDocument => ({
    id: String(row.id),
    topicId: String(row.topic_id ?? ""),
    subject: row.subject as Subject,
    title: String(row.title ?? ""),
    language: row.language as StudentProfile["language"],
    level: row.level as StudentProfile["level"],
    classLevels: (row.class_levels ?? []) as StudentProfile["classLevel"][],
    series: (row.series ?? []) as StudentProfile["series"][],
    questionCount: row.question_count == null ? undefined : Number(row.question_count),
    topicCount: row.topic_count == null ? undefined : Number(row.topic_count),
    wordCount: row.word_count == null ? undefined : Number(row.word_count),
    markdownContent: String(row.markdown_content ?? row.outline ?? ""),
    updatedAt: String(row.updated_at ?? ""),
    accessStatus:
      row.access_status === "premium" || row.access_status === "premium_locked"
        ? row.access_status
        : "free_preview",
    contentKind:
      row.content_kind === "textbook" ||
      row.content_kind === "paper" ||
      row.content_kind === "cheatsheet"
        ? row.content_kind
        : "course",
    isLocked: Boolean(row.is_locked),
  }));

  documents = documents.filter((document) => {
    return (
      document.level === profile.level &&
      document.classLevels.includes(profile.classLevel) &&
      document.series.includes(profile.series) &&
      profile.subjects.includes(document.subject) &&
      document.language === profile.language
    );
  });

  return { ...empty, topics, documents };
}
export function useStudyContent(profile: StudentProfile | null, options: Scope = {}) {
  const { summary = false, includeContent = true, documentId, kind, topics = false } = options;
  const key = JSON.stringify([summary, includeContent, documentId, kind, topics]);
  const [result, setResult] = useState<{
    profile: StudentProfile;
    key: string;
    state: ContentState;
  }>();
  const enabled = Boolean(profile && supabaseConfigured() && supabase);
  useEffect(() => {
    if (!profile || !enabled) {
      setResult(undefined);
      return;
    }
    let active = true;
    const pool = pending.get(profile) ?? new Map<string, Promise<ContentState>>();
    pending.set(profile, pool);
    let request = pool.get(key);
    if (!request) {
      request = requestContent(profile, { summary, includeContent, documentId, kind, topics })
        .catch(() => ({ ...empty, error: "Could not load study content." }))
        .finally(() => pool.delete(key));
      pool.set(key, request);
    }
    request.then((state) => {
      if (active) setResult({ profile, key, state });
    });
    return () => {
      active = false;
    };
  }, [profile, enabled, key, summary, includeContent, documentId, kind, topics]);
  const state = !enabled
    ? empty
    : result && result.profile === profile && result.key === key
      ? result.state
      : { ...empty, loading: true, loaded: false };
  const subjects = useMemo(
    () =>
      profile
        ? profile.subjects.filter((subject) =>
            state.topics.some((topic) => topic.subject === subject),
          )
        : [],
    [profile, state.topics],
  );

  return {
    ...state,
    subjects: subjects as Subject[],
    enabled: Boolean(profile && supabaseConfigured() && supabase),
  };
}
