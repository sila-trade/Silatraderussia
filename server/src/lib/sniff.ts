// Files are what their first bytes say, never what a name or a sender claims.

/** What an upload may be, by its first bytes: PDF, PNG, JPEG, TIFF, WebP. */
export function sniff(b: Buffer): string | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0 && b[3] === 0x2a)) return "image/tiff";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

/**
 * A PNG's pixels, read from its header without decoding it; null when it can't be read, or is an animated PNG (whose
 * frames are decoded at sizes the header doesn't bound). Decoding costs several bytes a pixel, so a small file that
 * declares a vast image could take the server's memory.
 */
export function pngSize(b: Buffer): { w: number; h: number } | null {
  if (b.length < 33 || b.subarray(12, 16).toString("latin1") !== "IHDR") return null;
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (!w || !h || b.includes(Buffer.from("acTL")) || b.includes(Buffer.from("fcTL"))) return null;
  return { w, h };
}
/**
 * The most a PNG may be: libvips' standard limit, 268 megapixels (16,383 pixels square). Sila's PDFs carry one of up to
 * 25 megapixels as it is and shrink a larger one first, line by line (`lib/image.ts`); an interlaced PNG can't be read
 * line by line, so one of those is taken up to 25.
 */
export const PNG_MAX_PIXELS = 0x3fff * 0x3fff;
export const PNG_EMBED_PIXELS = 25_000_000;
/** Adam7 interlacing, from the header's last byte */
export const pngInterlaced = (b: Buffer) => b.length > 28 && b[28] === 1;
export const pngTooBig = (b: Buffer) => {
  const s = pngSize(b);
  return !s || s.w * s.h > PNG_MAX_PIXELS || (pngInterlaced(b) && s.w * s.h > PNG_EMBED_PIXELS);
};
