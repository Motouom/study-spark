import { createServerFn } from "@tanstack/react-start";
import { bySlug } from "./revision-directory";
import { paperTarget, cleanPapers } from "./revision-resources";

export const loadPreviews = createServerFn({ method: "GET" })
  .validator((slug: string) => {
    if (typeof slug !== "string" || !bySlug(slug)) throw new Error("Unknown revision page");
    return slug;
  })
  .handler(async ({ data: slug }) => {
    const target = paperTarget(bySlug(slug)!);
    if (!target) return [];
    try {
      const { getServiceSupabase } = await import("./server-supabase");
      const { data, error } = await getServiceSupabase()
        .rpc("revision_paper_previews", target)
        .abortSignal(AbortSignal.timeout(4500));
      if (error) throw error;
      return cleanPapers(data);
    } catch {
      console.warn("Revision previews unavailable", slug);
      return null;
    }
  });
