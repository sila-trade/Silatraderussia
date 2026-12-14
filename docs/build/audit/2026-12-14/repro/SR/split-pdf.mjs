// SR (second audit, 14 December 2026): a PDF of 30 pages that all draw the same ~22 MB image (random pixels, so it
// doesn't compress), under the 25 MB upload limit. Split into 30 one-page parts (POST /api/blobs/split), each part
// carries the whole image again: ~660 MB built in the server's memory before the day's budget is checked, outside
// the room uploads share (HELD_MAX). Run from server/ (pdf-lib is its dependency):
//   node ../docs/build/audit/2026-12-14/repro/SR/split-pdf.mjs <out.pdf>
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
const require = createRequire(process.cwd() + "/package.json");
const { PDFDocument, PDFRawStream, pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject } = require("pdf-lib");
const W = 2700, H = 2700; // 2700 x 2700 x 3 bytes = 21.9 MB of RGB
const pdf = await PDFDocument.create();
const dict = pdf.context.obj({ Type: "XObject", Subtype: "Image", Width: W, Height: H, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Length: W * H * 3 });
const ref = pdf.context.register(PDFRawStream.of(dict, randomBytes(W * H * 3)));
for (let i = 0; i < 30; i++) {
  const p = pdf.addPage([595, 842]);
  const name = p.node.newXObject("Im", ref);
  p.pushOperators(pushGraphicsState(), concatTransformationMatrix(500, 0, 0, 500, 40, 160), drawObject(name), popGraphicsState());
  p.drawText(`page ${i + 1}`, { x: 40, y: 800, size: 12 });
}
const out = await pdf.save({ useObjectStreams: false });
fs.writeFileSync(process.argv[2], out);
console.log(process.argv[2], out.length, "bytes");
