import { useEffect, useState } from "react";
import { adminDocuments } from "@/lib/admin-documents";
import { useSupabaseUser } from "./use-supabase-user";
import type { CourseDocument } from "./use-study-content";
import { useRoles } from "./use-roles";

// Admin results are scoped to this session and never stored in the learner cache.
// The database independently checks admin access for every call.
export function useAdminPapers(documentId?: string) {
  const { user, loaded: ready } = useSupabaseUser();
  const { roles, loaded: resolved } = useRoles();
  const loaded = ready && resolved;
  const enabled =
    loaded && roles.some((role) => role === "platform_admin" || role === "content_admin");
  const key = enabled ? JSON.stringify([user?.id, documentId]) : "";
  const [state, setState] = useState<{
    key: string;
    documents: CourseDocument[];
    error: string | null;
  }>();
  useEffect(() => {
    if (!key) {
      setState(undefined);
      return;
    }
    let active = true;
    adminDocuments(true, documentId)
      .then((rows) => {
        if (!active) return;
        const documents = rows.map((r): CourseDocument => ({
          id: String(r.id),
          topicId: String(r.topic_id ?? ""),
          subject: r.subject as CourseDocument["subject"],
          title: String(r.title),
          language: r.language as CourseDocument["language"],
          level: r.level as CourseDocument["level"],
          classLevels: (r.class_levels ?? []) as CourseDocument["classLevels"],
          series: (r.series ?? []) as CourseDocument["series"],
          markdownContent: String(r.markdown_content ?? ""),
          updatedAt: String(r.updated_at),
          accessStatus: "premium",
          contentKind: "paper",
          isLocked: false,
        }));
        setState({ key, documents, error: null });
      })
      .catch((err) => {
        if (active) setState({ key, documents: [], error: err.message });
      });
    return () => {
      active = false;
    };
  }, [key, documentId]);
  const result = key && state?.key === key ? state : null;
  return {
    enabled,
    loading: !loaded || (enabled && !result),
    documents: result?.documents ?? [],
    error: result?.error,
  };
}
