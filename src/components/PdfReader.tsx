import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Download, LoaderCircle, Minus, Plus, X } from "lucide-react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask, TextLayer } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import "./pdf-reader.css";

type Paper = {
  fr: boolean;
  title: string;
  subtitle?: string;
  url: string;
  filename: string;
};

const icon =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-muted focus-visible:ring-2 disabled:opacity-35 disabled:hover:bg-transparent";
const renderer = () => import("pdfjs-dist/legacy/build/pdf.mjs");

export function PdfViewButton({
  children,
  className,
  ...paper
}: Paper & {
  children: ReactNode;
  className: string;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        className={className}
        aria-label={
          (paper.fr ? "Lire le PDF — " : "View PDF — ") +
          [paper.title, paper.subtitle].filter(Boolean).join(" · ")
        }
      >
        {children}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/60" />
        <Reader {...paper} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const zoomSteps = [60, 80, 100, 125, 150, 200, 250, 300];
const fit = zoomSteps.indexOf(100);

function Reader({ fr, title, subtitle, url, filename }: Paper) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(fit);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [width, setWidth] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  // Import the engine and fetch just the selected paper after opening the dialog.
  useEffect(() => {
    let closed = false;
    let task: PDFDocumentLoadingTask | undefined;
    async function open() {
      const lib = await renderer();
      if (closed) return;
      lib.GlobalWorkerOptions.workerSrc = workerUrl;
      task = lib.getDocument({
        url,
        useWasm: false,
        standardFontDataUrl: new URL("/pdf-fonts/", location.origin).href,
      });
      const document = await task.promise;
      if (!closed) setPdf(document);
    }
    open().catch(() => {
      if (!closed) setFailed(true);
    });
    return () => {
      closed = true;
      void task?.destroy();
    };
  }, [url, retry]);

  useEffect(() => {
    const scroll = frame.current!;
    const observer = new ResizeObserver(() => setWidth(scroll.clientWidth));
    setWidth(scroll.clientWidth);
    observer.observe(scroll);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pdf || !width) return;
    const host = sheet.current!;
    const scroll = frame.current!;
    let cancelled = false;
    let painting: RenderTask | undefined;
    let layer: TextLayer | undefined;
    const canvas = document.createElement("canvas");
    const text = document.createElement("div");
    setBusy(true);
    async function render() {
      const [lib, current] = await Promise.all([renderer(), pdf!.getPage(page)]);
      if (cancelled) return;
      const pageWidth =
        (Math.max(1, Math.min(920, width - (width < 640 ? 16 : 48))) * zoomSteps[zoom]) / 100;
      const scale = pageWidth / current.getViewport({ scale: 1 }).width;
      const viewport = current.getViewport({ scale });
      // Limit the backing store even on high-DPI phones and large zoom levels.
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(8_000_000 / (viewport.width * viewport.height)),
      );
      canvas.width = Math.ceil(viewport.width * ratio);
      canvas.height = Math.ceil(viewport.height * ratio);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.setAttribute("aria-hidden", "true");
      host.style.width = viewport.width + "px";
      host.style.height = viewport.height + "px";
      host.style.setProperty("--total-scale-factor", String(scale * current.userUnit));
      text.className = "reader-text";
      host.replaceChildren(canvas, text);
      scroll.scrollTo(0, 0);
      painting = current.render({ canvas, viewport, transform: [ratio, 0, 0, ratio, 0, 0] });
      await painting.promise;
      if (cancelled) return;
      setBusy(false);
      // Keep text selectable without enabling PDF scripts or third-party links.
      layer = new lib.TextLayer({
        textContentSource: current.streamTextContent(),
        container: text,
        viewport,
      });
      await layer.render().catch(() => text.replaceChildren());
    }
    render().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      painting?.cancel();
      layer?.cancel();
      host.replaceChildren();
      canvas.width = canvas.height = 0;
    };
  }, [page, pdf, width, zoom]);

  const total = pdf?.numPages ?? 1;
  const previous = fr ? "Page précédente" : "Previous page";
  const next = fr ? "Page suivante" : "Next page";
  const label = fr ? "Télécharger" : "Download";
  return (
    <Dialog.Content
      className="fixed left-1/2 top-1/2 z-[91] flex h-dvh w-full max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden bg-background shadow-xl outline-none sm:h-[94dvh] sm:w-[95vw] sm:rounded-2xl"
      onKeyDown={(e) => {
        if (e.target instanceof HTMLSelectElement || e.altKey || e.ctrlKey || e.metaKey || failed)
          return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          setPage((p) => Math.min(total, Math.max(1, p + (e.key === "ArrowRight" ? 1 : -1))));
        }
      }}
    >
      <header className="flex shrink-0 items-center gap-1 border-b px-2 py-2 pl-4 sm:gap-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <Dialog.Title className="truncate font-semibold sm:text-lg">{title}</Dialog.Title>
          <Dialog.Description className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
            {subtitle ?? "PDF"}
          </Dialog.Description>
        </div>
        <a
          href={url}
          download={filename}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold hover:bg-muted sm:px-3"
          aria-label={label}
          title={label}
        >
          <Download className="size-5" />
          <span className="hidden sm:inline">{label}</span>
        </a>
        <Dialog.Close className={icon} aria-label={fr ? "Fermer" : "Close reader"}>
          <X className="size-5" />
        </Dialog.Close>
      </header>
      <div className="relative min-h-0 flex-1">
        <div
          ref={frame}
          className="absolute inset-0 overflow-auto overscroll-contain bg-stone-200 py-2 sm:py-5 dark:bg-stone-950"
          aria-busy={busy && !failed}
        >
          <div
            ref={sheet}
            role="group"
            aria-label={"Page " + page + " / " + total}
            className="relative mx-auto bg-white shadow-md"
          />
        </div>
        {failed ? (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background p-6 text-center"
          >
            {fr ? "Le PDF n’a pas pu s’afficher." : "This PDF couldn’t load."}
            <button
              className="min-h-11 rounded-xl border px-5"
              onClick={() => {
                setPdf(undefined);
                setFailed(false);
                setBusy(true);
                setRetry((r) => r + 1);
              }}
            >
              {fr ? "Réessayer" : "Try again"}
            </button>
            <a className="underline" href={url} download={filename}>
              {fr ? "Télécharger le PDF" : "Download PDF"}
            </a>
          </div>
        ) : (
          busy && (
            <div
              role="status"
              className="pointer-events-none absolute inset-0 grid place-content-center"
            >
              <span className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm shadow-md">
                <LoaderCircle className="size-4 animate-spin" />
                {fr ? "Chargement…" : "Loading…"}
              </span>
            </div>
          )
        )}
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 border-t px-1 pt-1 pb-[max(.25rem,env(safe-area-inset-bottom))] text-sm tabular-nums sm:gap-x-5">
        <div className="flex items-center">
          <button
            className={icon}
            aria-label={previous}
            title={previous}
            disabled={failed || page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="size-5" />
          </button>
          <select
            aria-label={fr ? "Aller à la page" : "Go to page"}
            value={page}
            disabled={failed || !pdf}
            onChange={(e) => setPage(Number(e.target.value))}
            className="h-10 rounded-lg border bg-card px-1 text-base"
          >
            {Array.from({ length: total }, (_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </select>
          <span aria-live="polite" className="ml-1">
            <span className="sr-only">Page {page}</span> / {pdf ? total : "…"}
          </span>
          <button
            className={icon}
            aria-label={next}
            title={next}
            disabled={failed || page >= total}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
        <div className="flex items-center">
          <button
            className={icon}
            aria-label={fr ? "Réduire" : "Zoom out"}
            disabled={failed || !pdf || zoom === 0}
            onClick={() => setZoom((z) => z - 1)}
          >
            <Minus className="size-4" />
          </button>
          <button
            className="min-h-11 min-w-12 rounded-lg font-medium hover:bg-muted"
            title={fr ? "Ajuster à la largeur" : "Fit to width"}
            aria-label={fr ? "Ajuster à la largeur" : "Fit to width"}
            onClick={() => setZoom(fit)}
          >
            {zoomSteps[zoom]}%
          </button>
          <button
            className={icon}
            aria-label={fr ? "Agrandir" : "Zoom in"}
            disabled={failed || !pdf || zoom === zoomSteps.length - 1}
            onClick={() => setZoom((z) => z + 1)}
          >
            <Plus className="size-4" />
          </button>
        </div>
      </footer>
    </Dialog.Content>
  );
}
