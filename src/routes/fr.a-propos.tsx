import { createFileRoute } from "@tanstack/react-router";
import { Help } from "@/components/PublicShell";
import { canonicalUrl, alternateLinks, OG_IMAGE_URL } from "@/lib/seo";
export const Route = createFileRoute("/fr/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos de StudySpark Cameroun" },
      {
        name: "description",
        content: "Découvre nos exercices originaux et comment nous proposer une correction.",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:url", content: canonicalUrl("/fr/a-propos") },
      { property: "og:title", content: "À propos de StudySpark Cameroun" },
      { property: "og:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/fr/a-propos") },
      ...alternateLinks("/about", "/fr/a-propos"),
    ],
  }),
  component: () => <Help fr={true} about={true} />,
});
