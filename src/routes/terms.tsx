import { createFileRoute } from "@tanstack/react-router";
import { canonicalUrl, alternateLinks } from "@/lib/seo";
import { Policy } from "@/components/Policy";
export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Terms of Service - Cameroon GCE and Francophone revision" },
      {
        name: "description",
        content:
          "StudySpark Terms of Service for Cameroon students using GCE, BEPC, Probatoire, and Baccalauréat revision platform. Includes Premium, Fapshi payments, protected content, and AI disclaimer.",
      },
      {
        property: "og:title",
        content: "StudySpark Terms of Service",
      },
      {
        property: "og:description",
        content:
          "StudySpark Terms of Service for Cameroon students using GCE, BEPC, Probatoire, and Baccalauréat revision platform.",
      },
      { property: "og:url", content: canonicalUrl("/terms") },
      { property: "og:image", content: canonicalUrl("/og-image.png") },
      { property: "og:image:alt", content: "StudySpark Terms of Service" },
      { name: "twitter:title", content: "StudySpark Terms of Service" },
      {
        name: "twitter:description",
        content:
          "StudySpark Terms of Service for Cameroon students using GCE, BEPC, Probatoire, and Baccalauréat revision platform.",
      },
      { name: "twitter:image", content: canonicalUrl("/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/terms") },
      ...alternateLinks("/terms", "/fr/terms"),
    ],
  }),
  component: () => <Policy page="terms" fr={false} />,
});
