import { createFileRoute } from "@tanstack/react-router";
import { GceLibrary } from "@/components/GceLibrary";
import { gceHead } from "@/lib/gce/search";
export const Route = createFileRoute("/gce")({
  head: () => gceHead(false),
  component: GcePage,
});
function GcePage() {
  return <GceLibrary fr={false} />;
}
