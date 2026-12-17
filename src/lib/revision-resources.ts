import catalog from "./revision-catalog.json";
import articles from "./revision-strategies.json" with { type: "json" };
import { childrenOf, bySlug, type Entry } from "./revision-directory";
export type Paper = { id: string; title: string; count: number };
type Subject = {
  subject: string;
  unit: string;
  method: string;
  example: string;
  trap: string;
};
type Practice = { focus: string; question: string; answer: string };

export function paperTarget(entry: Entry) {
  const parent = entry.kind === "practice" ? bySlug(entry.parent) : entry;
  if (!parent || parent.kind !== "subject") return null;
  const item = (catalog as Record<string, Subject | Practice>)[parent.slug];
  if (!item || !("subject" in item)) throw new Error("Missing subject");
  return { p_exam: parent.parent, p_subject: item.subject };
}
export function cleanPapers(rows: Paper[]): Paper[] {
  return rows.map(({ id, title, count }) => {
    if (
      !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
      typeof title !== "string" ||
      !title.trim() ||
      !Number.isInteger(count) ||
      count < 0
    )
      throw new Error("Invalid preview");
    return { id, title, count };
  });
}
export function resourceFor(entry: Entry, previews: Paper[] | null = []) {
  const papers = previews ?? [];

  const { slug, title, fr } = entry;
  const item: Subject | Practice | undefined = (catalog as Record<string, Subject | Practice>)[
    slug
  ];
  if (!item) {
    const article = articles.find((a) => a.slug === slug);
    if (!article) throw new Error("Missing revision article");
    return { ...entry, resource: "strategy" as const, ...article };
  }
  if ("subject" in item) {
    const related = childrenOf(slug).find((e) => e.kind === "practice");
    const task = related ? (catalog as Record<string, Subject | Practice>)[related.slug] : null;
    const description = fr
      ? `${title} · ${item.unit}. Exemple expliqué, méthode de résolution et erreur à éviter.`
      : `${title} practice on ${item.unit.toLowerCase()}. Study a worked example and learn how to avoid a common mistake.`;
    return {
      ...entry,
      ...item,
      resource: "subject" as const,
      exercise: task && "answer" in task ? task : null,
      description,
      papers,
      unavailable: previews === null,
    };
  }
  return {
    ...entry,
    ...item,
    resource: "practice" as const,
    papers: papers.slice(0, 1),
    unavailable: previews === null,
    description: fr
      ? `${title}. Exercice gratuit avec correction expliquée étape par étape pour vérifier ta méthode.`
      : `${title}. Try a free question, check your reasoning and compare your answer with the worked solution.`,
  };
}
