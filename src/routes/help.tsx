import { createFileRoute } from "@tanstack/react-router";
import { Help } from "@/components/PublicShell";
import { canonicalUrl, alternateLinks, OG_IMAGE_URL } from "@/lib/seo";
export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "StudySpark help in Cameroon" },
      {
        name: "description",
        content: "Contact StudySpark without signing in for payment, sign-in or paper corrections.",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:url", content: canonicalUrl("/help") },
      { property: "og:title", content: "StudySpark help in Cameroon" },
      { property: "og:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/help") },
      ...alternateLinks("/help", "/fr/aide"),
    ],
  }),
  component: () => <Help fr={false} about={false} />,
});
