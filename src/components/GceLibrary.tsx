import { useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Download,
  FileText,
  Search,
} from "lucide-react";
import { useRouterState } from "@tanstack/react-router";
import { PublicFooter, PublicHeader, urls } from "./PublicShell";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { levels, pageSize, type GceQuery, type loadGce } from "@/lib/gce/search";

const names = {
  form5: ["Form 5 · O Level / TVEE Intermediate", "Form 5 · O Level / TVEE intermédiaire"],
  lower: ["Lower Sixth", "Lower Sixth"],
  upper: ["Upper Sixth", "Upper Sixth"],
  sixth: ["Shared A Level / TVEE Advanced", "A Level / TVEE avancé en commun"],
  mixed: ["Multiple or unspecified levels", "Plusieurs niveaux ou niveau à vérifier"],
  igcse: ["IGCSE supplement", "Complément IGCSE"],
  alevel: ["International A Level", "A Level international"],
  other: ["Grades 10–12 supplement", "Complément Grades 10–12"],
  cameroon: ["Cameroon collection", "Collection Cameroun"],
  supplements: ["International supplements", "Compléments internationaux"],
};
const kinds: Record<string, string> = {
  "Exam papers": "Sujets d’examen",
  "Mock and school exams": "Examens blancs et devoirs",
  "Solutions and marking": "Corrigés et barèmes",
  "Revision notes": "Fiches de révision",
  Definitions: "Définitions",
  Syllabuses: "Programmes",
  "Practical work": "Travaux pratiques",
  Flashcards: "Cartes mémoire",
  "Teaching guides": "Guides pédagogiques",
  "Book lists": "Listes de livres",
  "Schemes of work": "Progressions pédagogiques",
  Textbooks: "Manuels",
  "Revision collections": "Recueils",
  "Examiner reports": "Rapports des examinateurs",
  "Sample papers": "Sujets types",
  "Literature reading copies": "Textes littéraires",
};
const input =
  "h-11 min-w-0 w-full rounded-xl border border-border bg-background px-3 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-emerald-600";
const accent = "text-emerald-800 dark:text-emerald-300";
const action =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 dark:bg-emerald-300 dark:text-emerald-950 dark:hover:bg-emerald-200";
function DashboardLink({ fr }: { fr: boolean }) {
  const { user } = useSupabaseUser();
  return user ? (
    <a className="inline-flex items-center gap-2 text-sm underline" href="/dashboard">
      <ArrowLeft className="size-4" />
      {fr ? "Mon tableau de bord" : "My dashboard"}
    </a>
  ) : null;
}

export function GceLibrary({
  embedded = false,
  fr,
  query,
  result,
  change,
}: {
  embedded?: boolean;
  fr: boolean;
  query: GceQuery;
  result: Awaited<ReturnType<typeof loadGce>>;
  change: (next: GceQuery) => void;
}) {
  const Content = embedded ? "section" : "main";
  const loading = useRouterState({ select: (s) => s.isLoading });
  const form = useRef<HTMLFormElement>(null);
  const pageTop = useRef<HTMLDivElement>(null);
  const { items, choices, count, mainCount, total, page, pageCount } = result;
  const lang = fr ? 1 : 0;
  const format = (n: number) => n.toLocaleString(fr ? "fr-CM" : "en-CM");
  const showKind = (key: string) => (fr ? (kinds[key] ?? key) : key);
  const current = embedded ? "/gce-library" : urls(fr).gce;
  const filtered = !!(query.level || query.subject || query.kind || query.year || query.q);
  const filters = [
    {
      key: "level",
      label: fr ? "Niveau" : "Level",
      all: fr ? "Tous les niveaux" : "All levels",
      values: ["cameroon", ...levels.slice(0, 5), "supplements", ...levels.slice(5)],
      display: (k: string) => names[k as keyof typeof names][lang],
    },
    {
      key: "subject",
      label: fr ? "Matière" : "Subject",
      all: fr ? "Toutes les matières" : "All subjects",
      values: choices.subjects,
      display: (x: string) => x,
    },
    {
      key: "kind",
      label: fr ? "Ressource" : "Resource type",
      all: fr ? "Tous les types" : "All resources",
      values: choices.kinds,
      display: showKind,
    },
    {
      key: "year",
      label: fr ? "Année" : "Year",
      all: fr ? "Toutes les années" : "All years",
      values: choices.years,
      display: (x: string) => x,
    },
  ] as const;
  function apply() {
    if (!form.current) return;
    const values = new FormData(form.current);
    const next: GceQuery = {};
    for (const field of ["q", "subject", "level", "kind", "year"] as const) {
      const value = String(values.get(field) ?? "").trim();
      if (value) next[field] = value;
    }
    change(next);
  }
  function turn(p: number) {
    change({ ...query, page: p <= 1 ? undefined : p });
    pageTop.current?.scrollIntoView({ block: "start" });
  }
  function link(p: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...query, page: p }))
      if (value) search.set(key, String(value));
    return current + "?" + search;
  }
  return (
    <>
      {!embedded && <PublicHeader fr={fr} other={urls(!fr).gce} />}
      <Content className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-8 sm:pt-12">
          <span
            className={
              "flex items-center gap-2 text-xs font-bold uppercase tracking-widest " + accent
            }
          >
            <BookOpen className="size-4" />
            {fr ? "Cameroun · Accès libre" : "Cameroon · Free access"}
          </span>
          {!embedded && <DashboardLink fr={fr} />}
        </div>
        <h1 className="my-3 font-display text-[clamp(2.4rem,6vw,4.25rem)] leading-[1.06] tracking-tight">
          {fr ? "Bibliothèque du GCE" : "GCE study library"}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {fr
            ? "Téléchargez gratuitement les sujets, corrigés, fiches et manuels de Form 5, Lower Sixth et Upper Sixth. Aucun compte ni abonnement requis."
            : "Download past papers, marking guides, notes and textbooks for Form 5, Lower Sixth and Upper Sixth. No account or subscription required."}
        </p>
        <p className="mt-3 text-sm font-medium">
          {format(mainCount)} {fr ? "ressources pour le Cameroun" : "Cameroon resources"}{" "}
          <span aria-hidden="true" className="mx-1 text-muted-foreground">
            ·
          </span>{" "}
          {format(count - mainCount)}{" "}
          {fr ? "compléments internationaux" : "international supplements"}
        </p>
        <form
          ref={form}
          key={JSON.stringify(query)}
          action={current}
          method="get"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          className="mt-7 space-y-4 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-5"
        >
          <div className="flex gap-2">
            <label className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
              <span className="sr-only">
                {fr ? "Rechercher dans les PDF" : "Search the PDF library"}
              </span>
              <input
                name="q"
                type="search"
                maxLength={90}
                defaultValue={query.q}
                placeholder={fr ? "Ex. Biology 2024" : "Try Biology 2024 or Paper 2"}
                className={input + " pl-10"}
              />
            </label>
            <button className={action} type="submit">
              {fr ? "Rechercher" : "Search"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {filters.map((f) => (
              <label className="min-w-0" key={f.key}>
                <span className="mb-1 block text-sm font-semibold">{f.label}</span>
                <select
                  className={input + " cursor-pointer truncate px-2 sm:px-3"}
                  defaultValue={query[f.key] ?? ""}
                  name={f.key}
                  onChange={apply}
                >
                  <option value="">{f.all}</option>
                  {f.values.map((value) => (
                    <option key={value} value={value}>
                      {f.display(value)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            {fr
              ? "Les deux niveaux de Sixth incluent les ressources communes du A Level. Les compléments suivent d’autres programmes."
              : "Both Sixth filters include shared A Level materials. International supplements follow other syllabuses."}
          </p>
        </form>
        <div
          ref={pageTop}
          className="flex scroll-mt-4 flex-wrap items-baseline justify-between gap-2 py-5"
        >
          <h2 id="results" aria-live="polite" className="text-base font-semibold">
            {loading
              ? fr
                ? "Recherche…"
                : "Searching…"
              : total
                ? format((page - 1) * pageSize + 1) +
                  "–" +
                  format((page - 1) * pageSize + items.length) +
                  (fr ? " sur " : " of ") +
                  format(total) +
                  " PDF" +
                  (fr ? "" : "s")
                : fr
                  ? "Aucun résultat"
                  : "No results"}
          </h2>
          {filtered && (
            <button
              type="button"
              className={"text-sm font-semibold underline underline-offset-4 " + accent}
              onClick={() => change({})}
            >
              {fr ? "Réinitialiser" : "Clear all filters"}
            </button>
          )}
        </div>
        {!total && (
          <p className="rounded-2xl border p-6 text-center text-muted-foreground">
            {fr
              ? "Essayez un mot en anglais ou supprimez un filtre."
              : "Try a shorter search or remove a filter."}
          </p>
        )}
        <div
          aria-labelledby="results"
          aria-busy={loading}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((r) => (
            <article
              key={r.id}
              className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-emerald-700/50"
            >
              <div
                className={"mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold " + accent}
              >
                <FileText className="size-4" />
                {showKind(r.kind)}
                {r.year && (
                  <span className="ml-auto rounded-md bg-muted px-2 py-1 text-foreground">
                    {r.year}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold leading-snug [overflow-wrap:anywhere]">
                {r.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {r.subject} · {names[r.level][lang]}
              </p>
              <div className="mt-auto pt-5">
                <p className="text-xs text-muted-foreground">
                  {r.source} · {r.pages} {r.pages === 1 ? "page" : "pages"} ·{" "}
                  {r.bytes < 1e6
                    ? Math.ceil(r.bytes / 1000) + (fr ? " Ko" : " KB")
                    : (r.bytes / 1e6).toFixed(1) + (fr ? " Mo" : " MB")}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={"/api/gce/" + r.id}
                    rel="nofollow"
                    download
                    className={action}
                    aria-label={(fr ? "Télécharger le PDF – " : "Download PDF – ") + r.title}
                  >
                    <Download className="size-4" />
                    {fr ? "Télécharger" : "Download PDF"}
                  </a>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      "inline-flex min-h-11 items-center gap-1 text-sm font-semibold " + accent
                    }
                    aria-label={(fr ? "Voir le PDF – " : "View PDF – ") + r.title}
                  >
                    {fr ? "Voir le PDF" : "View PDF"}
                    <ArrowUpRight className="size-4" />
                  </a>
                </div>
                {r.backup && (
                  <a
                    className={
                      "mt-3 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4 " +
                      accent
                    }
                    href={r.backup}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {fr ? "Autre lien PDF" : "Backup PDF"} <ArrowUpRight className="size-4" />
                  </a>
                )}
                {r.id === "cc08af7355" && (
                  <div className="mt-3 space-y-2 border-t pt-3 text-sm">
                    <p>{fr ? "Autres formats et éditions" : "Other formats and editions"}</p>
                    <a
                      className={"block underline underline-offset-4 " + accent}
                      href="https://cameroongcerevision.com/wp-content/uploads/2018/01/550-GEOGRAPHY.doc"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {fr ? "Programme de 2011 (Word, 206 Ko)" : "2011 syllabus (Word, 206 KB)"}
                    </a>
                    <a
                      className={"block underline underline-offset-4 " + accent}
                      href="/api/gce/43f7925ed4"
                      download
                      rel="nofollow"
                    >
                      {fr ? "Révision officielle de 2022 (PDF)" : "2022 GCE Board revision (PDF)"}
                    </a>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
        {pageCount > 1 && (
          <nav
            aria-label="Pages"
            className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm"
          >
            {page > 1 && (
              <a
                href={link(page - 1)}
                className="inline-flex min-h-11 items-center gap-1 underline"
                onClick={(e) => {
                  e.preventDefault();
                  turn(page - 1);
                }}
              >
                <ArrowLeft className="size-4" />
                {fr ? "Précédent" : "Previous"}
              </a>
            )}
            <span>
              {page} / {pageCount}
            </span>
            {page < pageCount && (
              <a
                href={link(page + 1)}
                className="inline-flex min-h-11 items-center gap-1 underline"
                onClick={(e) => {
                  e.preventDefault();
                  turn(page + 1);
                }}
              >
                {fr ? "Suivant" : "Next"}
                <ArrowRight className="size-4" />
              </a>
            )}
          </nav>
        )}
        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          {fr
            ? "Les documents restent hébergés par leurs éditeurs. Si votre navigateur ouvre le PDF, utilisez son bouton de téléchargement."
            : "PDFs come from the publishers shown above. If a PDF opens in your browser, use its download button."}{" "}
          <a href={urls(fr).help} className="underline">
            {fr ? "Signaler un problème" : "Report a broken link or rights issue"}
          </a>
        </p>
      </Content>
      {!embedded && <PublicFooter fr={fr} />}
    </>
  );
}
