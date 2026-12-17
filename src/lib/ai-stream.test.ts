import { it, expect } from "vitest";
import { readProvider, chatStream, lines } from "./ai-stream";
it("reassembles split UTF-8 and preserves order", async () => {
  const data = new TextEncoder().encode(
    'data: {"choices":[{"delta":{"content":"é"}}]}\r\n\ndata: [DONE]\n',
  );
  const seen: string[] = [];
  expect(
    await readProvider(
      new Response(
        new ReadableStream({
          start(c) {
            for (const b of data) c.enqueue(Uint8Array.of(b));
            c.close();
          },
        }),
      ),
      (x) => seen.push(x),
    ),
  ).toBe("é");
  expect(seen).toEqual(["é"]);
});
it("requires completion and omits reasoning", async () => {
  const chunk =
    'data: {"candidates":[{"content":{"parts":[{"thought":true,"text":"private"},{"text":"OK"}]},"finishReason":"STOP"}]}';
  expect(await readProvider(new Response(chunk), () => {})).toBe("OK");
  await expect(
    readProvider(new Response(chunk.replace(',"finishReason":"STOP"', "")), () => {}),
  ).rejects.toThrow();
});
it("does not append a fallback to partial answers", async () => {
  const r = chatStream(
    new Request("https://example.org"),
    async (send) => {
      send("abc");
      throw Error();
    },
    "fallback",
  );
  const result = [];
  for await (const l of lines(r)) result.push(JSON.parse(l));
  expect(result).toEqual([{ delta: "abc" }, { error: "Interrupted" }]);
});
