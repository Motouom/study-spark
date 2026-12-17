import { createHash } from "node:crypto";
import { afterEach, describe, it, expect, vi } from "vitest";
import { downloadPdf } from "./download.server";
import { getRecord } from "./catalog.server";
vi.mock("./catalog.server", () => ({ getRecord: vi.fn() }));
const body = "%PDF-1.4\n%%EOF",
  url = "https://camgceb.org/example.pdf";
const record = {
  sha: createHash("sha256").update(body).digest("hex"),
  label: "example",
  item: {
    url,
    backup: undefined,
    title: "Exam 1",
    id: "test",
    bytes: body.length,
    level: "upper" as const,
    subject: "Physics",
    source: "Board",
    pages: 1,
    year: "2024",
    kind: "Exam papers",
  },
};
const run = () => downloadPdf("test", new AbortController().signal);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
describe("guest downloads", () => {
  it("accepts only catalogue IDs", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect((await run()).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("serves the approved bytes with an attachment filename and no login", async () => {
    vi.mocked(getRecord).mockReturnValue(record);
    const fetcher = vi.fn().mockResolvedValue(new Response(body));
    vi.stubGlobal("fetch", fetcher);
    const res = await run();
    expect(fetcher).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ credentials: "omit", redirect: "manual" }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="Exam 1.pdf"');
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.text()).toBe(body);
  });
  it.each([body + "x", body.slice(1), body.replace("1", "2")])(
    "rejects changed downloads",
    async (altered) => {
      vi.mocked(getRecord).mockReturnValue(record);
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(altered)));
      expect((await run()).status).toBe(502);
    },
  );
  it("only uses the original address if the publisher redirects", async () => {
    vi.mocked(getRecord).mockReturnValue(record);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.redirect("https://example.org")));
    const res = await run();
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(url);
  });
});
