import directory from "./revision-directory.json" with { type: "json" };
import articles from "./revision-strategies.json" with { type: "json" };

export type Entry = {
  slug: string;
  title: string;
  fr: boolean;
  parent: string;
  kind: string;
};
export const entries: Entry[] = [
  ...directory,
  ...articles.map(({ slug, title, parent, fr }) => ({ slug, title, parent, fr, kind: "strategy" })),
];
export const childrenOf = (parent: string) => entries.filter((item) => item.parent === parent);
export const bySlug = (slug: string) => entries.find((item) => item.slug === slug);
