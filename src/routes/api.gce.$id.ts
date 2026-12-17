import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/gce/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { downloadPdf } = await import("@/lib/gce/download.server");
        return downloadPdf(params.id, request.signal);
      },
    },
  },
});
