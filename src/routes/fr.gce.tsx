import { createFileRoute } from "@tanstack/react-router";
import { GceLibrary } from "@/components/GceLibrary";
import { gceHead, loadGce, parseSearch } from "@/lib/gce/search";
export const Route = createFileRoute("/fr/gce")({
  validateSearch: parseSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadGce({ data: deps }),
  head: () => gceHead(true),
  component: GcePage,
});
function GcePage() {
  const query = Route.useSearch(),
    result = Route.useLoaderData();
  const navigate = Route.useNavigate();
  return (
    <GceLibrary
      fr={true}
      query={query}
      result={result}
      change={(next) => void navigate({ search: next, resetScroll: false })}
    />
  );
}
