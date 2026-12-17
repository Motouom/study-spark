import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Download, FileText, Search } from "lucide-react";

import { PdfViewButton } from "./PdfReader";

const levels = {
  O: "O Level",
  I: "TVEE Intermediate",
  L: "Lower Sixth",
  A: "A Level",
  T: "TVEE Advanced",
};
const kinds = {
  q: ["Mock paper", "Examen blanc"],
  g: ["Marking guide", "Corrigé"],
  n: ["Study notes", "Fiche de cours"],
  p: ["Past paper", "Ancienne épreuve"],
};
type Edition = {
  subject: string;
  label: string;
  level: keyof typeof levels;
  kind: keyof typeof kinds;
  year: number;
  pages: number;
  size: number;
  file: string;
  preview?: boolean;
};
const directory = "/gce-downloads/";
const pageSize = 6;
const covers = {
  O: "bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100",
  A: "bg-indigo-100 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-100",
  L: "bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100",
  T: "bg-orange-100 text-orange-950 dark:bg-orange-950 dark:text-orange-100",
  I: "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100",
};
const navButton =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl border bg-card px-2 text-sm font-semibold hover:border-emerald-700 disabled:cursor-default disabled:opacity-40 sm:px-4";

const field =
  "min-h-12 min-w-0 rounded-xl border bg-card px-3 text-base focus-within:ring-2 focus-within:ring-emerald-700/60 sm:text-sm";
export function GceDownloads({ fr }: { fr: boolean }) {
  const [items, setItems] = useState<Edition[]>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const results = useRef<HTMLDivElement>(null);
  function changePage(next: number) {
    setPage(next);
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start" });
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch(directory + "index.json", {
      signal: controller.signal,
      credentials: "omit",
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const list: Edition[] = await response.json();
        if (
          !Array.isArray(list) ||
          !list.every(
            (row) =>
              /^[a-f0-9]{24}\.pdf$/.test(row.file) &&
              Object.hasOwn(levels, row.level) &&
              Object.hasOwn(kinds, row.kind) &&
              typeof row.subject === "string" &&
              typeof row.label === "string" &&
              Number.isSafeInteger(row.pages) &&
              row.pages > 0 &&
              Number.isSafeInteger(row.size) &&
              row.size > 0,
          )
        )
          throw Error();
        if (!controller.signal.aborted) setItems(list);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);

  const terms = query.trim().toLowerCase().split(/\s+/);
  const index = fr ? 1 : 0;
  const rows = (items ?? []).filter((item) => {
    if ((level && level !== item.level) || (kind && kind !== item.kind)) return false;
    const text = [
      item.subject,
      item.label,
      item.year || "",
      levels[item.level],
      ...kinds[item.kind],
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const count = Math.ceil(rows.length / pageSize);
  const start = (page - 1) * pageSize;
  return (
    <section
      aria-labelledby="downloads-title"
      id="downloads"
      className="@container mb-10 scroll-mt-20"
    >
      <h2 id="downloads-title" className="sr-only">
        {fr ? "Documents PDF gratuits" : "Free PDFs"}
      </h2>
      {error ? (
        <div className="mt-3 text-sm" role="alert">
          {fr ? "Impossible de charger les fichiers. " : "Couldn’t load the downloads. "}
          <button
            className="underline"
            onClick={() => {
              setError(false);
              setAttempt((n) => n + 1);
            }}
          >
            {fr ? "Réessayer" : "Try again"}
          </button>
        </div>
      ) : !items ? (
        <p role="status" className="mt-3 text-sm">
          {fr ? "Chargement…" : "Loading downloads…"}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 @min-[42rem]:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label
              className={field + " col-span-2 flex items-center gap-2 @min-[42rem]:col-span-1"}
            >
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <input
                type="search"
                className="min-w-0 flex-1 bg-transparent py-2"
                placeholder={fr ? "Matière en anglais, année, région" : "Subject, year or region"}
                aria-label={fr ? "Rechercher un PDF" : "Search PDFs"}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <select
              aria-label={fr ? "Niveau" : "Level"}
              className={field}
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{fr ? "Tous les niveaux" : "All levels"}</option>
              {Object.entries(levels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label={fr ? "Type de document" : "Resource type"}
              className={field}
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{fr ? "Tous les types" : "All types"}</option>
              {Object.entries(kinds).map(([k, v]) => (
                <option key={k} value={k}>
                  {v[index]}
                </option>
              ))}
            </select>
          </div>
          <div
            ref={results}
            tabIndex={-1}
            className="mt-4 flex min-h-7 scroll-mt-16 items-center justify-between gap-2 text-sm text-muted-foreground outline-none"
          >
            <span role="status">
              {rows.length > 0
                ? start +
                  1 +
                  "–" +
                  Math.min(start + pageSize, rows.length) +
                  (fr ? " sur " : " of ")
                : ""}
              {rows.length} PDF{!fr && rows.length !== 1 ? "s" : ""}
            </span>
            {(level || kind || query) && (
              <button
                className="underline"
                onClick={() => {
                  setQuery("");
                  setLevel("");
                  setKind("");
                  setPage(1);
                }}
              >
                {fr ? "Réinitialiser" : "Clear filters"}
              </button>
            )}
          </div>
          {!items.length ? (
            <p className="py-4 text-sm">
              {fr ? "Les PDF seront bientôt disponibles." : "PDFs are currently unavailable."}
            </p>
          ) : (
            !rows.length && (
              <p className="py-5 text-sm">
                {fr
                  ? "Aucun résultat. Essaie une autre matière en anglais ou une autre année."
                  : "No matches. Try another subject or year."}
              </p>
            )
          )}
          <ul className="mt-3 grid grid-cols-1 gap-4 @min-[34rem]:grid-cols-2 @min-[54rem]:grid-cols-3">
            {rows.slice(start, start + pageSize).map((item) => {
              const subtitle = [
                levels[item.level],
                item.year || null,
                kinds[item.kind][index],
                item.label,
              ]
                .filter(Boolean)
                .join(" · ");
              const title = item.subject + " · " + subtitle;
              const filename = title.replace(/[^A-Za-z0-9]+/g, "-") + ".pdf";
              const url = directory + item.file;
              return (
                <li
                  key={item.file}
                  className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-shadow hover:shadow-card focus-within:ring-2 focus-within:ring-emerald-700"
                >
                  <div
                    className={
                      "relative isolate flex h-28 items-center overflow-hidden px-5 " +
                      covers[item.level]
                    }
                  >
                    <div
                      aria-hidden
                      className="absolute inset-y-0 right-0 -z-10 w-2/3 bg-[radial-gradient(currentColor_1px,transparent_1px)] bg-[size:10px_10px] opacity-[.09]"
                    />
                    <div className="flex max-w-[55%] flex-col gap-1">
                      <span className="text-xs font-semibold tracking-wide uppercase">
                        {levels[item.level]}
                      </span>
                      <span className="font-display text-4xl leading-none">
                        {item.year || "PDF"}
                      </span>
                    </div>
                    {item.preview ? (
                      <img
                        src={url.replace(".pdf", ".webp")}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={144}
                        height={202}
                        className="absolute top-5 right-[8%] w-[36%] max-w-36 origin-bottom-left rotate-6 rounded-sm border border-black/10 bg-white shadow-lg transition-transform motion-safe:group-hover:rotate-3"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    ) : (
                      <FileText
                        aria-hidden
                        className="absolute right-8 size-14 opacity-60"
                        strokeWidth={1.25}
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <p className="text-xs font-semibold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
                      {kinds[item.kind][index]}
                    </p>
                    <h3 className="mt-1.5 text-xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">
                      {item.subject}
                    </h3>
                    <p className="mt-1 flex-1 text-sm text-muted-foreground">{item.label}</p>
                    <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <FileText className="size-3.5" aria-hidden /> {item.pages}{" "}
                      {item.pages === 1 ? "page" : "pages"} · {Math.ceil(item.size / 1024)}{" "}
                      {fr ? "Ko" : "KB"}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <PdfViewButton
                        fr={fr}
                        title={item.subject}
                        subtitle={subtitle}
                        url={url}
                        filename={filename}
                        className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-800 px-3 text-sm font-semibold whitespace-nowrap text-white after:absolute after:inset-0 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                      >
                        <BookOpen className="size-4" aria-hidden />
                        {fr ? "Lire le PDF" : "View PDF"}
                      </PdfViewButton>
                      <a
                        href={url}
                        download={filename}
                        aria-label={(fr ? "Télécharger " : "Download ") + title}
                        className="relative inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold hover:bg-muted focus-visible:ring-2"
                      >
                        <Download className="size-4" aria-hidden />
                        {fr ? "Télécharger" : "Download"}
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {count > 1 && (
            <nav
              className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-5"
              aria-label={fr ? "Pages des résultats" : "PDF results pages"}
            >
              <button
                className={navButton}
                disabled={page <= 1}
                onClick={() => changePage(page - 1)}
              >
                <ChevronLeft className="size-4" aria-hidden />
                {fr ? "Précédent" : "Previous"}
              </button>
              <span className="text-sm tabular-nums" aria-live="polite">
                <span className="hidden sm:inline">Page </span>
                {page} / {count}
              </span>
              <button
                className={navButton}
                disabled={page >= count}
                onClick={() => changePage(page + 1)}
              >
                {fr ? "Suivant" : "Next"}
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </nav>
          )}
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            {fr
              ? "En anglais, sans compte ni abonnement. Documents fournis à l’origine par "
              : "English PDFs, no account or subscription required. Sourced from "}
            <a
              href="https://cameroongcerevision.com/"
              rel="external noreferrer"
              className="underline underline-offset-4"
            >
              Cameroon GCE Revision (Kawlo)
            </a>
            .
            {fr
              ? " Les éléments promotionnels ont été retirés. Les documents restent la propriété de leurs auteurs."
              : " Promotional overlays removed. Rights remain with the original owners."}
          </p>
        </>
      )}
    </section>
  );
}
