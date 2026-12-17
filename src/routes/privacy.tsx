import { createFileRoute } from "@tanstack/react-router";
import { canonicalUrl, alternateLinks } from "@/lib/seo";
import { Policy } from "@/components/Policy";
export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Privacy Policy - Cameroon GCE and Francophone revision" },
      {
        name: "description",
        content:
          "StudySpark Privacy Policy: account data, learning progress, analytics, and AI usage for Cameroon students. How we use Fapshi, Supabase, and anonymized analytics.",
      },
      {
        property: "og:title",
        content: "StudySpark Privacy Policy",
      },
      {
        property: "og:description",
        content:
          "StudySpark Privacy Policy for Cameroon students using GCE, BEPC, Probatoire, and Baccalauréat revision platform.",
      },
      { property: "og:url", content: canonicalUrl("/privacy") },
      { property: "og:image", content: canonicalUrl("/og-image.png") },
      { property: "og:image:alt", content: "StudySpark Privacy Policy" },
      { name: "twitter:title", content: "StudySpark Privacy Policy" },
      {
        name: "twitter:description",
        content:
          "StudySpark Privacy Policy for Cameroon students using GCE, BEPC, Probatoire, and Baccalauréat revision platform.",
      },
      { name: "twitter:image", content: canonicalUrl("/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/privacy") },
      ...alternateLinks("/privacy", "/fr/privacy"),
    ],
  }),
  component: () => <Policy page="privacy" fr={false} />,
});
