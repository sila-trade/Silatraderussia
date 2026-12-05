import sharp from "sharp";
import { PNG_EMBED_PIXELS, PNG_MAX_PIXELS, pngInterlaced, pngSize } from "./sniff";

// Images in the PDFs Sila makes. A JPEG goes in as it is (a PDF carries its bytes; nothing is decoded). A PNG goes in
// as a JPEG of at most 12 megapixels, made by libvips on its own threads, which reads it line by line so the whole
// image never sits in memory (an interlaced one, taken up to 25 megapixels, is read whole there). Never decoded on the
// server's main thread, where pdf-lib would hold every page's pixels until the PDF is saved (SEC-21). What was uploaded
// stays as it was; this is only the copy inside Sila's PDF.

sharp.cache(false);
sharp.concurrency(1);
const SHRUNK = 12_000_000;
/** the most PNG pixels one PDF of photos is made from: 30 pages of 8 megapixels (SEC-21) */
export const PAGES_PIXELS = 30 * 8_000_000;

/** The PNG pixels of these photos, from their headers, before any is decoded (a JPEG's never are). */
export const pngPixels = (files: { bytes: Buffer; mime: string }[]) =>
  files.reduce((n, f) => { const s = f.mime === "image/png" ? pngSize(f.bytes) : null; return n + (s ? s.w * s.h : 0); }, 0);

/** The image as a PDF page can carry it, or null when it can't be (not a JPEG or PNG, or past the limits). */
export async function forPdf(bytes: Buffer, mime: string): Promise<{ bytes: Buffer; mime: "image/jpeg" } | null> {
  if (mime === "image/jpeg") return { bytes, mime };
  if (mime !== "image/png") return null;
  const s = pngSize(bytes);
  if (!s || s.w * s.h > PNG_MAX_PIXELS) return null;
  const interlaced = pngInterlaced(bytes);
  if (interlaced && s.w * s.h > PNG_EMBED_PIXELS) return null;
  const k = Math.min(1, Math.sqrt(SHRUNK / (s.w * s.h)));
  const out = await sharp(bytes, { limitInputPixels: PNG_MAX_PIXELS, sequentialRead: !interlaced })
    .resize(Math.max(1, Math.round(s.w * k)), Math.max(1, Math.round(s.h * k)), { fit: "fill" })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return { bytes: out, mime: "image/jpeg" };
}
