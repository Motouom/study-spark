import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { fileURLToPath } from "node:url";

const standardFontDataUrl = fileURLToPath(
  new URL("../standard_fonts/", import.meta.resolve("pdfjs-dist")),
);

// Always use the verified edition that will be served, never the source file.
export async function makeCover(bytes) {
  const task = getDocument({ data: new Uint8Array(bytes), standardFontDataUrl, useWasm: false });
  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(1);
    const { width } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 288 / width });
    const canvas = createCanvas(288, Math.ceil(viewport.height));
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    return canvas.toBuffer("image/webp", 78);
  } finally {
    await task.destroy();
  }
}
