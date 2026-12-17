import { createFileRoute } from "@tanstack/react-router";
import { getAuthenticatedUser, getAuthenticatedSupabase } from "@/lib/server-supabase";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const Route = createFileRoute("/api/account/data-export")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await getAuthenticatedUser(request);
          const limiter = await rateLimit(`data-export:${user.id}`, 5, 60 * 60 * 1000);
          if (!limiter.allowed) return rateLimitResponse(limiter.retryAfterSeconds);

          const supabase = getAuthenticatedSupabase(request);
          const { data, error } = await supabase.rpc("get_my_data_export");
          if (error) throw error;

          return Response.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
        } catch (error) {
          if (error instanceof Response) return error;
          console.error("Data export failed", error);
          return Response.json({ error: "Data export unavailable." }, { status: 500 });
        }
      },
    },
  },
});
