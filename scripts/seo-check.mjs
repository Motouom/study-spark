// Run from repository root with Node 22.18+ after pnpm build.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { guides, topics, guidePath } from "../src/lib/guides.ts";
import { canonicalUrl, alternateLinks } from "../src/lib/seo.ts";
import { entries } from "../src/lib/revision-directory.ts";
const pairs = [
  ["/gce", "/fr/gce"],
  ["/about","/fr/a-propos"],["/help","/fr/aide"],
  ["/", "/fr"],
  ["/pricing", "/fr/tarifs"],
  ...["terms", "privacy", "refund"].map((x) => ["/" + x, "/fr/" + x]),
];
const paths = [
  "/signin",
  ...pairs.flat(),
  ...guides.map(guidePath),
  ...topics.map(guidePath),
  ...entries.map(guidePath),
];
assert.equal(new Set(paths).size, paths.length);
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...paths.map((path) => {
    const pair = pairs.find((p) => p.includes(path));
    const links = pair
      ? alternateLinks(...pair).map(
          (l) =>
            '    <xhtml:link rel="alternate" hreflang="' + l.hrefLang + '" href="' + l.href + '"/>',
        )
      : [];
    return ["  <url>", "    <loc>" + canonicalUrl(path) + "</loc>", ...links, "  </url>"].join(
      "\n",
    );
  }),
  "</urlset>",
  "",
].join("\n");
if (process.argv.includes("--write")) {
  writeFileSync("public/sitemap.xml", sitemap);
  process.exit(0);
}
assert.equal(
  readFileSync("public/sitemap.xml", "utf8"),
  sitemap,
  "Run node scripts/seo-check.mjs --write",
);
const deployment = JSON.parse(readFileSync("vercel.json", "utf8"));
for (const rule of deployment.headers) {
  if (rule.headers.some((h) => h.key.toLowerCase() === "x-robots-tag" && /noindex/i.test(h.value))) {
    const pattern = new RegExp("^" + rule.source.replace("/:path(", "/(") + "$");
    for (const url of paths) assert.ok(!pattern.test(url), url + " has a noindex header");
  }
}
assert.ok(deployment.redirects.some(
  (r) => r.source === "/login" && r.destination === "/signin" && r.permanent,
));
const live = process.argv.includes("--live");
// Local SSR checks exercise the real loader without credentials or network access.
if (!live) {
  process.env.VITE_SUPABASE_URL = "https://revision-test.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "local-test-only";
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    assert.equal(new URL(req.url).pathname, "/rest/v1/rpc/revision_paper_previews");
    const { p_exam, p_subject } = await req.json();
    assert.ok(p_exam && p_subject);
    return Response.json([
      {
        id: "00000000-0000-4000-8000-000000000001",
        title: "Practice set",
        count: 12,
        markdown_content: "never-include-this-field",
      },
    ]);
  };
}
// The fallback ICO embeds the same 192px PNG as the homepage and PWA.
const iconPath = "/icons/icon-192.png";
const png = readFileSync("public" + iconPath);
const ico = readFileSync("public/favicon.ico");
assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
assert.equal(png.readUInt32BE(16), 192);
assert.equal(png.readUInt32BE(20), 192);
assert.equal(ico.subarray(0, 8).toString("hex"), "000001000100c0c0");
assert.equal(ico.readUInt32LE(14), png.length);
assert.deepEqual(ico.subarray(ico.readUInt32LE(18)), png);
if (live) {
  for (const [path, bytes, mime] of [
    [iconPath, png, /^image\/png/i],
    ["/favicon.ico", ico, /^image\/(vnd\.microsoft\.icon|x-icon)/i],
  ]) {
    const res = await fetch(canonicalUrl(path), { redirect: "manual" });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", mime);
    assert.doesNotMatch(res.headers.get("x-robots-tag") ?? "", /noindex|noimageindex/i);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes);
  }
}
const app = live
  ? null
  : (await import("../.vercel/output/functions/__server.func/index.mjs")).default;
if (live) {
  const response = await fetch(canonicalUrl("/sitemap.xml"));
  assert.equal(await response.text(), sitemap);
  const robots = await fetch(canonicalUrl("/robots.txt"));
  assert.equal(await robots.text(), readFileSync("public/robots.txt", "utf8"));
}
// Previously exposed IDs, backup URLs and arbitrary input must stay retired.
for (const id of ["43f7925ed4", "bd03c52fc8", "unknown"]) {
  const request = new Request(canonicalUrl("/api/gce/" + id), { redirect: "manual" });
  const res = live ? await fetch(request) : await app.fetch(request, { waitUntil() {} });
  assert.equal(res.status, 410);
  assert.equal(res.headers.get("location"), null);
  assert.equal(res.headers.get("content-disposition"), null);
  assert.doesNotMatch(await res.text(), /%PDF|https?:/i);
}
const titles = new Set(),
  descriptions = new Set();
let failed = 0;
const queue = [
  ...paths,
  "/dashboard",
  "/library",
  "/gce-library",
  "/courses",
  "/course/example",
  "/quiz",
  "/quiz/setup",
  "/onboarding",
  "/progress",
  "/notifications",
  "/search",
  "/support",
  "/leaderboard",
  "/achievements",
  "/learning-path",
  "/streak",
  "/cheatsheets",
  "/chat",
  "/settings",
  "/auth/callback",
  "/revision/missing",
  "/fr/revision/missing",
  "/missing-page",
];
async function worker() {
  while (queue.length) {
    const path = queue.shift();
    try {
      const req = new Request(canonicalUrl(path), {
        headers: { accept: "text/html" },
        redirect: "manual",
      });
      const response = live ? await fetch(req) : await app.fetch(req, { waitUntil() {} });
      const html = await response.text();
      const head = html.split("</head>")[0];
      const tags = head.match(/<(?:meta|link) [^>]*>/gi) ?? [];
      const attr = (s, k) => s?.match(new RegExp(" " + k + '="([^"]*)"', "i"))?.[1];
      const values = (k, v, field) =>
        tags.filter((t) => attr(t, k) === v).map((t) => attr(t, field));
      if (path === "/" || path === "/fr") {
        assert.deepEqual(values("rel", "icon", "href"), [iconPath]);
        assert.deepEqual(values("rel", "icon", "sizes"), ["192x192"]);
        assert.deepEqual(values("rel", "icon", "type"), ["image/png"]);
      }
      const robots = values("name", "robots", "content");
      console.log(path, response.status, robots, values("rel", "canonical", "href"));
      if (path.includes("missing")) {
        assert.equal(response.status, 404);
        continue;
      }
      if (!paths.includes(path)) {
        assert.ok(
          robots.some((x) => x.includes("noindex")) ||
            [301, 302, 303, 307, 308, 401, 403].includes(response.status),
        );
        continue;
      }
      assert.equal(response.status, 200);
      assert.match(
        html,
        new RegExp('<html[^>]*lang="' + (path.startsWith("/fr") ? "fr" : "en") + '-CM"'),
      );
      assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i);
      if (path === "/signin") assert.match(head, /<title>StudySpark Login/);
      if (["/", "/fr"].includes(path)) {
        assert.ok(html.includes('href="' + (path === "/" ? "/gce" : "/fr/gce") + '"'));
      }
      if (path.endsWith("/gce")) {
        assert.ok(html.includes('href="' + (path === "/gce" ? "/percentages.pdf" : "/pourcentages.pdf") + '"'));
        assert.ok(html.includes('id="downloads-title"'));
        assert.doesNotMatch(html, /\/api\/gce\/|https?:[^"<> ]+\.(pdf|docx?)\b/i);
      }
      assert.deepEqual(robots, ["index, follow, max-image-preview:large"]);
      assert.deepEqual(values("rel", "canonical", "href"), [canonicalUrl(path)]);
      assert.deepEqual(values("property", "og:url", "content"), [canonicalUrl(path)]);
      assert.deepEqual(values("property", "og:image", "content"), [canonicalUrl("/og-image.png")]);
      const pair = pairs.find((p) => p.includes(path));
      if (pair)
        for (const link of alternateLinks(...pair))
          assert.deepEqual(values("hreflang", link.hrefLang, "href"), [link.href]);
      assert.deepEqual(
        values("rel", "alternate", "href").sort(),
        pair
          ? alternateLinks(...pair)
              .map((x) => x.href)
              .sort()
          : [],
      );
      assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
      const title = [...head.matchAll(/<title>(.*?)<\/title>/g)];
      assert.equal(title.length, 1);
      assert.ok(!titles.has(title[0][1]));
      titles.add(title[0][1]);
      const desc = values("name", "description", "content");
      assert.equal(desc.length, 1);
      assert.ok(desc[0] && !descriptions.has(desc[0]));
      descriptions.add(desc[0]);
      const schemas = [
        ...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
      ].map((m) => JSON.parse(m[1]));
      if (path.includes("revision/") || ["/", "/fr", "/pricing", "/fr/tarifs"].includes(path))
        assert.ok(schemas.length);
      for (const entry of entries) {
        const parent = guidePath({ slug: entry.parent, fr: entry.fr });
        if (path === parent)
          assert.ok(html.includes('href="' + guidePath(entry) + '"'), entry.slug);
        if (path === guidePath(entry)) {
          assert.ok(html.includes('href="' + parent + '"'));
          assert.ok(
            schemas.some((s) =>
              s["@graph"]?.some(
                (x) =>
                  x["@type"] === "BreadcrumbList" &&
                  x.itemListElement.length === (entry.kind === "practice" ? 4 : 3),
              ),
            ),
          );
          if (entry.kind !== "strategy") assert.match(html, /href="\/course\/[a-f0-9-]+"/);
          assert.doesNotMatch(html, /markdown_content|never-include-this-field/);
        }
      }
      for (const topic of topics) {
        const parent = guides.find((g) => g.slug === topic.parent && g.fr === topic.fr);
        assert.ok(parent);
        if (path === guidePath(parent)) assert.ok(html.includes('href="' + guidePath(topic) + '"'));
        if (path === guidePath(topic)) {
          assert.ok(html.includes('href="' + guidePath(parent) + '"'));
          assert.match(html, /<details[ >]/);
          assert.match(html, /<summary[ >]/);
          assert.ok(
            schemas[0]["@graph"].some(
              (x) => x["@type"] === "BreadcrumbList" && x.itemListElement.length === 3,
            ),
          );
        }
      }
      if (path === "/" || path === "/fr")
        for (const g of guides.filter((g) => g.fr === (path === "/fr")))
          assert.ok(html.includes('href="' + guidePath(g) + '"'));
    } catch (e) {
      failed++;
      console.error(path, e.message);
    }
  }
}
await Promise.all(Array.from({ length: live ? 4 : 1 }, worker));
if (failed) process.exitCode = 1;
