import { createFileRoute } from "@tanstack/react-router";
import { Plans } from "@/components/Plans";
import { alternateLinks, canonicalUrl, OG_IMAGE_URL } from "@/lib/seo";
const description =
  "Compare les exercices gratuits et Premium. Accès d’un mois à 1 500 FCFA ou d’un an à 12 000 FCFA sans renouvellement automatique.";
export const Route = createFileRoute("/fr/tarifs")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "Tarifs StudySpark - Révision BEPC, Probatoire et Baccalauréat" },
      { name: "description", content: description },
      {
        property: "og:title",
        content: "Tarifs StudySpark pour les élèves francophones du Cameroun",
      },
      { property: "og:description", content: description },
      { property: "og:url", content: canonicalUrl("/fr/tarifs") },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "fr_CM" },
      { property: "og:locale:alternate", content: "en_CM" },
      { property: "og:image", content: OG_IMAGE_URL },
      {
        property: "og:image:alt",
        content: "Tarifs StudySpark pour la révision au Cameroun",
      },
      { name: "twitter:title", content: "Tarifs StudySpark - Révision Cameroun" },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/fr/tarifs") },
      ...alternateLinks("/pricing", "/fr/tarifs"),
    ],
  }),
  component: Plans,
});
