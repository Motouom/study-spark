import { cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { digest, verifiedEdition } from "./gce-edition.mjs";

const records = JSON.parse(await readFile(new URL("./gce-reviewed.json", import.meta.url)));
const target = ".vercel/output/static/gce-downloads";
const published = [];
const queue = records.slice();
const deadline = Date.now() + 160_000;
const origin = "https://studysparkedu.com";
const name = (r) => r.output.slice(0, 24) + ".pdf";

async function fetchBytes(url, size) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(16_000),
    redirect: "error",
    credentials: "omit",
    headers: { Accept: "application/pdf" },
  });
  if (res.status !== 200 || !res.body) {
    await res.body?.cancel();
    throw Error("Unavailable");
  }
  const bytes = Buffer.alloc(size);
  let n = 0;
  for await (const chunk of res.body) {
    if (n + chunk.length > size) throw Error("Too large");
    bytes.set(chunk, n);
    n += chunk.length;
  }
  if (n !== size) throw Error("Unexpected size");
  return bytes;
}

// Reuse only files explicitly listed on our own previous deployment.
const previousFiles = new Set();
if (process.env.VERCEL_ENV === "production") {
  try {
    const response = await fetch(origin + "/gce-downloads/index.json", {
      signal: AbortSignal.timeout(5000),
      redirect: "error",
      credentials: "omit",
    });
    if (response.ok && response.headers.get("content-type")?.includes("application/json")) {
      for (const row of await response.json()) previousFiles.add(row.file);
    } else await response.body?.cancel();
  } catch {
    /* Fetch reviewed sources directly on the first deployment. */
  }
}

async function prepare(r) {
  const url = new URL(r.url);
  if (
    url.origin !== "https://cameroongcerevision.com" ||
    !url.pathname.startsWith("/wp-content/uploads/") ||
    url.username ||
    url.password ||
    !url.pathname.toLowerCase().endsWith(".pdf") ||
    !/^[0-9a-f]{64}$/.test(r.output) ||
    r.bytes > 2_000_000 ||
    r.size > 2_000_000
  )
    throw Error("Invalid manifest");
  // Subsequent deployments can reuse the exact reviewed bytes without another
  // publisher request. Removing a manifest entry always withdraws it.
  if (previousFiles.has(name(r))) {
    try {
      const previous = await fetchBytes(origin + "/gce-downloads/" + name(r), r.size);
      if (digest(previous) === r.output) return previous;
    } catch {
      /* A new edition has no previous download. */
    }
  }
  const input = await fetchBytes(url, r.bytes);
  return verifiedEdition(input, r);
}

async function worker() {
  while (queue.length && Date.now() < deadline) {
    const r = queue.shift();
    try {
      const bytes = await prepare(r);
      if (bytes.length !== r.size || digest(bytes) !== r.output) throw Error("Edition mismatch");
      await writeFile(target + "/" + name(r) + ".part", bytes);
      await rename(target + "/" + name(r) + ".part", target + "/" + name(r));
      let preview = false;
      try {
        const { makeCover } = await import("./gce-cover.mjs");
        await writeFile(target + "/" + name(r).replace(".pdf", ".webp"), await makeCover(bytes));
        preview = true;
      } catch {
        // Optional cover generation must never block a verified download.
        console.warn("Skipping cover for", name(r));
      }
      published.push({ ...r.entry, file: name(r), size: r.size, pages: r.lengths.length, preview });
    } catch {
      await rm(target + "/" + name(r) + ".part", { force: true });
      if (!r.retried) queue.push({ ...r, retried: true });
      else console.warn("Omitted unavailable GCE edition", name(r));
    }
  }
}

await cp(
  new URL("../standard_fonts/", import.meta.resolve("pdfjs-dist")),
  ".vercel/output/static/pdf-fonts",
  { recursive: true },
);
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
if (process.env.VERCEL_ENV === "production" || process.env.CHECK_GCE_DOWNLOADS === "1")
  await Promise.all(Array.from({ length: 5 }, worker));
published.sort(
  (a, b) => b.year - a.year || a.subject.localeCompare(b.subject) || a.label.localeCompare(b.label),
);
await writeFile(target + "/index.json", JSON.stringify(published));
console.log("GCE editions prepared", published.length, "of", records.length);
