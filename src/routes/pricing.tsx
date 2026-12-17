import { createFileRoute } from "@tanstack/react-router";
import { Plans } from "@/components/Plans";
import { alternateLinks, canonicalUrl, OG_IMAGE_URL } from "@/lib/seo";
export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Pricing - Cameroon GCE and Francophone revision" },
      {
        name: "description",
        content:
          "StudySpark pricing for Cameroon students in the GCE Anglophone and francophone exam paths. Preview selected papers free, then upgrade for the full library for your subjects. Pay once for a month or a year.",
      },
      {
        property: "og:title",
        content: "StudySpark pricing for Cameroon GCE and francophone students",
      },
      {
        property: "og:description",
        content:
          "Start free and upgrade when you need original GCE, BEPC, Probatoire and Baccalauréat practice with guided revision.",
      },
      { property: "og:url", content: canonicalUrl("/pricing") },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:alt", content: "StudySpark premium pricing for Cameroon students" },
      { name: "twitter:title", content: "StudySpark Pricing - Cameroon GCE Premium" },
      {
        name: "twitter:description",
        content:
          "Free preview access, then FCFA pricing for original practice papers, courses, cheatsheets, and progress tools.",
      },
      { name: "twitter:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/pricing") },
      ...alternateLinks("/pricing", "/fr/tarifs"),
    ],
  }),
  component: Plans,
});
