"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { readHeaders } from "@/lib/live/api";

type Shown = { kind: "pages"; urls: string[] } | { kind: "none" };
const WORKBOOK = /^application\/(?:vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|vnd\.ms-excel)$/;

/** A file's pages as pictures: a photo as it is, a PDF drawn page by page (pdf.js), at the width it is shown at. Every
 *  browser shows these, a phone's too, which shows no PDF inside a page. */
async function pagesOf(blob: Blob, shownAt: number, gone: () => boolean, urls: string[]) {
  if (blob.type.startsWith("image/")) { urls.push(URL.createObjectURL(blob)); return; }
  if (blob.type !== "application/pdf") throw new Error(blob.type);
  // the build for browsers of the last few years (the current one needs features only the newest have)
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";
  // no WebAssembly: the app's content policy runs none (pdf.js decodes in script instead)
  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useWasm: false });
  const pdf = await task.promise;
  // drawn at the width it is shown at, sharp on the screen's own pixels
  const width = Math.max(320, shownAt) * Math.min(window.devicePixelRatio || 1, 2);
  for (let n = 1; n <= pdf.numPages && !gone(); n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const png = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
    if (png) urls.push(URL.createObjectURL(png));
  }
  void task.destroy();
}

/** The pages of the file at `src` (Sila's own, fetched with the session or the link, or one just chosen), or `fallback`
 *  when they can't be drawn. (A new file is a new component: its callers key it by the file.) */
function PagesOf({ src, own, file, fallback }: { src: string; own: boolean; file?: Blob; fallback: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    let gone = false;
    const urls: string[] = [];
    (async () => {
      // (a file just chosen is read as it is: the page's content policy lets no fetch reach a blob: address)
      const got = async (at: string) => {
        const res = await fetch(at, own ? { credentials: "same-origin", headers: readHeaders() } : undefined);
        if (!res.ok) throw new Error(String(res.status));
        return res.blob();
      };
      let blob = file ?? await got(src);
      // an Excel workbook of Sila's shows as its print form, drawn by the server from its cells (В-43)
      if (own && !file && WORKBOOK.test(blob.type)) blob = await got(`${src}/print`);
      await pagesOf(blob, box.current?.clientWidth ?? 794, () => gone, urls);
      if (!gone) setShown({ kind: "pages", urls: [...urls] });
    })().catch(() => { if (!gone) setShown({ kind: "none" }); });
    return () => { gone = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [src, own, file]);

  if (shown?.kind === "none") return <>{fallback}</>;
  return (
    <div ref={box} className="space-y-3">
      {!shown && <div className="grid h-64 place-items-center bg-white shadow-[0_20px_60px_-30px_rgb(6_18_42/0.4)]"><LoaderCircle className="size-5 animate-spin text-faint" /></div>}
      {/* eslint-disable-next-line @next/next/no-img-element -- an uploaded page drawn from its own address: nothing to optimise in a static export */}
      {shown?.kind === "pages" && shown.urls.map((u, i) => <img key={i} src={u} alt="" className="block w-full bg-white shadow-[0_20px_60px_-30px_rgb(6_18_42/0.4)]" />)}
    </div>
  );
}

/**
 * A document as its sender uploaded it, page by page: the same pages the filing package's PDF carries (a PDF's own
 * pages, the photo, or a workbook's print form), fetched with the session or the link. A file that can't be shown leaves `fallback` in its place.
 */
export function Original({ sha256, fallback }: { sha256: string; fallback: React.ReactNode }) {
  return <PagesOf key={sha256} src={`/api/blobs/${sha256}`} own fallback={fallback} />;
}

/** A file just chosen, before it is sent, page by page: what Autofill read is checked against it. */
export function Chosen({ file, url, fallback }: { file: Blob; url: string; fallback: React.ReactNode }) {
  return <PagesOf key={url} src={url} own={false} file={file} fallback={fallback} />;
}
