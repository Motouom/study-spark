import { afterEach, expect, it, vi } from "vitest";
import { normalizeProfile } from "./profile";
import { afterSignIn, finishPricing, rememberPricing } from "./return-to";
import { dayInCameroon, weeklyCounts } from "@/components/ExamPlan";
import type { StructuralQuestionProgress } from "@/hooks/use-structural-progress";
import { entries } from "./revision-directory";
import { resourceFor } from "./revision-resources";
import { topic } from "@/components/FreeTopic";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("keeps regional suggestions but discards previously cached coordinates", () => {
  expect(
    normalizeProfile({ locationLatitude: 4, locationLongitude: 8, region: "West" }),
  ).toMatchObject({ locationLatitude: null, locationLongitude: null, region: "West" });
});
it("returns to the intended price page once, rejects external links and expires", () => {
  const map = new Map();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => map.get(k),
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
  });
  vi.useFakeTimers();
  rememberPricing("/fr/tarifs", true);
  expect(afterSignIn()).toBe("/fr/tarifs");
  expect(finishPricing()).toBe(true);
  expect(afterSignIn()).toBe("/dashboard");
  rememberPricing("/pricing", false);
  expect(afterSignIn()).toBe("/pricing");
  vi.advanceTimersByTime(1800001);
  expect(afterSignIn()).toBe("/dashboard");
  map.set(
    "studyspark.pricing",
    JSON.stringify({ expires: Date.now() + 10000, path: "https://example.invalid" }),
  );
  expect(afterSignIn()).toBe("/dashboard");
});
it("handles private browsers with unavailable storage", () => {
  vi.stubGlobal("sessionStorage", {
    getItem: () => {
      throw Error();
    },
    setItem: () => {
      throw Error();
    },
  });
  rememberPricing("/pricing", false);
  expect(afterSignIn()).toBe("/dashboard");
  expect(finishPricing()).toBe(false);
});
it("checks the full bilingual lesson against independent solutions", () => {
  const correct = [
    12000 * 0.85,
    (6 / 25) * 100,
    (10 / 40) * 100,
    4800 / 0.8,
    Math.round((4 / 7) * 100),
    75 - 60,
    Math.round(5000 * 1.1 * 0.9),
    0.7 * 60 - 35,
  ];
  expect(topic.length).toBe(8);
  for (const [i, [en, fr, choices, n, a, b]] of topic.entries()) {
    expect(new Set(choices).size).toBe(4);
    expect(Number(choices[n].replace(/[^0-9]/g, ""))).toBe(correct[i]);
    for (const value of [en, fr, a, b]) expect(value.length).toBeGreaterThan(24);
  }
});
it("includes a worked answer for each correction exercise in both languages", () => {
  for (const e of entries.filter((e) => e.kind === "practice")) {
    const p = resourceFor(e);
    if (p.resource !== "practice") throw new Error(e.slug);
    expect(p.question.trim().length).toBeGreaterThan(10);
    expect(p.answer.trim().length).toBeGreaterThan(20);
  }
});
it("uses Cameroon dates and excludes stale, future and unmarked items from summaries", () => {
  const now = Date.parse("2026-12-16T23:01:00Z");
  expect(dayInCameroon(now)).toBe("2026-12-17");
  const items = ["passed", "failed", "failed", "started", "passed"].map((status, i) => ({
    status,
    updatedAt: new Date(now + [0, -100, -7 * 86400000, 0, 1][i]).toISOString(),
  })) as StructuralQuestionProgress[];
  expect(weeklyCounts(items, now)).toEqual({ pass: 1, review: 1 });
});
