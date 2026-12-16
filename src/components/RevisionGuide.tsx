import { track } from "@/lib/analytics";
import { notFound } from "@tanstack/react-router";
import { guides, guidePath, type Guide } from "@/lib/guides";
import { canonicalUrl, jsonLdScript, SITE_NAME, OG_IMAGE_URL } from "@/lib/seo";

export function findGuide(slug: string, fr: boolean) {
  const guide = guides.find((g) => g.fr === fr && g.slug === slug);
  if (!guide) throw notFound();
  return guide;
}
export function guideHead(g?: Guide) {
  if (!g) return { meta: [{ title: "404 | StudySpark" }, { name: "robots", content: "noindex" }] };
  const title = g.title + " | StudySpark";
  return {
    meta: [
      { title },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "description", content: g.description },
      { property: "og:title", content: title },
      { property: "og:description", content: g.description },
      { property: "og:url", content: canonicalUrl(guidePath(g)) },
      { property: "og:locale", content: g.fr ? "fr_CM" : "en_CM" },
      { property: "og:type", content: "article" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: g.description },
    ],
    links: [{ rel: "canonical", href: canonicalUrl(guidePath(g)) }],
  };
}
export function GuideLinks({ fr, current }: { fr: boolean; current?: string }) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <h2 className="font-display text-3xl">
        {fr ? "Guides de révision avec exercices corrigés" : "Revision guides with worked examples"}
      </h2>
      <ul className="my-5 space-y-3">
        {guides
          .filter((g) => g.fr === fr && g.slug !== current)
          .map((g) => (
            <li key={g.slug}>
              <a className="underline underline-offset-4" href={guidePath(g)}>
                {g.title}
              </a>
            </li>
          ))}
      </ul>
      <a
        className="text-sm underline"
        href={fr ? "/" : "/fr"}
        hrefLang={fr ? "en-CM" : "fr-CM"}
        lang={fr ? "en" : "fr"}
      >
        {fr
          ? "Cameroon GCE guides in English"
          : "Réviser le BEPC, le Probatoire et le Bac en français"}
      </a>
    </section>
  );
}
export function RevisionGuide({ guide: g }: { guide: Guide }) {
  const home = g.fr ? "/fr" : "/";
  const url = canonicalUrl(guidePath(g));
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        url,
        name: g.title,
        description: g.description,
        inLanguage: g.fr ? "fr-CM" : "en-CM",
        isAccessibleForFree: true,
        image: OG_IMAGE_URL,
        learningResourceType: g.fr ? "Guide de révision" : "Revision guide",
        publisher: {
          "@id": canonicalUrl("/#organization"),
          "@type": "Organization",
          name: SITE_NAME,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: canonicalUrl(home) },
          { "@type": "ListItem", position: 2, name: g.title, item: url },
        ],
      },
    ],
  };
  return (
    <main className="mx-auto max-w-3xl text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(schema) }}
      />
      <article className="px-6 py-12">
        <nav aria-label={g.fr ? "Fil d’Ariane" : "Breadcrumb"} className="mb-10 text-sm">
          <a className="underline" href={home}>
            StudySpark
          </a>{" "}
          / {g.title}
        </nav>
        <h1 className="font-display text-4xl tracking-tight md:text-6xl">{g.title}</h1>
        <p className="mt-6 text-lg leading-8">{g.intro}</p>
        {g.sections.map(([heading, ...paragraphs]) => (
          <section className="mt-10" key={heading}>
            <h2 className="font-display text-3xl">{heading}</h2>
            {paragraphs.map((p) => (
              <p className="mt-4 leading-7" key={p}>
                {p}
              </p>
            ))}
          </section>
        ))}
        <p className="my-8 text-sm text-muted-foreground">
          {g.fr
            ? "Exercices originaux de StudySpark. Ces exemples ne sont pas des sujets officiels."
            : "Original StudySpark practice examples. These are not official exam questions."}
        </p>
        <a
          className="inline-block rounded-md bg-primary px-5 py-3 text-primary-foreground"
          href="/onboarding"
          onClick={() => track({ name: "guide_start", props: { exam: g.slug } })}
        >
          {g.fr ? "Choisir ma classe et mes matières" : "Choose my class and subjects"}
        </a>
      </article>
      <GuideLinks fr={g.fr} current={g.slug} />
    </main>
  );
}
