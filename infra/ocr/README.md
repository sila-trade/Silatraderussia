# Sila OCR

**Not used by default since 4 November 2026.** Sila reads with its own engine inside the app (`server/src/reader/engine.ts`):
Tesseract 5's Russian and English models on every page that has no text of its own, each word taken from the model of
its script, and checked against the PDF's own text where it has some (`READER_OCR=local`, the default; the
app's image installs Tesseract and poppler). This service is kept as an alternative, used only where `READER_OCR_URL` is
set; its measured answers are what `server/test/reader-measured.test.ts` replays.

Reads the text of a scan or a photo for Sila's reader, on Sila's own machines, in Russian and English. Without it, Sila
reads only PDFs that carry their own text, and the sender types a scan's details.

- **What runs:** two fixed OCR engines on the CPU, on every page:
  - PaddleOCR's PP-OCR detection and recognition models (RapidOCR, ONNX Runtime, about 30 MB) for Latin letters and figures;
  - Tesseract 5 with its Russian and English models (Debian's packages), which reads Cyrillic and gives a second reading of the rest.
- **What it does:** a photographed page is squared up (its four corners found against what is round it) and its light
  evened out; then both engines read it. What the two read alike is sure; what they read differently, or only one of
  them saw, is unsure, and Sila's fixed rules (`server/src/reader/rules.ts`) leave it, or mark it, for the sender to
  check rather than fill a field with a wrong value. Cyrillic only Tesseract reads, at its own confidence; the figures
  among Russian words are checked against PaddleOCR's like any others. A PDF's own text that a word processor stored
  other than it prints is checked against, or read by, this service too (`readWithRules`).
- **What it doesn't do:** keep files, call out to the internet, or decide anything. No generative model: an engine that
  writes out what it believes is on the page can give a clean, wrong value; these read what they see, and say how sure.

Run it beside the server and point the server at it:

```
docker build -t sila-ocr infra/ocr && docker run -p 8090:8090 -e OCR_TOKEN=… sila-ocr
READER_OCR_URL=http://ocr:8090 READER_OCR_TOKEN=…   # on the server
```

Sizing: 2 to 4.5 seconds a page on 4 CPU cores (the two engines side by side), about 1 GB of memory at its peak; one
file at a time.

## Sila's own engine on Russian documents (25 November 2026)

Measured the same way, field by field, on Sila's own engine (`server/src/reader/engine.ts`, `READER_OCR=local`):
28 Russian documents of 10 kinds (198 fields: commercial invoices in Russian and bilingual, packing lists, CMR
consignment notes, EAEU certificates and declarations of conformity, veterinary certificates, Rosselkhoznadzor import
permits, state registration certificates, transit declarations, contracts), made by `npm run reader-samples-ru`; and
the 12 English documents of `npm run reader-samples` (146 fields), scanned and photographed the same way.

| Documents | Before | Now |
|---|---|---|
| Russian, the PDF itself | 39.7% right; 14 wrong as sure | 100% right; none wrong as sure |
| The same, scanned (200 dpi JPEG) | 37.9% right; 4 wrong as sure | 91.4% right; none wrong as sure |
| The same scans as PDFs | 38.4% right; 4 wrong as sure | 93.4% right; none wrong as sure |
| The same, photographed | 46.5% right; 2 wrong as sure | 77.8% right; none wrong as sure |
| English, scanned | 26.7% right; 5 wrong as sure | 85.6% right; none wrong as sure |
| English, photographed | 42.5% right | 84.9% right; none wrong as sure |

- Before: the PDFs before the reader knew the Russian labels; the scans and photos with those labels, before the
  engine's changes below.
- What lifted the scans and photos: a speckled page cleaned of its specks before it is read (the specks, read as marks
  over the letters, cost a third of the fields); a table's rules taken out (Tesseract read the goods' rows of a ruled
  table badly or not at all); a page lit unevenly, a photo, read with a threshold by area (Sauvola's).
- What lifted the Russian reading: the labels and headings as Russian documents print them, broken over lines or
  beside their English; a code the two models read differently taken letter by letter from the model of its script
  ("ЕАЭС RU С-CN.АБ10.В.01100/26": the Russian model reads "Б", the English "CN"); an EAEU registration number and a
  Russian plate written in the script their formats set; a figure's thousands set off by a space ("12 876").
- What is still marked rather than right: a code whose letters both scripts print alike ("РС" or "PC"), which no page
  tells apart; a photo's goods table where the photo blurs its rules into its figures.

## Measured (26 October 2026)

These were measured with Tesseract's Arabic model, before the Russian one replaced it (25 November 2026): the English
rows hold for both. The Russian measurement is above.

Field by field through Sila's rules, against what each document states. A field is right, left blank, wrong but marked
for the sender to check, or wrong and filled as sure (the one that must not happen).

| Documents | PaddleOCR alone (before) | Both engines, cross-checked |
|---|---|---|
| English, 63 documents of 19 kinds (586 fields), scanned | 95.6% right; 7 wrong as sure | 95.6% right; 1 wrong as sure |
| The same, photographed | 92.2% right; 11 wrong as sure, and 9 values the document doesn't state | 98.0% right; 2 wrong as sure, none it doesn't state |
| Arabic and bilingual, 28 documents of 6 kinds (104 fields), the PDF itself | 66.3% right; 3 wrong as sure | 93.3% right; none wrong as sure |
| The same, scanned | 39.4% right; 7 wrong as sure | 76.0% right; none wrong as sure |
| The same, photographed | 36.5% right; 8 wrong as sure | 81.7% right; none wrong as sure |

- Without this service, an Arabic PDF's own text gives 43.3% of its fields and none wrong: the figures among Arabic
  words stay blank, as a word processor may store them other than it prints them (two of six published PDFs
  made in Word carried wrong figures in their text).
- The scans and photos are made from the documents by script: grey, 150-200 dpi, turned up to 1.5°, specks, JPEG; a
  phone photo skewed in perspective, its light falling off across the page, soft focus, the table round the page.
  Arabic trade documents aren't published, so the Arabic set (commercial invoices, packing lists, bills of lading,
  certificates of origin, health certificates, delivery orders) is generated in seven Arabic typefaces.
- Arabic print alone (KITAB-Bench, 110 images, character error rate): Tesseract 0.27, 0.05 on printed lines; PaddleOCR's
  Arabic models 0.55 (PP-OCRv5) and 0.83 (PP-OCRv4); its Latin model reads no Arabic.
- What is still filled wrongly as sure: a word both engines misread alike ("To r der" for "TO ORDER", "806 Im" for
  "806 lm").
