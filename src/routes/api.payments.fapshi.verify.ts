import { createFileRoute } from "@tanstack/react-router";
import { verifyCheckout } from "@/lib/payment-handlers";
export const Route = createFileRoute("/api/payments/fapshi/verify")({
  server: { handlers: { POST: ({ request }) => verifyCheckout(request) } },
});
