import { it, expect, vi } from "vitest";
import { adminDocuments } from "./admin-documents";
import { supabase } from "./supabase";
vi.mock("./supabase", () => ({ supabase: { rpc: vi.fn() } }));
function mock(rows: string[], error?: string) {
  const query = {
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    data: rows.map((id) => ({ id })),
    error: error ? { message: error } : null,
  };
  vi.mocked(supabase!.rpc).mockReturnValueOnce(query as never);
  return query;
}
it("continues after a capped result and never downloads all paper bodies", async () => {
  const first = mock(["a", "b"]);
  const second = mock(["c"]);
  mock([]);
  expect(await adminDocuments(true)).toHaveLength(3);
  expect(first.select.mock.calls[0][0]).not.toContain("markdown_content");
  expect(first.eq).toHaveBeenCalledWith("content_kind", "paper");
  expect(second.gt).toHaveBeenCalledWith("id", "b");
  expect(supabase!.rpc).toHaveBeenCalledWith("admin_list_course_documents", {
    status_filter: "published",
  });
});
it("fetches only the selected published paper", async () => {
  const q = mock(["a"]);
  await adminDocuments(true, "a");
  expect(q.eq).toHaveBeenCalledWith("id", "a");
  expect(q.select).toHaveBeenCalledWith("*");
});
it("never substitutes a partial list on permission errors", async () => {
  mock(["a"]);
  mock([], "denied");
  await expect(adminDocuments()).rejects.toThrow("denied");
});
