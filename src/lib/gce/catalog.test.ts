import { describe, expect, it } from "vitest";
import { searchCatalog, getRecord } from "./catalog.server";
import { parseSearch } from "./search";

describe("public GCE catalogue", () => {
  it("paginates every distinct publisher PDF without sending the catalogue to the client", () => {
    const result = searchCatalog({});
    const mirrors = new Set<string>();
    const ids = new Set(),
      urls = new Set();
    expect(result.count).toBe(4547);
    expect(result.mainCount).toBe(4138);
    expect(result.items.length).toBe(18);
    for (let page = 1; page <= result.pageCount; page++) {
      for (const r of searchCatalog({ page }).items) {
        ids.add(r.id);
        urls.add(r.url);
        if (r.backup) {
          mirrors.add(r.backup);
          expect(new URL(r.backup).protocol).toEqual("https:");
        }
        if (
          !r.url.startsWith("https://") ||
          new URL(r.url).username ||
          new URL(r.url).password ||
          getRecord(r.id)?.item !== r ||
          r.pages < 1 ||
          r.bytes < 1
        )
          throw new Error("Invalid metadata " + r.id);
      }
    }
    expect(mirrors.size).toBe(184);
    for (const url of mirrors) expect(urls.has(url)).toBe(false);
    expect(ids.size).toBe(result.count);
    expect(urls.size).toBe(result.count);
    expect(JSON.stringify(result)).not.toContain(getRecord(result.items[0].id)!.sha);
  });
  it("filters exam years and subjects and includes the common Sixth papers in both classes", () => {
    const shared = searchCatalog({ level: "sixth" }).total;
    for (const level of ["lower", "upper"]) {
      const result = searchCatalog({ level });
      expect(result.total).toBeGreaterThan(shared);
      expect(result.items.every((x) => x.level === level || x.level === "sixth")).toBe(true);
    }
    const result = searchCatalog(
      parseSearch({ year: 2024, subject: "Biology", level: "form5", page: 99999 }),
    );
    expect(result.total).toBeGreaterThan(0);
    expect(result.page).toBe(result.pageCount);
    expect(
      result.items.every(
        (x) => x.year === "2024" && x.subject === "Biology" && x.level === "form5",
      ),
    ).toBe(true);
    expect(searchCatalog({ level: "supplements" }).total).toBe(409);
  });
  it("searches normalised titles and handles invalid and empty input", () => {
    const result = searchCatalog({
      q: "lower sixth complete",
      subject: "Computer Science",
      kind: "Revision notes",
    });
    expect(result.items[0].pages).toBe(380);
    const papers = searchCatalog({ q: "Biology Paper 2", year: "2024", level: "form5" });
    expect(papers.total).toBeGreaterThan(0);
    expect(papers.items.every((x) => /biology 2/i.test(x.title))).toBe(true);
    expect(searchCatalog({ q: "Biology P2", year: "2024", level: "form5" }).total).toBe(
      papers.total,
    );
    expect(searchCatalog({ q: "no-such-course-92817" }).total).toBe(0);
    expect(parseSearch({ page: -1, q: {}, kind: [], level: "__proto__" })).toEqual({});
  });
});
