# 0023 · Scans are read by Sila's OCR, and a form is filled only when the sender presses Autofill

**Context.** Sila's rules reader read only PDFs that carry their own text, laid out like Sila's samples. Tested on real
documents in October 2026, it read 2 of 21 fields from a real scanned commercial invoice, none of 11 from a real scanned
bill of lading, and 8 of 24 from six real supplier invoices with their own text. Scans and photos are common, and
layouts and languages vary by supplier. The reader also filled the form on its own as soon as a file uploaded.

**Decision.**
- **OCR for scans and photos:** RapidOCR (PP-OCR models on ONNX Runtime), run as Sila's own service (`infra/ocr`).
  Only the pages of a PDF that carry no text of their own are sent to it. Its words, with their positions and its own
  score, feed the same fixed rules a PDF's text does. A value is no surer than the OCR was of the words it came from,
  unless a check confirms it, such as a line's quantity times its price.
- **Docling was tested and not taken.** With its default OCR (EasyOCR) it read the scans at about a third of the fields,
  in a minute a page on four CPU cores. RapidOCR, alone, read the same scans in about 6 seconds a page, almost without
  error. Docling's table model rebuilt a goods table well. Sila's rules already rebuild tables from where words stand,
  so Docling's extra layout models bought no accuracy for their cost.
- **More general rules:**
  - labels in the wordings and languages trade invoices use: English, Russian, French, German, Spanish, Turkish, Arabic;
  - several labels on one line, and headings split over two lines;
  - box layouts (a label at the top of its box, the value under it);
  - month names in those languages, and two-digit years (always marked to check);
  - currency signs ("$" alone is marked to check);
  - the seller's block, and the carrier signing "for" itself;
  - where a goods table ends.

  Each value that fails its own check is marked: a line's sum, a container's check digit, a date that reads two ways.
- **Autofill:**
  - Sila reads the file as it uploads, and fills the form only when the sender presses Autofill.
  - Each field it filled stays tinted until the sender changes it, and the ones it isn't sure of are marked.
  - The document shows beside the form to check against.
  - Nothing is sent until the sender signs.

**Measured after.**
- Sila's own samples: 100% of fields on all four types (they were 50 to 95%).
- The real scanned invoice: 21 of 21 fields. The real scanned bill of lading: 8 of 11, the rest left empty.
- Held-out documents the rules were never tuned on:
  - 12 scanned invoices: 96% of fields right, the rest marked, none wrong without a mark;
  - 5 real invoices with their own text, two of them in Dutch (a language the rules don't know): 29% right, the rest
    left empty for the sender, none wrong.

**Costs.**
- Fixed rules hold for the layouts and languages they know. A new one leaves fields empty for the sender to type,
  rather than filling them wrong, until rules for it are added.
- The OCR needs its own small service: about 400 MB of memory and a few seconds a page. It is off unless
  `READER_OCR_URL` is set; without it, a scan is typed as before. (Since 4 November 2026 the OCR is Sila's own engine
  inside the app, `server/src/reader/engine.ts`: Tesseract's Russian and English models since 25 November 2026 (its
  Arabic model before), each word from the model of its script, checked against a PDF's own text. The service is the
  alternative where `READER_OCR_URL` is set. Run plan D180.)
