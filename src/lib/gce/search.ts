import { createServerFn } from "@tanstack/react-start";
import { alternateLinks, canonicalUrl, OG_IMAGE_URL } from "@/lib/seo";

export const levels = [
  "form5",
  "lower",
  "upper",
  "sixth",
  "mixed",
  "igcse",
  "alevel",
  "other",
] as const;
export const pageSize = 18;
export type GceQuery = {
  q?: string;
  level?: string;
  subject?: string;
  kind?: string;
  year?: string;
  page?: number;
};
export function parseSearch(value: Record<string, unknown>): GceQuery {
  const result: GceQuery = {};
  for (const k of ["q", "level", "subject", "kind", "year"] as const) {
    const v = value[k];
    if (typeof v === "string" || typeof v === "number") {
      const text = String(v).trim().slice(0, 90);
      if (text) result[k] = text;
    }
  }
  if (result.level && ![...levels, "supplements", "cameroon"].some((l) => l === result.level))
    delete result.level;
  if (typeof value.page === "number" || typeof value.page === "string") {
    const n = Number(value.page);
    if (Number.isSafeInteger(n) && n > 1) result.page = Math.min(10000, n);
  }
  return result;
}
export const loadGce = createServerFn({ method: "GET" })
  .validator((input: GceQuery) => parseSearch(input ?? {}))
  .handler(async ({ data }) => {
    const { searchCatalog } = await import("./catalog.server");
    return searchCatalog(data);
  });
export function gceHead(fr: boolean) {
  const title = fr
    ? "GCE Cameroun | Sujets, corrigés et fiches PDF gratuits – StudySpark"
    : "Free Cameroon GCE Past Papers, Notes & PDFs | StudySpark";
  const description = fr
    ? "Téléchargez gratuitement des sujets du GCE, des examens blancs et des fiches de révision pour Form 5, Lower Sixth et Upper Sixth. Sans inscription."
    : "Download free Cameroon GCE O Level and A Level past papers, mock exams, revision notes and marking guides for Form 5 and Sixth Form. No login needed.";
  const url = canonicalUrl(fr ? "/fr/gce" : "/gce");
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:locale", content: fr ? "fr_CM" : "en_CM" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: url }, ...alternateLinks("/gce", "/fr/gce")],
  };
}
