import sharp from "sharp";
import { PNG_EMBED_PIXELS, PNG_MAX_PIXELS, pngInterlaced, pngSize } from "./sniff";

// Images in the PDFs Sila makes. A JPEG goes in as it is (a PDF carries its bytes; nothing is decoded); so does a PNG of
// up to 25 megapixels. A larger PNG (a scan at a high resolution) is first shrunk to 12 megapixels by libvips, which
// reads it line by line so the whole image never sits in memory, and goes in as a JPEG. What was uploaded stays as it
// was; this is only the copy inside Sila's PDF.

sharp.cache(false);
sharp.concurrency(1);
const SHRUNK = 12_000_000;

/** The image as a PDF page can carry it, or null when it can't be (not a JPEG or PNG, or past the limits). */
export async function forPdf(bytes: Buffer, mime: string): Promise<{ bytes: Buffer; mime: "image/png" | "image/jpeg" } | null> {
  if (mime === "image/jpeg") return { bytes, mime };
  if (mime !== "image/png") return null;
  const s = pngSize(bytes);
  if (!s || s.w * s.h > PNG_MAX_PIXELS) return null;
  if (s.w * s.h <= PNG_EMBED_PIXELS) return { bytes, mime };
  if (pngInterlaced(bytes)) return null;
  const k = Math.sqrt(SHRUNK / (s.w * s.h));
  const out = await sharp(bytes, { limitInputPixels: PNG_MAX_PIXELS, sequentialRead: true })
    .resize(Math.max(1, Math.round(s.w * k)), Math.max(1, Math.round(s.h * k)), { fit: "fill" })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return { bytes: out, mime: "image/jpeg" };
}
