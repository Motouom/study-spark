import { beforeEach, expect, it, vi } from "vitest";
import type { StudentProfile } from "@/lib/study-reference-data";
import { requestContent } from "./use-study-content";
const api = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), eq: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: api, supabaseConfigured: () => true }));
const profile = {
  level: "advanced",
  classLevel: "upper_sixth",
  language: "english",
  subjects: ["Mathematics"],
  series: "science",
} as unknown as StudentProfile;
beforeEach(() => {
  vi.clearAllMocks();
  api.rpc.mockReturnValue({ eq: api.eq, data: [], error: null });
  api.eq.mockReturnValue({ data: [], error: null });
});
it("restricts the learner reader to the requested document without fetching the topics table", async () => {
  await requestContent(profile, { documentId: "test-id" });
  expect(api.rpc).toHaveBeenCalledWith("list_allowed_course_documents");
  expect(api.eq).toHaveBeenCalledWith("id", "test-id");
  expect(api.from).not.toHaveBeenCalled();
});
it("asks only for cheatsheets and retains headings for progress", async () => {
  api.eq.mockReturnValueOnce({
    data: [
      {
        id: "sheet",
        level: profile.level,
        class_levels: [profile.classLevel],
        language: profile.language,
        series: [profile.series],
        subject: profile.subjects[0],
        content_kind: "cheatsheet",
        markdown_content: "## Prices",
      },
    ],
    error: null,
  });
  const result = await requestContent(profile, { kind: "cheatsheet" });
  expect(api.eq).toHaveBeenCalledWith("content_kind", "cheatsheet");
  expect(result.documents[0].markdownContent).toBe("## Prices");
});
it("surfaces metadata failures without retrying with all document bodies", async () => {
  api.rpc.mockReturnValueOnce({ data: null, error: { message: "offline" } });
  const result = await requestContent(profile, { includeContent: false });
  expect(api.rpc).toHaveBeenCalledExactlyOnceWith("list_allowed_course_documents_meta");
  expect(result.error).toBe("offline");
  expect(result.documents).toEqual([]);
});
it("loads summary counts without document bodies", async () => {
  api.rpc.mockReturnValueOnce({
    data: [
      {
        id: "p",
        level: profile.level,
        class_levels: [profile.classLevel],
        language: profile.language,
        series: [profile.series],
        subject: profile.subjects[0],
        content_kind: "paper",
        question_count: 50,
      },
    ],
    error: null,
  });
  const result = await requestContent(profile, { summary: true });
  expect(api.rpc).toHaveBeenCalledExactlyOnceWith("study_document_summaries");
  expect(result.documents[0]).toMatchObject({ markdownContent: "", questionCount: 50 });
});
