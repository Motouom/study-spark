import { createFileRoute } from "@tanstack/react-router";
import { Help } from "@/components/PublicShell";
import { canonicalUrl, alternateLinks, OG_IMAGE_URL } from "@/lib/seo";
export const Route = createFileRoute("/fr/aide")({
  head: () => ({
    meta: [
      { title: "Aide et contact StudySpark" },
      {
        name: "description",
        content:
          "Contacte StudySpark sans compte pour un paiement, une correction ou un problème de connexion.",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:url", content: canonicalUrl("/fr/aide") },
      { property: "og:title", content: "Aide et contact StudySpark" },
      { property: "og:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/fr/aide") },
      ...alternateLinks("/help", "/fr/aide"),
    ],
  }),
  component: () => <Help fr={true} about={false} />,
});
