import { it, expect } from "vitest";
import { indexQuestions } from "./question-index";
it("keeps numeric progress keys and distinguishes section labels", () => {
  const x = indexQuestions(
    "**G1.** Read\n**V1.** Write\n**Q2.** Test\n**Exercice A1.**\n**Exercice 2.1 — Titre**\n## CORRIGÉ TYPE\n**G1.** Answer\nQ7. Answer",
  );
  expect(x.count).toBe(5);
  expect(x.markdown.match(/### Q\d+/g)).toEqual(["### Q1", "### Q3", "### Q2", "### Q4", "### Q5"]);
  expect(x.markdown).toContain("Exercice 2.1 — Titre");
});

it("counts distinct question keys and mixed sections without rebuilding text", async () => {
  const { indexQuestions, countStructuralQuestions } = await import("./question-index");
  for (const sample of [
    "",
    "### Q01\nQ1. repeat\nExercice 1.2\n### Q3\n# Correction\nQ4.",
    "G1. Test\nV1) next\n**Question 7**\nQ. 7\n## Barème\nQ9",
    "### Question 3\n## Answer key\nExercice 1",
  ]) {
    expect(countStructuralQuestions(sample)).toBe(indexQuestions(sample).count);
  }
});
