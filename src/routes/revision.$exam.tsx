import { createFileRoute } from "@tanstack/react-router";
import { findGuide, guideHead, RevisionGuide } from "@/components/RevisionGuide";
export const Route = createFileRoute("/revision/$exam")({
  loader: ({ params }) => findGuide(params.exam, false),
  head: ({ loaderData }) => guideHead(loaderData),
  component: GuidePage,
});
function GuidePage() {
  return <RevisionGuide guide={Route.useLoaderData()} />;
}
