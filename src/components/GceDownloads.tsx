import { useEffect, useState } from "react";
import { Download, Search } from "lucide-react";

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
};
const directory = "/gce-downloads/";
const batch = 8;
const field = "min-h-11 rounded-xl border bg-background px-3 text-sm";
export function GceDownloads({ fr }: { fr: boolean }) {
  const [items, setItems] = useState<Edition[]>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [kind, setKind] = useState("");
  const [limit, setLimit] = useState(batch);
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
              typeof row.label === "string",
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
  if (items?.length === 0) return null;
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
  return (
    <section aria-labelledby="downloads-title" id="downloads" className="mb-10 scroll-mt-20">
      <h2 id="downloads-title" className="font-display text-3xl">
        {fr ? "Téléchargements gratuits" : "Free downloads"}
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
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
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
          <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <label className={field + " flex items-center gap-2"}>
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <input
                type="search"
                className="min-w-0 flex-1 bg-transparent py-2"
                placeholder={fr ? "Matière en anglais, année, région" : "Subject, year or region"}
                aria-label={fr ? "Rechercher un PDF" : "Search PDFs"}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(batch);
                }}
              />
            </label>
            <select
              aria-label={fr ? "Niveau" : "Level"}
              className={field}
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setLimit(batch);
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
                setLimit(batch);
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
          <div className="mt-4 flex justify-between text-sm text-muted-foreground">
            <span role="status">
              {rows.length} / {items.length} PDF{!fr && items.length > 1 ? "s" : ""}
            </span>
            {(level || kind || query) && (
              <button
                className="underline"
                onClick={() => {
                  setQuery("");
                  setLevel("");
                  setKind("");
                  setLimit(batch);
                }}
              >
                {fr ? "Réinitialiser" : "Clear filters"}
              </button>
            )}
          </div>
          {!rows.length && (
            <p className="py-5 text-sm">
              {fr
                ? "Aucun résultat. Essaie une autre matière en anglais ou une autre année."
                : "No matches. Try another subject or year."}
            </p>
          )}
          <ul className="mt-2 divide-y border-y">
            {rows.slice(0, limit).map((item) => {
              const title = [
                item.subject,
                item.year || null,
                item.label,
                levels[item.level],
                kinds[item.kind][index],
              ]
                .filter(Boolean)
                .join(" · ");
              const filename = title.replace(/[^A-Za-z0-9]+/g, "-") + ".pdf";
              return (
                <li key={item.file}>
                  <a
                    className="group flex min-w-0 items-center gap-3 rounded-lg px-1 py-4 hover:bg-muted focus-visible:ring-2"
                    href={directory + item.file}
                    download={filename}
                    aria-label={(fr ? "Télécharger " : "Download ") + title}
                  >
                    <div className="min-w-0 flex-1 break-words">
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        {levels[item.level]} · {kinds[item.kind][index]}
                        {item.year ? " · " + item.year : ""}
                      </p>
                      <h3 className="my-1 font-semibold">{item.subject}</h3>
                      <p className="text-sm text-muted-foreground">
                        {item.label} · {item.pages} p. · {Math.ceil(item.size / 1024)}{" "}
                        {fr ? "Ko" : "KB"}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2 rounded-full bg-emerald-800 px-3 py-2 text-sm font-semibold text-white group-hover:bg-emerald-900">
                      <Download className="size-4" aria-hidden />
                      PDF
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
          {rows.length > limit && (
            <button
              className="mt-4 min-h-11 w-full rounded-xl border text-sm font-semibold hover:bg-muted"
              onClick={() => setLimit((n) => n + batch)}
            >
              {fr ? "Afficher plus" : "Show more"} ({rows.length - limit})
            </button>
          )}
        </>
      )}
    </section>
  );
}
