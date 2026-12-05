// A PDF of one blank page, as small as one can be written and still open as a document (an upload must: scan.ts
// pdfUnopened); the tag makes each its own file, by its bytes and so by its fingerprint.
export const onePage = (tag = "") => Buffer.from(`%PDF-1.7
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj
% ${tag.replace(/\n/g, " ")}
trailer << /Root 1 0 R >>
%%EOF
`, "latin1");
