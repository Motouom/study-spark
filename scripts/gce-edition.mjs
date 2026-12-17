import { createHash } from "node:crypto";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  decodePDFRawStream,
} from "pdf-lib";

export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const key = (name) => PDFName.of(name);

// Discard orphan resources, including unused graphics from the old layers.
function prune(context) {
  const seen = new Set();
  function visit(node) {
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (node instanceof PDFRef) visit(context.lookup(node));
    if (node instanceof PDFDict) node.values().forEach(visit);
    if (node instanceof PDFArray) node.asArray().forEach(visit);
    if (node instanceof PDFRawStream) visit(node.dict);
  }
  Object.values(context.trailerInfo).forEach(visit);
  for (const [ref] of context.enumerateIndirectObjects()) if (!seen.has(ref)) context.delete(ref);
}

// Build only exact, pre-reviewed editions. The manifest pins the source, the
// page boundaries and the final bytes. No URL or file is accepted from a user.
export async function assemble(input, record) {
  if (input.length !== record.bytes || digest(input) !== record.sha) throw Error("Source changed");
  const doc = await PDFDocument.load(input, { updateMetadata: false });
  const { context } = doc;
  const pages = doc.getPages();
  if (pages.length !== record.lengths.length) throw Error("Page count mismatch");
  for (const [index, page] of pages.entries()) {
    const stream = page.node.Contents();
    if (!(stream instanceof PDFRawStream)) throw Error("Unexpected page stream");
    const original = decodePDFRawStream(stream).decode();
    const kept = record.lengths[index];
    const tail = Buffer.from(original.subarray(kept)).toString("latin1");
    if (kept < 1 || !tail.startsWith("/Artifact") || !tail.includes("/Subtype/Watermark"))
      throw Error("Unrecognised overlay");
    const objects = page.node.Resources().lookup(key("XObject"), PDFDict);
    for (const [, id] of tail.matchAll(/\/(FXX\d+) Do\b/g)) objects.delete(key(id));
    page.node.set(key("Contents"), context.register(context.flateStream(original.slice(0, kept))));
  }
  doc.catalog.delete(key("OCProperties"));
  const attribution =
    "Source: Cameroon GCE Revision (Kawlo). Promotional overlays removed. Original credits retained.";
  doc.setKeywords([doc.getKeywords(), attribution].filter(Boolean));
  prune(context);
  return doc.save({ updateFieldAppearances: false, objectsPerTick: Infinity });
}

export async function verifiedEdition(input, record) {
  const output = await assemble(input, record);
  if (digest(output) !== record.output) throw Error("Edition mismatch");
  return output;
}
