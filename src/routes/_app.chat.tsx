import { startWait } from "@/lib/wait-time";
import { lines } from "@/lib/ai-stream";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { useI18n } from "@/lib/i18n";
import { quickReply } from "@/lib/quick-chat";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Loader2, Send, Sparkles, UserRound } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import { PageHeader } from "@/routes/_app";

export const Route = createFileRoute("/_app/chat")({
  component: StudyChatPage,
});

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: "ai" | "fallback";
};

const keyFor = (id: string) => "studyspark.study-chat.history.v2." + id;
const CHAT_HISTORY_LIMIT = 10;

function limitChatHistory(messages: ChatMessage[]) {
  return messages.slice(-CHAT_HISTORY_LIMIT);
}

function loadChatHistory(userId: string) {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(keyFor(userId));
    if (!stored) return [];
    const parsed = JSON.parse(stored) as ChatMessage[];
    if (!Array.isArray(parsed)) return [];
    return limitChatHistory(
      parsed.filter(
        (message) =>
          typeof message?.id === "string" &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string",
      ),
    );
  } catch {
    return [];
  }
}

const StudyChatMarkdown = lazy(() => import("@/components/StudyChatMarkdown"));
async function authHeaders(userId: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== userId) throw new Error("Session changed");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.session?.access_token ?? ""}`,
  };
}

async function askStudyChat(
  message: string,
  history: ChatMessage[],
  userId: string,
  signal: AbortSignal,
  onText: (s: string) => void,
) {
  const reply = quickReply(message);
  if (reply) return { answer: reply, source: "fallback" as const, note: undefined };
  const finish = startWait("tutor");
  const response = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { ...(await authHeaders(userId)), Accept: "application/x-ndjson" },
    signal,
    body: JSON.stringify({
      message,
      history: history
        .filter((item) => item.role === "user" || item.role === "assistant")
        .slice(-6)
        .map((item) => ({ role: item.role, content: item.content })),
    }),
  });
  if (response.ok && response.headers.get("content-type")?.includes("application/x-ndjson")) {
    let text = "";
    for await (const line of lines(response)) {
      const item = JSON.parse(line);
      if (item.delta) {
        text += item.delta;
        finish();
        onText(text);
      }
      if (item.answer)
        return {
          answer: String(item.answer),
          source: item.source === "ai" ? ("ai" as const) : ("fallback" as const),
          note: item.message,
        };
    }
    throw Error("Interrupted");
  }
  const payload = (await response.json().catch(() => ({}))) as {
    answer?: string;
    source?: "ai" | "fallback";
    message?: string;
    error?: string;
  };
  finish();
  if (!response.ok) throw new Error(payload.error ?? "Study chat failed.");
  return {
    answer: payload.answer ?? "I could not prepare an answer right now.",
    source: payload.source ?? "fallback",
    note: payload.message,
  };
}

function StudyChatPage() {
  const { user, loaded } = useSupabaseUser();
  if (!loaded || !user) return null;
  return <UserChat key={user.id} userId={user.id} />;
}
function UserChat({ userId }: { userId: string }) {
  const { locale } = useI18n();
  const fr = locale === "fr";
  const request = useRef<AbortController | null>(null);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => () => request.current?.abort(), []);

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory(userId));
  const [input, setInput] = useState("");
  const [partial, setPartial] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const canSend = (input.trim().length >= 3 || Boolean(quickReply(input))) && !pending;

  useEffect(() => {
    try {
      if (messages.length)
        window.localStorage.setItem(keyFor(userId), JSON.stringify(limitChatHistory(messages)));
      else window.localStorage.removeItem(keyFor(userId));
    } catch {
      /* Memory-only chat when browser storage is disabled. */
    }
  }, [messages, userId]);
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [pending]);

  async function sendMessage(value = input) {
    const question = value.trim();
    if ((question.length < 3 && !quickReply(question)) || pending) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };
    const nextMessages = limitChatHistory([...messages, userMessage]);
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setPending(true);
    setSeconds(0);
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort("timeout"), 35000);

    try {
      const result = await askStudyChat(question, messages, userId, controller.signal, setPartial);
      if (controller.signal.aborted) throw new Error();
      setMessages((current) =>
        limitChatHistory([
          ...current,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: result.note ? `${result.answer}\n\n${result.note}` : result.answer,
            source: result.source,
          },
        ]),
      );
    } catch {
      setMessages(messages);
      setInput(question);
      setError(
        controller.signal.aborted && controller.signal.reason !== "timeout"
          ? null
          : fr
            ? "Réponse indisponible. Réessaie."
            : "No response. Please try again.",
      );
    } finally {
      window.clearTimeout(timer);
      request.current = null;
      setPartial("");
      setPending(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  return (
    <>
      <PageHeader title={fr ? "Chat d’étude" : "Study chat"}>
        <Button
          variant="outline"
          disabled={pending || !messages.length}
          onClick={() => {
            if (window.confirm(fr ? "Effacer cette conversation ?" : "Clear this chat?"))
              setMessages([]);
          }}
        >
          {fr ? "Effacer" : "Clear chat"}
        </Button>
      </PageHeader>

      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-5xl flex-col px-4 py-4 sm:px-6 md:px-10">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-lg border border-border bg-card">
          <div className="min-w-0 flex-1 space-y-4 overflow-y-auto px-2 py-4 sm:px-4">
            {messages.map((message) => {
              const assistant = message.role === "assistant";
              return (
                <div
                  key={message.id}
                  className={`flex min-w-0 gap-2 sm:gap-3 ${assistant ? "justify-start" : "justify-end"}`}
                >
                  {assistant && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`min-w-0 max-w-full rounded-lg px-3 py-3 [overflow-wrap:anywhere] sm:max-w-[min(42rem,85%)] sm:px-4 text-sm leading-relaxed ${
                      assistant
                        ? "border border-border bg-background text-foreground"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {assistant ? (
                      <Suspense
                        fallback={
                          <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                            {message.content}
                          </span>
                        }
                      >
                        <StudyChatMarkdown>{message.content}</StudyChatMarkdown>
                      </Suspense>
                    ) : (
                      <div className="whitespace-pre-wrap">{message.content}</div>
                    )}
                    {assistant && message.source && (
                      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Sparkles className="h-3 w-3" />
                        {message.source === "ai"
                          ? fr
                            ? "Réponse IA"
                            : "AI answer"
                          : fr
                            ? "Réponse StudySpark"
                            : "StudySpark answer"}
                      </div>
                    )}
                  </div>
                  {!assistant && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                      <UserRound className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
            {pending && partial && (
              <p className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{partial}</p>
            )}
            {pending && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
                <span role="status">
                  {fr ? "Réponse en cours" : "Thinking"} · {seconds}s
                </span>
                <Button variant="outline" onClick={() => request.current?.abort()}>
                  {fr ? "Arrêter" : "Stop"}
                </Button>
              </div>
            )}
          </div>

          {error && (
            <div className="[overflow-wrap:anywhere] border-t border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          <form
            className="border-t border-border p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value.slice(0, 1600))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
                disabled={pending}
                placeholder={
                  fr ? "Pose ta question…" : "Ask about a topic, formula or revision plan…"
                }
                className="max-h-40 min-h-20 resize-none"
              />
              <Button type="submit" disabled={!canSend} className="h-10 shrink-0">
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {fr ? "Envoyer" : "Send"}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
