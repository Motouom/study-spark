import { createFileRoute } from "@tanstack/react-router";
import { canonicalUrl, alternateLinks } from "@/lib/seo";
import { Policy } from "@/components/Policy";
export const Route = createFileRoute("/fr/privacy")({
  head: () => ({
    meta: [
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { title: "StudySpark Politique de confidentialité - Cameroun" },
      {
        name: "description",
        content:
          "Politique de confidentialité StudySpark : données de compte, progression, analyses et usage IA pour les élèves du Cameroun. Fapshi, Supabase, Vercel.",
      },
      { property: "og:title", content: "StudySpark Politique de confidentialité" },
      {
        property: "og:description",
        content: "Comment StudySpark collecte et protège vos données au Cameroun.",
      },
      { property: "og:url", content: canonicalUrl("/fr/privacy") },
      { property: "og:locale", content: "fr_CM" },
      { property: "og:locale:alternate", content: "en_CM" },
      { property: "og:image", content: canonicalUrl("/og-image.png") },
      { name: "twitter:title", content: "StudySpark Politique de confidentialité" },
      {
        name: "twitter:description",
        content: "Politique de confidentialité StudySpark pour les élèves du Cameroun.",
      },
      { name: "twitter:image", content: canonicalUrl("/og-image.png") },
    ],
    links: [
      { rel: "canonical", href: canonicalUrl("/fr/privacy") },
      ...alternateLinks("/privacy", "/fr/privacy"),
    ],
  }),
  component: () => <Policy page="privacy" fr={true} />,
});
