import { createFileRoute } from "@tanstack/react-router";
import { findGuide, guideHead, RevisionGuide } from "@/components/RevisionGuide";
export const Route = createFileRoute("/fr/revision/$exam")({
  loader: ({ params }) => findGuide(params.exam, true),
  head: ({ loaderData }) => guideHead(loaderData),
  component: GuidePage,
});
function GuidePage() {
  return <RevisionGuide guide={Route.useLoaderData()} />;
}
