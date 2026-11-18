// pdf.js renders a document's own pages in the browser (components/live/original.tsx) through its worker, which the
// app serves from its own origin (the content policy allows no other): copied from the package before each build
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const from = path.join(here, "..", "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.min.mjs");
fs.copyFileSync(from, path.join(here, "..", "public", "pdf.worker.min.js"));
