import { createFileRoute } from "@tanstack/react-router";
import { initiateCheckout } from "@/lib/payment-handlers";
export const Route = createFileRoute("/api/payments/fapshi/initiate")({
  server: { handlers: { POST: ({ request }) => initiateCheckout(request) } },
});
