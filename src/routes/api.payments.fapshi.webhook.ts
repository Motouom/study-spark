import { createFileRoute } from "@tanstack/react-router";
import { receiveWebhook } from "@/lib/payment-handlers";
export const Route = createFileRoute("/api/payments/fapshi/webhook")({
  server: { handlers: { POST: ({ request }) => receiveWebhook(request) } },
});
