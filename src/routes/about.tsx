import { createFileRoute } from "@tanstack/react-router";
import { Help } from "@/components/PublicShell";
import { canonicalUrl, alternateLinks, OG_IMAGE_URL } from "@/lib/seo";
export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About StudySpark Cameroon" },
      {
        name: "description",
        content:
          "How our original practice exercises work, how to correct mistakes and how to contact StudySpark.",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:url", content: canonicalUrl("/about") },
      { property: "og:title", content: "About StudySpark Cameroon" },
      { property: "og:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/about") },
      ...alternateLinks("/about", "/fr/a-propos"),
    ],
  }),
  component: () => <Help fr={false} about={true} />,
});
