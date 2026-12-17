import {
  Outlet,
  useRouterState,
  Link,
  createRootRoute,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { useEffect } from "react";
import {
  DEFAULT_SEO_DESCRIPTION,
  DEFAULT_SEO_TITLE,
  OG_IMAGE_URL,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

import appCss from "../styles.css?url";
import { isStaleAssetError, requestStaleAssetRecovery } from "@/lib/stale-asset-recovery";
import { I18nProvider } from "@/lib/i18n";

const siteTitle = DEFAULT_SEO_TITLE;
const siteDescription = DEFAULT_SEO_DESCRIPTION;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">404</p>
        <h1 className="mt-3 font-display text-6xl text-foreground md:text-7xl">
          Page <span className="italic text-muted-foreground">not found</span>
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Open app
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error }: { error: unknown }) {
  const staleAsset = isStaleAssetError(error);
  const message = staleAsset
    ? "StudySpark was updated while this page was open. We are refreshing the app so it can load the newest files."
    : error instanceof Error
      ? error.message
      : "Please try again.";

  useEffect(() => {
    requestStaleAssetRecovery(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {staleAsset ? "StudySpark updated" : "Something broke"}
        </p>
        <h1 className="mt-3 font-display text-4xl text-foreground md:text-5xl">
          {staleAsset ? (
            <>
              Refreshing the <span className="italic text-muted-foreground">new version</span>
            </>
          ) : (
            <>
              An unexpected <span className="italic text-muted-foreground">error</span> occurred
            </>
          )}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">{message}</p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
          >
            Reload page
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: siteTitle },
      { name: "description", content: siteDescription },
      { name: "robots", content: "noindex, nofollow" },
      { name: "author", content: "StudySpark" },
      { name: "application-name", content: SITE_NAME },
      { name: "apple-mobile-web-app-title", content: SITE_NAME },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "theme-color", media: "(prefers-color-scheme: light)", content: "#fdf8f0" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#272016" },
      { name: "geo.region", content: "CM" },
      { name: "geo.placename", content: "Cameroon" },
      { property: "og:title", content: siteTitle },
      { property: "og:description", content: siteDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_URL },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_CM" },
      { property: "og:locale:alternate", content: "fr_CM" },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "StudySpark Cameroon GCE revision app preview" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: siteTitle },
      { name: "twitter:description", content: siteDescription },
      { name: "twitter:image", content: OG_IMAGE_URL },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icons/icon-192.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  const french = useRouterState({
    select: (state) => /^\/fr(?:\/|$)/.test(state.location.pathname),
  });
  // Inline script runs synchronously before first paint to prevent flash of wrong theme
  const themeScript = `
    (function(){
      try {
        var t = localStorage.getItem('studyspark-theme');
        var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (t === 'dark' || (t !== 'light' && prefersDark)) {
          document.documentElement.classList.add('dark');
        }
      } catch(e){}
    })();
  `.trim();

  return (
    <html lang={french ? "fr-CM" : "en-CM"} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
        <script src="/chunk-reload.js" defer />
        <script src="/pwa-register.js" defer />
        <script src="/pwa-install-prompt.js" defer />
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const search = useRouterState({ select: (state) => state.location.searchStr });
  const lang = path === "/signin" ? new URLSearchParams(search).get("lang") : null;
  const initial = lang === "en" || lang === "fr" ? lang : undefined;
  const fixed = /^\/fr(?:\/|$)/.test(path)
    ? "fr"
    : /^\/(?:terms|privacy|refund|pricing|help|about|gce|revision\/[^/]+)?\/?$/.test(path)
      ? "en"
      : undefined;
  return (
    <I18nProvider fixed={fixed} initial={initial}>
      <Outlet />
    </I18nProvider>
  );
}
