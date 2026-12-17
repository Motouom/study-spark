import { createFileRoute } from "@tanstack/react-router";
import { GceLibrary } from "@/components/GceLibrary";
import { gceHead } from "@/lib/gce/search";
export const Route = createFileRoute("/fr/gce")({
  head: () => gceHead(true),
  component: GcePage,
});
function GcePage() {
  return <GceLibrary fr />;
}
