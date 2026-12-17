import { createFileRoute } from "@tanstack/react-router";
import { GceLibrary } from "@/components/GceLibrary";
import { useI18n } from "@/lib/i18n";
export const Route = createFileRoute("/_app/gce-library")({
  head: () => ({ meta: [{ title: "GCE — StudySpark" }] }),
  component: GcePage,
});
function GcePage() {
  const { locale } = useI18n();
  return <GceLibrary embedded fr={locale === "fr"} />;
}
