import { startWait } from "@/lib/wait-time";
import { useAdminPapers } from "@/hooks/use-admin-papers";
import { useI18n } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "./_app";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PremiumGate } from "@/components/PremiumGate";
import { useStudyContent } from "@/hooks/use-study-content";
import { useStudyProfile } from "@/hooks/use-study-profile";
import { FileText, Search } from "lucide-react";
import { useEffect, useRef, useMemo, useState } from "react";

export const Route = createFileRoute("/_app/search")({
  head: () => ({ meta: [{ title: "Advanced search — StudySpark" }] }),
  component: AdvancedSearchPage,
});

function AdvancedSearchPage() {
  const { profile } = useStudyProfile();
  const fr = useI18n().locale === "fr";
  const learner = useStudyContent(profile);
  const admin = useAdminPapers();
  const [scope, setScope] = useState("profile");
  const staff = admin.enabled && scope === "admin";
  const { documents, loading, error } = staff ? admin : learner;
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const normalize = (v: string) =>
    v
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const indexed = useMemo(
    () =>
      documents.map((d) =>
        normalize(
          [d.title, d.subject, d.language, ...d.classLevels, ...d.series, d.markdownContent].join(
            " ",
          ),
        ),
      ),
    [documents],
  );
  const results = useMemo(() => {
    const term = normalize(query.trim());
    return term ? documents.filter((_, i) => indexed[i].includes(term)) : documents;
  }, [documents, indexed, query]);
  const finishWait = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!loading) finishWait.current?.();
  }, [query, loading]);
  const Controls = (
    <>
      {admin.enabled && (
        <select
          aria-label={fr ? "Catalogue" : "Catalog"}
          value={scope}
          onChange={(e) => {
            setScope(e.target.value);
            setLimit(20);
          }}
          className="mb-3 rounded-lg border bg-card p-3 max-w-full"
        >
          <option value="profile">{fr ? "Mon programme" : "My curriculum"}</option>
          <option value="admin">
            {fr ? "Toutes les épreuves · Titres et matières" : "All papers · Titles and subjects"}
          </option>
        </select>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => {
            finishWait.current = startWait("search");
            setQuery(event.target.value);
            setLimit(20);
          }}
          aria-label={fr ? "Recherche" : "Search"}
          placeholder={fr ? "Rechercher…" : "Search…"}
          className="h-11 pl-9"
        />
      </div>
      <div className="mt-5 space-y-3">
        <div role="status">
          {loading
            ? fr
              ? "Chargement…"
              : "Loading…"
            : error
              ? fr
                ? "Échec du chargement"
                : "Could not load results"
              : results.length
                ? results.length + " " + (fr ? "résultats" : "results")
                : fr
                  ? "Aucun résultat."
                  : "No results found."}{" "}
          {query && (
            <button
              className="underline"
              onClick={() => {
                setQuery("");
                setLimit(20);
              }}
            >
              {fr ? "Effacer" : "Clear"}
            </button>
          )}
        </div>
        {results.slice(0, limit).map((document) => (
          <Link
            key={document.id}
            to="/course/$documentId"
            params={{ documentId: document.id }}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 hover:bg-secondary/30"
          >
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{document.title}</div>
                <p className="truncate text-xs text-muted-foreground">{document.subject}</p>
              </div>
            </div>
            <Badge variant="secondary" className="shrink-0">
              {document.level}
            </Badge>
          </Link>
        ))}
      </div>

      {results.length > limit && (
        <button onClick={() => setLimit((x) => x + 20)} className="mt-4 rounded border p-3">
          {fr ? "Afficher plus" : "Show more"}
        </button>
      )}
    </>
  );
  return (
    <>
      <PageHeader
        title={fr ? "Recherche avancée" : "Advanced search"}
        description={
          staff
            ? fr
              ? "Catalogue administrateur"
              : "Admin catalog"
            : fr
              ? "Cours, fiches et épreuves de ton programme"
              : "Courses, sheets and papers in your curriculum"
        }
      />
      <div className="p-4 md:p-10">
        {admin.enabled ? (
          Controls
        ) : (
          <PremiumGate
            title={fr ? "Recherche Premium" : "Premium search"}
            description={fr ? "Recherche dans tout ton programme." : "Search your full curriculum."}
          >
            {Controls}
          </PremiumGate>
        )}
      </div>
    </>
  );
}
