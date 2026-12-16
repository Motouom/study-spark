import { it, expect } from "vitest";
import { quickReply, isBriefQuestion } from "./quick-chat";
it("answers greetings and integer arithmetic locally", () => {
  expect(quickReply("Hi!")).toContain("Hi");
  expect(quickReply("Bonjour")).toContain("Bonjour");
  expect(quickReply("What is 12 × 7?")).toContain("84");
  expect(quickReply("12/-3")).toContain("-4");
});
it("does not guess at fractions or interpret arbitrary input", () => {
  for (const q of ["5/0", "1/3", "3 + 5 * 2", "2 + 5.1", "hello, explain gravity", "2**8", "2+3!"])
    expect(quickReply(q)).toBeNull();
});
it("keeps progress and detailed tasks on the contextual route", () => {
  for (const q of [
    "My last score?",
    "Help me review physics",
    "Mes progrès ?",
    "Prove this",
    "Plan my week",
  ])
    expect(isBriefQuestion(q)).toBe(false);
  expect(isBriefQuestion("What is photosynthesis?")).toBe(true);
});
