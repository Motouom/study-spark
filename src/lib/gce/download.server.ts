import { getRecord } from "./catalog.server";
import { createHash } from "node:crypto";

// Only immutable catalogue entries can be selected. Never accept a URL, relay
// request cookies, follow a redirect or store a publisher's PDF on the server.
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
};
const direct = (url: string) =>
  new Response(null, { status: 302, headers: { ...headers, Location: new URL(url).href } });
const failure = () =>
  new Response("This PDF has changed. Please check the publisher's website.", {
    status: 502,
    headers,
  });
const limit = 64 * 1024 * 1024;
let reserved = 0;
export async function downloadPdf(id: string, signal: AbortSignal) {
  const record = getRecord(id);
  if (!record) return new Response("Unknown resource", { status: 404, headers });
  const {
    sha,
    item: { url, title, bytes },
  } = record;
  if (reserved + bytes > limit) return direct(url);
  reserved += bytes;
  try {
    const response = await fetch(url, {
      credentials: "omit",
      redirect: "manual",
      signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
    });
    if (response.status !== 200 || !response.body) {
      await response.body?.cancel();
      return direct(url);
    }
    const buffer = new Uint8Array(bytes);
    const reader = response.body.getReader();
    let offset = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (offset + chunk.value.length > bytes) {
        await reader.cancel();
        return failure();
      }
      buffer.set(chunk.value, offset);
      offset += chunk.value.length;
    }
    if (offset !== bytes || createHash("sha256").update(buffer).digest("hex") !== sha)
      return failure();
    const name =
      title
        .replace(/[^a-zA-Z0-9-]+/g, " ")
        .trim()
        .slice(0, 100) || id;
    return new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(buffer);
          controller.close();
        },
      }),
      {
        headers: {
          ...headers,
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="' + name + '.pdf"',
        },
      },
    );
  } catch {
    return direct(url);
  } finally {
    reserved -= bytes;
  }
}
