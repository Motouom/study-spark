import { useState, useEffect } from "react";
function SaveGuide({ title, fr }: { title: string; fr: boolean }) {
  const [state, setState] = useState("idle");
  useEffect(() => {
    try {
      setState(localStorage.getItem("ss.public." + location.pathname) ? "saved" : "idle");
    } catch {
      setState("error");
    }
  }, [title]);
  return (
    <button
      className="mx-6 rounded-lg border p-3"
      onClick={() => {
        try {
          const key = "ss.public." + location.pathname;
          if (state === "saved") {
            localStorage.removeItem(key);
            setState("idle");
            return;
          }
          const body = document.querySelector("main article");
          if (!(body instanceof HTMLElement) || !navigator.serviceWorker.controller) throw Error();
          localStorage.setItem(
            key,
            JSON.stringify({ title, text: body.innerText, expires: Date.now() + 7 * 86400000 }),
          );
          setState("saved");
        } catch {
          setState("error");
        }
      }}
    >
      {state === "saved"
        ? fr
          ? "Supprimer la copie hors ligne"
          : "Remove offline copy"
        : state === "error"
          ? fr
            ? "Rechargez pour réessayer"
            : "Reload to retry"
          : fr
            ? "Enregistrer le texte hors ligne (7 jours)"
            : "Save text offline (7 days)"}
    </button>
  );
}
import { bySlug } from "@/lib/revision-directory";
import { ResourceLinks, RevisionResource } from "./RevisionResource";
import { track } from "@/lib/analytics";
import { notFound } from "@tanstack/react-router";
import { guides, topics, guidePath, type Guide } from "@/lib/guides";
import { canonicalUrl, jsonLdScript, SITE_NAME, OG_IMAGE_URL } from "@/lib/seo";

export async function findGuide(slug: string, fr: boolean) {
  const guide = guides.find((g) => g.fr === fr && g.slug === slug);
  if (guide) return { ...guide, question: null, answer: null };
  const entry = bySlug(slug);
  if (entry && entry.fr === fr) {
    const { resourceFor } = await import("@/lib/revision-resources");
    if (entry.kind === "strategy") return resourceFor(entry);
    const { loadPreviews } = await import("@/lib/revision-preview");
    return resourceFor(entry, await loadPreviews({ data: entry.slug }));
  }
  const topic = topics.find((t) => t.slug === slug && t.fr === fr);
  if (!topic) throw notFound();
  const { lessons } = await import("@/lib/lessons");
  const lesson = lessons.find((l) => l.slug === slug);
  if (!lesson) throw notFound();
  return { ...topic, ...lesson };
}
export function guideHead(g?: Pick<Guide, "slug" | "fr" | "title" | "description">) {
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
        {!current &&
          (fr
            ? [
                "bepc-mathematiques",
                "probatoire-d-cameroun-revision",
                "bac-d-cameroun-exercices-corriges",
              ]
            : [
                "gce-o-level-mathematics",
                "form-5-revision-timetable",
                "cameroon-gce-a-level-points",
              ]
          ).map((s) => {
            const r = bySlug(s);
            return (
              r && (
                <li key={s}>
                  <a className="underline underline-offset-4" href={guidePath(r)}>
                    {r.title}
                  </a>
                </li>
              )
            );
          })}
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
export function RevisionGuide({ guide: g }: { guide: Awaited<ReturnType<typeof findGuide>> }) {
  const parent =
    "parent" in g ? (bySlug(g.parent) ?? guides.find((x) => x.slug === g.parent)) : undefined;
  const exam =
    parent && "kind" in parent ? guides.find((x) => x.slug === parent.parent) : undefined;
  const related = topics.filter((t) => t.parent === (parent?.slug ?? g.slug) && t.slug !== g.slug);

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
          ...(exam
            ? [
                {
                  "@type": "ListItem",
                  position: 2,
                  name: exam.title,
                  item: canonicalUrl(guidePath(exam)),
                },
              ]
            : []),
          ...(parent
            ? [
                {
                  "@type": "ListItem",
                  position: exam ? 3 : 2,
                  name: parent.title,
                  item: canonicalUrl(guidePath(parent)),
                },
              ]
            : []),
          { "@type": "ListItem", position: exam ? 4 : parent ? 3 : 2, name: g.title, item: url },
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
      <SaveGuide title={g.title} fr={Boolean(g.fr)} />
      <div className="flex justify-end px-6 pt-6">
        <a
          href={g.fr ? "/fr/gce" : "/gce"}
          className="text-sm font-semibold underline underline-offset-4"
        >
          {g.fr ? "GCE · Exercices gratuits" : "GCE · Free practice"}
        </a>
      </div>
      <article className="px-6 py-6 leading-7 [overflow-wrap:anywhere]">
        <nav aria-label={g.fr ? "Fil d’Ariane" : "Breadcrumb"} className="mb-10 text-sm">
          <a className="underline" href={home}>
            StudySpark
          </a>{" "}
          {exam && (
            <>
              {" "}
              /{" "}
              <a className="underline" href={guidePath(exam)}>
                {exam.title}
              </a>
            </>
          )}
          {parent && (
            <>
              {" "}
              /{" "}
              <a className="underline" href={guidePath(parent)}>
                {parent.title}
              </a>
            </>
          )}{" "}
          / {g.title}
        </nav>
        <h1 className="font-display text-4xl tracking-tight md:text-6xl">{g.title}</h1>
        <p className="my-5 rounded-lg border-l-4 border-accent bg-muted p-3 text-sm font-medium">
          {g.fr
            ? "Exercices originaux de StudySpark. Ces exemples ne sont pas des sujets officiels."
            : "Original StudySpark practice examples. These are not official exam questions."}
        </p>
        {"resource" in g ? (
          <RevisionResource key={g.slug} g={g} />
        ) : (
          <>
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
            {g.question && (
              <section className="my-9 rounded-xl border bg-surface p-6">
                <h2 className="font-display text-3xl">
                  {g.fr ? "À toi de jouer" : "Try it yourself"}
                </h2>
                <p className="my-4 leading-7">{g.question}</p>
                <details key={g.slug}>
                  <summary className="cursor-pointer font-semibold underline underline-offset-4">
                    {g.fr ? "Voir la correction" : "Show worked solution"}
                  </summary>
                  <p className="mt-4 leading-7">{g.answer}</p>
                </details>
              </section>
            )}
            <ResourceLinks parent={g.slug} fr={g.fr} />
            {related.length > 0 && (
              <section className="mt-10 border-t pt-7">
                <h2 className="font-display text-3xl">
                  {g.fr ? "Exercices corrigés par thème" : "Practice by subject"}
                </h2>
                <ul className="mt-4 space-y-3">
                  {related.map((t) => (
                    <li key={t.slug}>
                      <a className="underline underline-offset-4" href={guidePath(t)}>
                        {t.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
        <a
          className="inline-block rounded-md bg-primary px-5 py-3 text-primary-foreground"
          href={g.fr ? "/signin?lang=fr" : "/signin"}
          onClick={() => track({ name: "guide_start", props: { exam: g.slug } })}
        >
          {g.fr ? "Choisir ma classe et mes matières" : "Choose my class and subjects"}
        </a>
        <a href={g.fr ? "/fr/aide" : "/help"} className="mt-5 block underline">
          {g.fr ? "Signaler une erreur dans ce guide" : "Report an error in this guide"}
        </a>
      </article>
      <GuideLinks fr={g.fr} current={parent?.slug ?? g.slug} />
    </main>
  );
}
