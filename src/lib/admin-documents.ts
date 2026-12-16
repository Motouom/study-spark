import { supabase } from "@/lib/supabase";

type Row = Record<string, unknown>;
const fields =
  "id,topic_id,subject,title,language,level,class_levels,series,status,content_kind,curriculum_path,exam,content_year,source_type,source_reference,permission_status,review_status,content_version,change_note,updated_at";

// Page by a unique key, so a server row cap cannot silently truncate the catalogue.
export async function adminDocuments(publishedPapers = false, documentId?: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const rows: Row[] = [];
  let cursor = "";
  for (;;) {
    let query = supabase
      .rpc("admin_list_course_documents", publishedPapers ? { status_filter: "published" } : {})
      .select(documentId ? "*" : fields)
      .order("id")
      .limit(500);
    if (publishedPapers) query = query.eq("content_kind", "paper");
    if (documentId) query = query.eq("id", documentId);
    if (cursor) query = query.gt("id", cursor);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const page = (data ?? []) as unknown as Row[];
    if (!page.length) break;
    rows.push(...page);
    if (documentId) break;
    const next = String(page[page.length - 1].id);
    if (next <= cursor) throw new Error("Could not advance the document list.");
    cursor = next;
  }
  return rows.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
}
