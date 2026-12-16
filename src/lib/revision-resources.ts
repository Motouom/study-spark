import catalog from "./revision-catalog.json";
import articles from "./revision-strategies.json" with { type: "json" };
import type { Entry } from "./revision-directory";
type Paper = { id: string; title: string; count: number };
type Subject = {
  subject: string;
  unit: string;
  method: string;
  example: string;
  trap: string;
  papers: Paper[];
};
type Practice = { focus: string; question: string; answer: string; paper: Paper };
export function resourceFor(entry: Entry) {
  const { slug, title, fr } = entry;
  const item: Subject | Practice | undefined = (catalog as Record<string, Subject | Practice>)[
    slug
  ];
  if (!item) {
    const article = articles.find((a) => a.slug === slug);
    if (!article) throw new Error("Missing revision article");
    return { ...entry, resource: "strategy" as const, ...article };
  }
  if ("papers" in item) {
    const description = fr
      ? `${title} · ${item.unit}. Exemple expliqué, erreur à éviter et ${item.papers.length} sujet${item.papers.length > 1 ? "s" : ""} d’entraînement à explorer.`
      : `${title} practice questions on ${item.unit.toLowerCase()}. Study a worked example, check a common mistake and browse ${item.papers.length} practice set${item.papers.length === 1 ? "" : "s"}.`;
    return { ...entry, ...item, resource: "subject" as const, description };
  }
  return {
    ...entry,
    ...item,
    resource: "practice" as const,
    description: fr
      ? `${title}. Exercice corrigé en accès libre et aperçu du sujet de ${item.paper.count} blocs avec un plan de travail personnalisé.`
      : `${title}. Try a free question with a worked solution and plan a timed session for ${item.paper.count} question blocks.`,
  };
}
