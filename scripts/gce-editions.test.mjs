import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { PDFDocument, PDFName, decodePDFRawStream } from "pdf-lib";
import { digest, assemble, verifiedEdition } from "./gce-edition.mjs";

test("The release list contains only pinned, distinct editions from the reviewed source", async () => {
  const records = JSON.parse(await readFile(new URL("./gce-reviewed.json", import.meta.url)));
  const names = new Set();
  for (const r of records) {
    assert.match(r.sha, /^[0-9a-f]{64}$/);
    assert.match(r.output, /^[0-9a-f]{64}$/);
    assert.notEqual(r.sha, r.output);
    assert(!names.has(r.output.slice(0, 24)));
    names.add(r.output.slice(0, 24));
    assert.equal(new URL(r.url).origin, "https://cameroongcerevision.com");
    assert(r.lengths.length > 0 && r.lengths.every((n) => n > 0 && Number.isSafeInteger(n)));
    assert(!JSON.stringify(r.entry).includes("://"));
    assert.match(r.entry.kind, /^[qgnp]$/);
    assert.match(r.entry.level, /^[OILAT]$/);
  }
});
test("Changing an input or edition fails closed and credit survives", async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  const original = "q 12 10 24 10 re f Q\n";
  const stream = doc.context.flateStream(
    original + "/Artifact <</Subtype/Watermark>> BDC q /FXX1 Do Q EMC",
  );
  page.node.set(PDFName.of("Contents"), doc.context.register(stream));
  page.node
    .Resources()
    .set(
      PDFName.of("XObject"),
      doc.context.obj({ FXX1: doc.context.register(doc.context.formXObject([])) }),
    );
  const input = await doc.save();
  const r = { lengths: [original.length], sha: digest(input), bytes: input.length };
  const output = await assemble(input, r);
  r.output = digest(output);
  const result = await PDFDocument.load(await verifiedEdition(input, r));
  assert.match(result.getKeywords(), /Cameroon GCE Revision/);
  assert.equal(
    Buffer.from(decodePDFRawStream(result.getPage(0).node.Contents()).decode()).toString(),
    original,
  );
  await assert.rejects(() => verifiedEdition(input, { ...r, sha: "other" }), /Source changed/);
  await assert.rejects(() => verifiedEdition(input, { ...r, output: r.sha }), /Edition mismatch/);
  await assert.rejects(() => verifiedEdition(input, { ...r, lengths: [1] }), /Unrecognised/);
});

test("The first-page preview is a small WebP and leaves the verified download intact", async () => {
  const { makeCover } = await import("./gce-cover.mjs");
  const { loadImage } = await import("@napi-rs/canvas");
  const doc = await PDFDocument.create();
  doc.addPage([300, 400]).drawRectangle({ width: 90, height: 50 });
  doc.addPage([400, 300]);
  const bytes = await doc.save();
  const before = digest(bytes);
  const cover = await makeCover(bytes);
  assert.equal(cover.toString("ascii", 8, 12), "WEBP");
  const image = await loadImage(cover);
  assert.deepEqual([image.width, image.height], [288, 384]);
  assert.equal(digest(bytes), before);
});
