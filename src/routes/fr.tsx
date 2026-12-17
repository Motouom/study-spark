import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { Welcome } from "@/components/Welcome";
import {
  alternateLinks,
  canonicalUrl,
  OG_IMAGE_URL,
  FRENCH_SEO_TITLE,
  FRENCH_SEO_DESCRIPTION,
} from "@/lib/seo";
import { useI18n } from "@/lib/i18n";
import { useEffect } from "react";
export const Route = createFileRoute("/fr")({
  head: ({ matches }) =>
    matches.at(-1)?.routeId !== "/fr"
      ? {}
      : {
          meta: [
            { name: "robots", content: "index, follow, max-image-preview:large" },
            { title: FRENCH_SEO_TITLE },
            { name: "description", content: FRENCH_SEO_DESCRIPTION },
            { property: "og:title", content: FRENCH_SEO_TITLE },
            { property: "og:description", content: FRENCH_SEO_DESCRIPTION },
            { property: "og:url", content: canonicalUrl("/fr") },
            { property: "og:type", content: "website" },
            { property: "og:locale", content: "fr_CM" },
            { property: "og:locale:alternate", content: "en_CM" },
            { property: "og:image", content: OG_IMAGE_URL },
            {
              property: "og:image:alt",
              content: "StudySpark pour la révision des examens au Cameroun",
            },
            { name: "twitter:title", content: FRENCH_SEO_TITLE },
            { name: "twitter:description", content: FRENCH_SEO_DESCRIPTION },
            { name: "twitter:image", content: OG_IMAGE_URL },
          ],
          links: [{ rel: "canonical", href: canonicalUrl("/fr") }, ...alternateLinks("/", "/fr")],
        },
  component: FrenchLanding,
});

function FrenchLanding() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { setLocale } = useI18n();
  useEffect(() => {
    setLocale("fr");
  }, [setLocale]);
  return path.replace(/\/$/, "") === "/fr" ? <Welcome fr /> : <Outlet />;
}
