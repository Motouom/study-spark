import { expect, it } from "vitest";
import { guides, topics } from "./guides";
import { entries, childrenOf, bySlug } from "./revision-directory";
import { resourceFor } from "./revision-resources";
const resources = entries.map(resourceFor);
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
it("publishes only title, block count and reader ID for each distinct paper", () => {
  const ids = new Set<string>(),
    questions = new Set<string>();
  for (const r of resources) {
    if (r.resource !== "subject") continue;
    const children = childrenOf(r.slug).map(resourceFor);
    expect(children).toHaveLength(1);
    const practice = children[0];
    if (practice.resource !== "practice") throw Error(r.slug);
    expect(practice.fr).toBe(r.fr);
    expect(r.papers).toContainEqual(practice.paper);
    expect(questions.has(practice.question)).toBe(false);
    questions.add(practice.question);
    expect(practice.answer.length).toBeGreaterThan(10);
    for (const p of r.papers) {
      expect(Object.keys(p).sort()).toEqual(["count", "id", "title"]);
      expect(p.id).toMatch(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(Number.isInteger(p.count) && p.count > 0).toBe(true);
    }
  }
  expect(ids.size).toBeGreaterThanOrEqual(336);
  expect(questions.size).toBeGreaterThanOrEqual(53);
});
