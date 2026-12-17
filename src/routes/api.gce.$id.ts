import { createFileRoute } from "@tanstack/react-router";

// Old bookmarks and cached clients must never proxy or redirect to publisher files.
function withdrawn() {
  return new Response("This download has been withdrawn.", {
    status: 410,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export const Route = createFileRoute("/api/gce/$id")({
  server: { handlers: { GET: withdrawn, HEAD: withdrawn } },
});
