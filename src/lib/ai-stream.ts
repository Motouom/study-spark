export async function* lines(response: Response) {
  if (!response.body) throw Error("Empty stream");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const parts = (buffer + value).split("\n");
      buffer = parts.pop() ?? "";
      for (const line of parts) if (line.trim()) yield line.trim();
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (buffer.trim()) yield buffer.trim();
}

export async function readProvider(response: Response, onDelta: (s: string) => void) {
  let answer = "",
    finished = false;
  for await (const line of lines(response)) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (data === "[DONE]") {
      finished = true;
      break;
    }
    const event = JSON.parse(data);
    const choice = event.choices?.[0],
      candidate = event.candidates?.[0];
    const stop = choice?.finish_reason ?? candidate?.finishReason;
    if (event.error || (stop && stop.toLowerCase() !== "stop")) throw Error("Incomplete response");
    if (stop) finished = true;
    const delta =
      choice?.delta?.content ??
      candidate?.content?.parts
        ?.filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text)
        .join("");
    if (typeof delta === "string" && delta) {
      answer += delta;
      onDelta(delta);
    }
  }
  if (!finished || !answer.trim()) throw Error("Interrupted response");
  return answer;
}

export function chatStream(
  request: Request,
  generate: (cb: (s: string) => void, signal: AbortSignal) => Promise<string>,
  fallback: string,
) {
  const abort = new AbortController();
  const signal = AbortSignal.any([abort.signal, request.signal, AbortSignal.timeout(30000)]);
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(controller) {
        const send = (obj: unknown) => {
          if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        };
        let partial = false;
        try {
          const answer = await generate((delta) => {
            partial = true;
            send({ delta });
          }, signal);
          send({ answer, source: "ai" });
        } catch {
          send(
            partial
              ? { error: "Interrupted" }
              : { answer: fallback, source: "fallback", message: "StudySpark local response" },
          );
        } finally {
          if (!abort.signal.aborted) controller.close();
        }
      },
      cancel() {
        abort.abort();
      },
    }),
    {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "private, no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    },
  );
}
