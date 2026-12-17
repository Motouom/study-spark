import { createFileRoute } from "@tanstack/react-router";
import { canonicalUrl, alternateLinks } from "@/lib/seo";
import { Policy } from "@/components/Policy";
export const Route = createFileRoute("/refund")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Refund & Cancellation Policy - Cameroon GCE and Francophone revision" },
      {
        name: "description",
        content:
          "StudySpark Refund & Cancellation Policy for Premium payments via Fapshi for Cameroon students. FCFA pricing, Mobile Money, 7-day window, and support contact.",
      },
      {
        property: "og:title",
        content: "StudySpark Refund & Cancellation Policy",
      },
      {
        property: "og:description",
        content:
          "StudySpark Refund & Cancellation Policy for Premium payments via Fapshi for Cameroon students.",
      },
      { property: "og:url", content: canonicalUrl("/refund") },
      { property: "og:image", content: canonicalUrl("/og-image.png") },
      { property: "og:image:alt", content: "StudySpark Refund Policy" },
      { name: "twitter:title", content: "StudySpark Refund & Cancellation Policy" },
      {
        name: "twitter:description",
        content:
          "StudySpark Refund & Cancellation Policy for Premium payments via Fapshi for Cameroon students.",
      },
      { name: "twitter:image", content: canonicalUrl("/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/refund") },
      ...alternateLinks("/refund", "/fr/refund"),
    ],
  }),
  component: () => <Policy page="refund" fr={false} />,
});
