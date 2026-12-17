import { createFileRoute } from "@tanstack/react-router";
import { canonicalUrl, alternateLinks } from "@/lib/seo";
import { Policy } from "@/components/Policy";
export const Route = createFileRoute("/fr/refund")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Politique de remboursement - Cameroun" },
      {
        name: "description",
        content:
          "Politique de remboursement StudySpark Premium via Fapshi pour le Cameroun. Tarifs FCFA, Mobile Money, fenêtre 7 jours, assistance.",
      },
      { property: "og:title", content: "StudySpark Remboursement et annulation" },
      {
        property: "og:description",
        content:
          "Remboursement Premium StudySpark via Fapshi au Cameroun : FCFA, 7 jours, assistance.",
      },
      { property: "og:url", content: canonicalUrl("/fr/refund") },
      { property: "og:locale", content: "fr_CM" },
      { property: "og:locale:alternate", content: "en_CM" },
      { property: "og:image", content: canonicalUrl("/og-image.png") },
      { name: "twitter:title", content: "StudySpark Remboursement" },
      {
        name: "twitter:description",
        content: "Politique de remboursement StudySpark pour les élèves du Cameroun.",
      },
      { name: "twitter:image", content: canonicalUrl("/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/fr/refund") },
      ...alternateLinks("/refund", "/fr/refund"),
    ],
  }),
  component: () => <Policy page="refund" fr={true} />,
});
