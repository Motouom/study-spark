import { createFileRoute } from "@tanstack/react-router";
import { canonicalUrl, alternateLinks } from "@/lib/seo";
import { Policy } from "@/components/Policy";
export const Route = createFileRoute("/fr/terms")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Conditions d'utilisation - Révision Cameroun" },
      {
        name: "description",
        content:
          "Conditions d'utilisation StudySpark pour les élèves du Cameroun : Premium, paiements Fapshi, contenu protégé et avertissement IA.",
      },
      { property: "og:title", content: "StudySpark Conditions d'utilisation" },
      {
        property: "og:description",
        content:
          "Conditions d'utilisation pour la révision GCE, BEPC, Probatoire et Baccalauréat au Cameroun.",
      },
      { property: "og:url", content: canonicalUrl("/fr/terms") },
      { property: "og:locale", content: "fr_CM" },
      { property: "og:locale:alternate", content: "en_CM" },
      { property: "og:image", content: canonicalUrl("/og-image.png") },
      { name: "twitter:title", content: "StudySpark Conditions d'utilisation" },
      {
        name: "twitter:description",
        content: "Conditions d'utilisation StudySpark pour les élèves du Cameroun.",
      },
      { name: "twitter:image", content: canonicalUrl("/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/fr/terms") },
      ...alternateLinks("/terms", "/fr/terms"),
    ],
  }),
  component: () => <Policy page="terms" fr={true} />,
});
