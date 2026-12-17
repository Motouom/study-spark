import { createFileRoute } from "@tanstack/react-router";
import { GceLibrary } from "@/components/GceLibrary";
import { useI18n } from "@/lib/i18n";
import { loadGce, parseSearch } from "@/lib/gce/search";
export const Route = createFileRoute("/_app/gce-library")({
  validateSearch: parseSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadGce({ data: deps }),
  head: () => ({ meta: [{ title: "GCE — StudySpark" }] }),
  component: GcePage,
});
function GcePage() {
  const { locale } = useI18n();
  const query = Route.useSearch(),
    result = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <GceLibrary
      embedded
      fr={locale === "fr"}
      query={query}
      result={result}
      change={(next) => void navigate({ search: next, resetScroll: false })}
    />
  );
}
