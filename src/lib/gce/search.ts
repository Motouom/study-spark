import { alternateLinks, canonicalUrl, OG_IMAGE_URL } from "@/lib/seo";

export function gceHead(fr: boolean) {
  const title = fr
    ? "Révision du GCE au Cameroun | Exercices gratuits – StudySpark"
    : "Cameroon GCE Revision | Free Practice & Study Guides – StudySpark";
  const description = fr
    ? "Révisez le GCE avec les exercices originaux de StudySpark, une fiche de mathématiques à télécharger et des guides en anglais pour le O Level et le A Level."
    : "Practise percentages with worked answers, download a free StudySpark worksheet and explore revision guides for Cameroon GCE O Level and A Level.";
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
