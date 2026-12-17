import { createFileRoute } from "@tanstack/react-router";
import { Welcome } from "@/components/Welcome";
import { alternateLinks, canonicalUrl, OG_IMAGE_URL } from "@/lib/seo";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      {
        title: "Cameroon GCE, BEPC, Probatoire & BAC Practice | StudySpark",
      },
      {
        name: "description",
        content:
          "Try free original Cameroon GCE, BEPC, Probatoire and Baccalauréat exercises. Check worked answers, retry mistakes and download a maths worksheet.",
      },
      {
        property: "og:title",
        content: "StudySpark - Cameroon GCE and Francophone exam revision",
      },
      {
        property: "og:description",
        content:
          "Original Cameroon GCE, BEPC, Probatoire and Baccalauréat exercises with worked answers and a free PDF.",
      },
      { property: "og:url", content: canonicalUrl("/") },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:alt", content: "StudySpark Cameroon GCE revision dashboard" },
      { name: "twitter:title", content: "StudySpark Cameroon · GCE, BEPC, Probatoire & BAC" },
      {
        name: "twitter:description",
        content:
          "Practise original questions, check each step and download a free maths worksheet.",
      },
      { name: "twitter:image", content: OG_IMAGE_URL },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/") }, ...alternateLinks("/", "/fr")],
  }),
  component: () => <Welcome fr={false} />,
});
