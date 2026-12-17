import { createFileRoute } from "@tanstack/react-router";
import { getAuthenticatedUser, getServiceSupabase } from "@/lib/server-supabase";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const Route = createFileRoute("/api/payments/history")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await getAuthenticatedUser(request);
          const limiter = await rateLimit(`payments:history:${user.id}`, 30, 60 * 60 * 1000);
          if (!limiter.allowed) return rateLimitResponse(limiter.retryAfterSeconds);

          const supabase = getServiceSupabase();

          const cursor = new URL(request.url).searchParams.get("before");
          let query = supabase
            .from("payment_transactions")
            .select(
              "id, external_id, provider_transaction_id, billing_interval, amount_xaf, status, checkout_url, created_at, verified_at",
            )
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false });
          if (cursor) {
            const [time, id] = cursor.split("|");
            if (
              !/^\d{4}-\d\d-\d\dT[0-9:.+-]+Z?$/.test(time) ||
              !Number.isFinite(Date.parse(time)) ||
              !/^\w{8}-[a-f0-9-]{27}$/i.test(id)
            )
              return Response.json({ error: "Invalid cursor" }, { status: 400 });
            query = query.or(`created_at.lt.${time},and(created_at.eq.${time},id.lt.${id})`);
          }
          const { data, error } = await query.limit(51);
          if (error) throw error;

          const transactions = (data ?? []).slice(0, 50);
          const last = transactions.at(-1);
          return Response.json(
            {
              transactions,
              next: last && data && data.length > 50 ? last.created_at + "|" + last.id : null,
            },
            { headers: { "Cache-Control": "private, no-store" } },
          );
        } catch (error) {
          if (error instanceof Response) return error;
          console.error("Payment history failed", error);
          return Response.json({ error: "History unavailable." }, { status: 500 });
        }
      },
    },
  },
});
