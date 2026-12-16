import { expect, it } from "vitest";
import { guides, topics } from "./guides";
import { entries, childrenOf, bySlug } from "./revision-directory";
import { resourceFor, paperTarget, cleanPapers } from "./revision-resources";
const resources = entries.map((e) => resourceFor(e));
it("connects every revision page to an exam in its language", () => {
  const all = [...guides, ...topics, ...resources];
  expect(new Set(all.map((x) => x.slug)).size).toBe(all.length);
  for (const r of resources) {
    expect(r.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const parent = bySlug(r.parent);
    expect(guides.find((x) => x.slug === (parent?.parent ?? r.parent))?.fr).toBe(r.fr);
    expect(r.description.length).toBeGreaterThan(45);
    if (r.resource === "strategy") {
      expect(r.sections.length).toBeGreaterThanOrEqual(3);
      for (const s of r.related) expect(all.find((x) => x.slug === s)?.fr).toBe(r.fr);
    }
  }
});
it("matches every practice to its subject and exam", () => {
  const seen = new Set();
  for (const entry of entries.filter((e) => e.kind === "subject")) {
    const target = paperTarget(entry);
    expect(target?.p_subject).toBeTruthy();
    expect(seen.has(JSON.stringify(target))).toBe(false);
    seen.add(JSON.stringify(target));
    const children = childrenOf(entry.slug);
    expect(children).toHaveLength(1);
    expect(paperTarget(children[0])).toEqual(target);
    expect(children[0].fr).toBe(entry.fr);
  }
  expect(seen.size).toBeGreaterThanOrEqual(53);
});
it("drops removed papers, rotates featured papers and never falls back to old data", () => {
  const subject = bySlug("gce-o-level-mathematics")!;
  const practice = childrenOf(subject.slug)[0];
  const a = { id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", title: "Set 1", count: 20 };
  const b = { ...a, id: "bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee", title: "Set 2" };
  const extra = { ...a, markdown_content: "private" };
  expect(cleanPapers([extra])).toEqual([a]);
  expect(resourceFor(subject, [a, b])).toMatchObject({ papers: [a, b] });
  expect(resourceFor(practice, [a, b])).toMatchObject({ papers: [a] });
  expect(resourceFor(practice, [b])).toMatchObject({ papers: [b] });
  for (const e of [subject, practice]) {
    expect(resourceFor(e, [])).toMatchObject({ papers: [], unavailable: false });
    expect(resourceFor(e, null)).toMatchObject({ papers: [], unavailable: true });
  }
});
