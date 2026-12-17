import { createFileRoute } from "@tanstack/react-router";
import { aiConfigured, generateAiText, logAiFailure } from "@/lib/ai";
import { getAuthenticatedUser, userHasAnyRole } from "@/lib/server-supabase";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";

function removeEmojis(value: string) {
  return Array.from(value)
    .filter((char) => {
      const codePoint = char.codePointAt(0) ?? 0;
      if (codePoint === 0x200d || codePoint === 0xfe0e || codePoint === 0xfe0f) return false;
      if (codePoint >= 0x1f000 && codePoint <= 0x1faff) return false;
      if (codePoint >= 0x2600 && codePoint <= 0x27bf) return false;
      return true;
    })
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function formatLocally(markdown: string) {
  return removeEmojis(markdown)
    .replace(/^#{1,6}\s*(.+)$/gm, (_match, title: string) => `# ${String(title).toUpperCase()}`)
    .replace(/(?:^|\n)\s*(Q\d+)\./g, "\n\n**$1.**")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const Route = createFileRoute("/api/ai/format-paper")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await getAuthenticatedUser(request);
          const limiter = await rateLimit(`ai:format-paper:${user.id}`, 20, 60 * 60 * 1000);
          if (!limiter.allowed) return rateLimitResponse(limiter.retryAfterSeconds);
          const authorized = await userHasAnyRole(request, [
            "content_admin",
            "moderator",
            "platform_admin",
          ]);
          if (!authorized) {
            return Response.json({ error: "Admin access required." }, { status: 403 });
          }

          const body = (await request.json().catch(() => ({}))) as {
            title?: string;
            subject?: string;
            markdown?: string;
          };
          const markdown = String(body.markdown ?? "");
          if (markdown.trim().length < 20) {
            return Response.json({ error: "Markdown content is too short." }, { status: 400 });
          }
          if (markdown.length > 30000) {
            return Response.json(
              { error: "Please format papers in chunks below 30,000 characters." },
              { status: 413 },
            );
          }

          const fallback = formatLocally(markdown);
          if (!aiConfigured()) {
            logAiFailure("ai.format_paper.fallback", new Error("AI is not configured."), {
              userId: user.id,
            });
            return Response.json({
              markdown: fallback,
              source: "fallback",
              message: "StudySpark applied local formatting because AI is not configured.",
            });
          }

          try {
            const formatted = await generateAiText({
              system:
                "You format Cameroon GCE structural question papers as clean Markdown. Preserve every question, mark, equation, and instruction. Remove emojis. Do not add answers, hints, checks, comments, or solutions. Use black-and-white diagram placeholders only when the source clearly requires a diagram.",
              prompt: JSON.stringify({
                title: String(body.title ?? ""),
                subject: String(body.subject ?? ""),
                markdown,
                instruction:
                  "Return only the corrected Markdown. Keep LaTeX intact. Do not wrap in code fences. Do not add explanatory text.",
              }),
              maxTokens: 3600,
            });

            return Response.json({ markdown: removeEmojis(formatted), source: "ai" });
          } catch (aiError) {
            logAiFailure("ai.format_paper.provider_failed", aiError, { userId: user.id });
            return Response.json({
              markdown: fallback,
              source: "fallback",
              message:
                "AI formatting is unavailable right now, so StudySpark applied safe local cleanup instead.",
            });
          }
        } catch (error) {
          if (error instanceof Response) return error;
          console.error("AI paper formatter failed", error);
          return Response.json(
            { error: "Paper formatting could not be completed right now. Please try again." },
            { status: 500 },
          );
        }
      },
    },
  },
});
