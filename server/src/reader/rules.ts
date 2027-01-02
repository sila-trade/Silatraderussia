import { COUNTRY, DOC_GROUPS, entryKind, PACKAGE_KINDS, packageKindOf, POSTS, UNION_MEMBERS, type EntryKind } from "@core/catalog";
import { validIban } from "@core/parties";
import type { DocType } from "@core/types";
import { awbOk, containerOk, wagonOk } from "@core/engine";
import { coversOn } from "@core/entry-rules";
import { endsInForm, isLegalForm } from "@core/legal-forms";
import { declarationNoOk } from "@core/procedure";
import { GENERAL, LIBRARY } from "@core/library";
import { linesUnder, tariffReady } from "@core/tariff";
import { AR_TITLES } from "./titles-ar";
import { Unreadable } from "./claude";
import { keptReads } from "@core/doc-fields";
import { flightsIn, LINE_FIELDS, ONLY, SCALARS, scalarsOf, type ReadLine, type ReadValue, type Reading } from "./fields";
import { engineText, ocrPages } from "./engine";
import { ocrText, type OcrConfig } from "./ocr";
import { garbled, hasText, joined, junkLayer, MAX_PAGES, pdfText, type TextLine } from "./text";
import { sniff } from "../lib/sniff";
import { isWorkbook, workbookCells } from "../lib/workbook";

// Sila's own reader: nothing leaves Sila's machines (research/21). It reads the text a PDF carries (reader/text.ts), or
// that Sila's OCR reads off a scan or a photo (reader/ocr.ts), by fixed rules: a field is the value printed beside or under its label ("Invoice no.", "Port of loading"…), a goods
// line is a row of the table under its column headings, and a value with its own check (a container number's check
// digit, an air waybill's, a date, a currency code, an Incoterms rule) is read only when it passes it. Each value says
// how sure the rules are: one that passed its own check, or that the document's totals confirm, is sure; one taken
// without a label, a date that could be read two ways, or one the OCR wasn't sure of, is marked for the sender to check.
// Without the OCR a scan is unreadable and the sender types it. The sender checks every field either way.

export const RULES_VERSION = "r71";

/** a cell's text, where it stands, and how sure the text itself is (1 for a PDF's own text; an OCR's own score for a scan) */
type Cell = { s: string; x0: number; x1: number; c: number; ws?: { s: string; x0: number; x1: number }[] }; // (ws: its words, where they stand)
type Row = { page: number; y: number; h: number; cells: Cell[]; text: string };
/** A word only a bank's name carries ("Al Rajhi Bank", "Banque Misr", "Türkiye İş Bankası", "مصرف الراجحي"). */
const BANK_WORD = /(?<!\p{L})(bank|banque|banca|banco|bancorp|banka|bankası|bankasi|sparkasse)(?!\p{L})|بنك|مصرف/iu;
/** a value found with its label; `rest`: the cells after it on the same line (a total row's other amounts) */
/** words read as a value (a date, a day to pay by): how sure their reading is, before the way they were found */
type Parsed = { s: string; conf: number };
type Found = Parsed & { way: Way; label?: string; rest?: string[]; inRun?: true; read?: number; /** where its words ran on to the lines under its box: the first line's */ first?: string }; // (read: how sure the text itself is)

/**
 * How a value was found on the page, and how sure that way can make the reader of it, whatever its words' own score
 * (docs/build/FACTS-PLAN.md step 7, part 6). The sender confirms what is read below the check bar (config.ts
 * READER_CHECK_BELOW, 0.9): a value printed with its label, or proved by a check of its own, is as sure as its words;
 * one found any looser way stays below the bar, so its sender confirms it whatever a new document's layout makes of the
 * rules. Every value the rules read names its way (`put`).
 */
export const WAY = {
  /** printed with its label: after its colon, beside it, or under its heading in its box; a SWIFT message's field by its tag */
  box: 1,
  /** proved by a check of its own: check digits that hold, a currency code on ISO 4217's list, a total its lines add up to */
  checked: 1,
  /** in its box, but its label run into it without a colon, or its words run on to the lines under it */
  runOn: 0.85,
  /** by where it stands: a letterhead, the head of the first page, a certification box, the line under a signature */
  place: 0.85,
  /** in a sentence of the text, by the words around it */
  prose: 0.85,
  /** added up from the figures each line prints, where the document prints no total */
  added: 0.85,
} as const;
export type Way = keyof typeof WAY;

/** A line's cells: its words, split where they stand apart as a table's cells do. */
function cellsOf(l: TextLine): Cell[] {
  const out: Cell[] = [];
  l.words.forEach((w, i) => {
    // an OCR already joins the words of a phrase into one box: boxes standing apart are cells (a PDF's text comes in
    // runs of any length, joined here unless the gap is a column's)
    // (Sila's own OCR gives words, each where it stands, as a PDF's text does: set apart as a PDF's text is)
    const phrase = w.c !== undefined && !w.word;
    const prev = l.words[i - 1], gap = prev ? w.x - (prev.x + prev.w) : Infinity, cellGap = phrase ? Math.max(2, w.h * 0.25) : Math.max(6, w.h * 1.05);
    // a figure set apart from its neighbour by more than a space is a column of its own, however narrow the table
    // ("16   1,920   2,010": packages, net and gross kg)
    const figure = (s?: string) => !!s && /^[(-]?\d[\d.,/-]*%?\)?$/.test(s);
    const before = figure(out[out.length - 1]?.s.split(" ").pop()), after = figure(w.s.trim().split(" ")[0]);
    // an OCR's boxes are its own phrases: two of them beside a figure are two cells, even close ("0207121001" and
    // "54,000" under narrow headings), and two figures even touching, as a scan's slight tilt sets them ("5,400" "54,000")
    // (a word's own height on a photo is its letters' ("x" stands lower than "2"): the line's type is the taller of the two;
    // a figure and a word beside it part only further than a space, "2 x 6 kg cartons" staying one description: C1 by
    // hand on Test, 8 November)
    const H = Math.max(w.h, prev?.h ?? 0);
    // (a figure's thousands set off by a space, as Russian prints them, "12 876", part only as far apart as a column)
    // (and an account's figures in groups of four, "3602 0004 1920 0188 571")
    const thousands = before && ((/^\d{3}(?:[.,]\d{1,3})?$/.test(w.s.trim()) && /(?:^|\s)\d{1,3}$/.test(out[out.length - 1]?.s ?? "")) || (/^\d{3,4}$/.test(w.s.trim()) && /(?:^|\s)\d{4}$/.test(out[out.length - 1]?.s ?? "")));
    const apart = phrase ? (before && after ? gap > -w.h : gap > 2 && (before || after)) : gap > Math.max(3, H * 0.6) && ((before && after && !thousands) || ((before || after) && gap > H * 0.9));
    if (!prev || gap > cellGap || apart) out.push({ s: w.s.trim(), x0: w.x, x1: w.x + w.w, c: w.c ?? 1, ws: [{ s: w.s.trim(), x0: w.x, x1: w.x + w.w }] });
    else { const c = out[out.length - 1]; c.s = `${c.s}${gap > w.h * 0.15 && !c.s.endsWith(" ") ? " " : ""}${w.s}`.replace(/\s+/g, " ").trim(); c.x1 = w.x + w.w; c.c = Math.min(c.c, w.c ?? 1); c.ws?.push({ s: w.s.trim(), x0: w.x, x1: w.x + w.w }); }
  });
  // "Facture n°562044387", "Invoice #INV-1": the sign apart from the number it heads
  for (const c of out) c.s = c.s.replace(/(n[°º]|#|№)(?=[A-Za-z0-9])/g, "$1 ");
  const h = Math.max(...l.words.map((w) => w.h));
  return out.filter((c) => c.s).flatMap(byLabel).flatMap((c) => twoHeadings(c, h));
}
/**
 * Headings set close enough to join, "DESCRIPTION OF GOODS QUANTITY": each run a column's name, two cells. And a narrow
 * table's headings a few points apart, "Price /", "Amount /" and "Packages" (more than a space between them): a cell
 * each where two or more of them name different columns, even when the whole names one ("Price / Amount" by either of
 * its halves), a part that names none going with the one before it (simulated runs, 29 November: a bilingual invoice
 * lost its price, its packages and its gross weight).
 */
function twoHeadings(c: Cell, h: number): Cell[] {
  const ws = c.ws ?? [];
  if (ws.length < 2) return [c];
  const parts: (Cell & { k?: keyof ReadLine })[] = [];
  for (const w of ws) {
    const p = parts[parts.length - 1];
    if (p && w.x0 - p.x1 <= 0.6 * h) { p.s = `${p.s} ${w.s}`; p.x1 = w.x1; p.ws!.push(w); }
    else parts.push({ s: w.s, x0: w.x0, x1: w.x1, c: c.c, ws: [w] });
  }
  for (const p of parts) p.k = column(p.s);
  if (new Set(parts.map((p) => p.k).filter(Boolean)).size >= 2) {
    const out: Cell[] = [];
    for (const p of parts) {
      const last = out[out.length - 1];
      if (!p.k && last) { last.s = `${last.s} ${p.s}`; last.x1 = p.x1; last.ws = [...last.ws!, ...p.ws!]; }
      else out.push({ s: p.s, x0: p.x0, x1: p.x1, c: p.c, ws: p.ws });
    }
    return out;
  }
  if (column(c.s)) return [c];
  for (let k = 1; k < ws.length; k++) {
    const a = ws.slice(0, k), b = ws.slice(k), left = a.map((w) => w.s).join(" "), right = b.map((w) => w.s).join(" ");
    if (column(left) && column(right)) return [{ s: left, x0: a[0].x0, x1: a[a.length - 1].x1, c: c.c, ws: a }, { s: right, x0: b[0].x0, x1: b[b.length - 1].x1, c: c.c, ws: b }];
  }
  return [c];
}

/** "Vessel: COSCO TAURUS Voyage: 10E" printed as one run of words: a cell for each label and its value, cut where a
 * label Sila knows starts in the first one's value (a word before a colon that isn't a label stays in the value). */
function byLabel(c: Cell): Cell[] {
  // only inside a value: after a label's colon, with some of the value before the cut; or, where the run starts with a
  // value of its own (the label before it in the cell to its left: "PL-26-02040 Дата / Date: 02.10.2026"), after a
  // first word that holds a figure
  const first = c.s.search(/[:：]\s*\S/), lead = /^\S*\d\S*\s/.exec(c.s)?.[0].length ?? -1;
  if (first < 0 && lead < 0) return [c];
  // (a cell that is a label whole, its box's number and its explanation with it, is no label and value)
  if (ALL.some((re) => fits(re!, c.s))) return [c];
  const cuts = [...c.s.matchAll(/\s(?=([^\s:：][^:：]{0,40}?)\s*[:：])/g)].filter((m) => ((first >= 0 && m.index! > first + 1 && /\S/.test(c.s.slice(first + 1, m.index))) || (lead > 0 && m.index! + 1 >= lead && !c.s.slice(lead, m.index! + 1).trim())) && known(m[1])).map((m) => m.index! + 1);
  if (!cuts.length) return [c];
  const per = (c.x1 - c.x0) / Math.max(1, c.s.length);
  return [0, ...cuts].map((from, i, all) => {
    const to = all[i + 1] ?? c.s.length;
    return { s: c.s.slice(from, to).trim(), x0: c.x0 + from * per, x1: c.x0 + to * per, c: c.c };
  }).filter((x) => x.s);
}

// (a form's box keeps its label without the box's number: "5. Country of origin", "8. HS code", and a SWIFT message's
// field without its tag: "Reference (20)", "Value date (32A)", and a CMR's box its number, "Consignee (2)" (manual run
// M5 F54 read "(2)" as the consignee); on a scan, a speck or a
// space read as a mark between two words is a space, "Delivery.order no.", "Packing-list no.", "Shipping'marks", and a
// speck after a word nothing, "Packing. list no.", "Date of issue."; "d'origine", "shipper's", "No. of" and "n.w." keep theirs)
// (a label or a heading whose translation is on the line under it, "Price /" over "Цена", "Invoice No. /" over "Инвойс
// №", or the end of one, "/ Места", is the words beside the slash: simulated runs, 29 November)
// (a slash after a heading's word that a scan read as "!": "КОЛИЧЕСТВО!" over "ШТ", the real shipments' run)
const key = (s: string) => s.toLowerCase().replace(/(?<=\p{L}{3})!(?=\s|$)/gu, "/").replace(/^\s*[/|]\s*(?=\p{L})|(?<=[\p{L}.)№])\s*[/|]\s*$/gu, "").replace(/(?<=\p{L}{2})['’`.:;,](?=\p{L}{2})|(?<=\p{L}{3})-(?=\p{L}{3})/gu, " ").replace(/(?<=\p{L}{3})\.(?=\s+\p{L})/gu, "")
  .replace(/^\d{1,2}[.)]\s+(?=\p{L})/u, "").replace(/(?<=\p{L}{3}|\))\.\s*$/u, "").replace(/[:：]\s*$/, "").replace(/(?<=\p{L}{3}),\s*$/u, "").replace(/(?<=\p{L})\s*\(\d{1,2}[a-z]?\)$/u, "").replace(/\s+/g, " ").replace(/(n[°º]|#|№)\.\s*$/, "$1").replace(/\s*(n[°º]|#|№)$/, " no").replace(/^(n[°º]|#|№)\s*/, "no ").trim();
/** a label as a pattern names it: as printed, else without its accents (a scan's speck over a letter, "Port of dischárge") */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
// (a form's box keeps its number before its label, "16 Перевозчик", "1 Sender", a veterinary certificate's two levels,
// "1.5 Сертификат №": a label's, never a goods cell's "16 cartons")
const BOX_NO = /^\s*\d{1,2}(?:\.\d{1,2})*\.?\s*(?=\p{Lu}\p{L}{2})/u;
// (and says in brackets what goes in it, "Отправитель (наименование, адрес, страна)", "Sender (name, address, country)":
// the label is the words before; a unit, "(kg)", or a box's number, "(2)", stays)
const explained = (s: string) => s.replace(/\s*\((?![^()]*\d)[^()]{4,}\)/gu, "");
const fitsOne = (re: RegExp, s: string) => [s, explained(s)].some((x) => { const k = key(x.replace(BOX_NO, "")); return re.test(k) || (plain(k) !== k && re.test(plain(k))); });
/** the longest a label printed beside its translation is taken to be */
const LABEL_MAX = 200;
/** "Номер счета / Invoice No.", "Invoice No. / رقم الفاتورة": a label printed beside its translation, either first */
const halves = (raw: string) => {
  // (a form's box keeps its number before both halves: "16 Перевозчик / Carrier")
  const s = explained(raw).replace(BOX_NO, "").replace(/^\d{1,2}[.)]\s+(?=\p{L}{3})/u, "");
  // (a label is a few words in each language: a longer line is text, and the patterns below would take minutes on a
  // workbook cell of ten thousand characters)
  if (/\d/.test(s) || s.length > LABEL_MAX) return [];
  // (beside its Chinese, as an SMGS waybill prints its boxes: "Отправка № / 运单号码")
  const han = /^(.*?\p{L}.*?)\s*[/|]\s*(\p{Script=Han}[^/|]*)$/u.exec(s) ?? /^(\p{Script=Han}[^/|]*?)\s*[/|]\s*(.*\p{L}.*)$/u.exec(s);
  if (han && !/\p{Script=Han}/u.test(han[1] + (han[0].startsWith(han[1]) ? "" : han[2]))) return han[0].startsWith(han[1]) && !/\p{Script=Han}/u.test(han[1]) ? [han[1].trim(), han[2].trim()] : [han[2].trim(), han[1].trim()];
  // (split at the slash or bar that stands between them where there is one: "Цена, USD / Price, USD", not before the
  // first Latin word of the Russian half)
  const at = /^(.*[\p{Script=Arabic}\p{Script=Cyrillic}][^/|]*?)\s*[/|]\s*([A-Za-z][^/|]*)$/u.exec(s) ?? /^([A-Za-z][^/|]*?)\s*[/|]\s*([\p{Script=Arabic}\p{Script=Cyrillic}][^/|]*)$/u.exec(s);
  if (at) return [at[1].trim(), at[2].trim()];
  // (or two Latin-script languages, a Turkish blank's "Araç Plakası / Truck plate number": halves of two words or more
  // each, spaced about the slash, so "Buyer / consignee", two labels joined, stays one)
  const two = /^(\p{L}[^/|]*?\s\S[^/|]*?)\s+[/|]\s+(\p{L}[^/|]*?\s\S[^/|]*)$/u.exec(s);
  if (two && /^[A-Za-z]/.test(two[2]) && !/[\p{Script=Arabic}\p{Script=Cyrillic}]/u.test(s)) return [two[1].trim(), two[2].trim()];
  const m = /^(.*?[\p{Script=Arabic}\p{Script=Cyrillic}][^A-Za-z]*?)\s*[/|]?\s*([A-Za-z][^\p{Script=Arabic}\p{Script=Cyrillic}]*)$/u.exec(s)
    ?? /^([^\p{Script=Arabic}\p{Script=Cyrillic}]*?[A-Za-z][^\p{Script=Arabic}\p{Script=Cyrillic}]*?)\s*[/|]?\s*([\p{Script=Arabic}\p{Script=Cyrillic}].*)$/u.exec(s);
  return m ? [m[1], m[2]] : [];
};
/** a label without the words in a script no pattern is in, where a Latin one is printed beside them: "发票号码 Invoice No."
 * is "Invoice No." (RD-17); a label in that script alone stays as it is */
const latinPart = (s: string) => (/[A-Za-z]/.test(s) && /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s)
  ? s.replace(/[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\u3000-〿！-／：-＠]+/gu, " ").replace(/\s+/g, " ").trim() : undefined);
const fits = (re: RegExp, s: string) => fitsOne(re, s) || halves(s).some((h) => fitsOne(re, h)) || (latinPart(s) !== undefined && fitsOne(re, latinPart(s)!));
const overlap = (a: Cell, b: Cell) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);

// ---------------------------------------------------------------- labels

type Scalar = Exclude<keyof Reading, "lines" | "covers">;
/** every word documents print for a kind of package (UN/ECE Rec. 21): "cases", "ctns", "bags", "pallets", "drums" */
const KIND_WORDS = Object.entries(PACKAGE_KINDS).filter(([k]) => k !== "NE").map(([, v]) => v.words.source.replace(/^\^\(?|\)?\$$/g, "")).join("|");
/** a label or a heading counting packages by their kind: "Cases", "Total cartons", "No. of bags", "Quantity of drums" */
/** a count with the kind of its packages at the start of a run ("5,400 cartons Frozen whole broiler chickens") */
const COUNTED = new RegExp(`^(\\d[\\d,.]*)\\s*(?:${KIND_WORDS})(?![\\p{L}\\p{N}])`, "iu");
/** a value that is a figure first ("5,400 cartons", "56,700 kg"): not a heading's neighbour that only holds one ("CS"
 * over a logo's address, "Crescent Star House, 22 Marina Walk") */
// (and no tax number or code of seven figures or more: "TIN: 1234567890" is no count of tins)
const figureFirst = (x: string) => /^\d/.test(x.trim()) && !/^\d{7,}$/.test(x.trim());
const KIND_LABEL = new RegExp(`^(total |no\\.? of |number of |total number of |quantity of |qty of )?(${KIND_WORDS})$`);
const either = (a: RegExp, b: RegExp) => new RegExp(`(?:${a.source})|(?:${b.source})`);
// The labels documents print, in the wordings suppliers, carriers and chambers use (English first, then the French,
// German, Spanish, Turkish and Arabic forms common on invoices; the Russian ones below). A label is matched whole, ignoring case,
// a trailing colon, and "No." written as "#" or "N°".
const LABEL: Partial<Record<Scalar, RegExp>> = {
  date: /^(date|dated|date of issue|issue date|issued|issued on|executed on|executed on \(date\)|date issued|issuing date|invoice date|date of invoice|billing date|bill date|document date|shipped on board|shipped on board on|on board date|shipped on board date|laden on board|laden on board date|on board|date of shipment|flight \/ date|place and date of issue|date de facture|date d'émission|datum|rechnungsdatum|ausstellungsdatum|fecha|fecha de factura|fecha de emisión|tarih|fatura tarihi|düzenleme tarihi|التاريخ|تاريخ الفاتورة|تاريخ الإصدار|تاريخ الشحن|تاريخ الشحن على متن السفينة)$/,
  currency: /^(currency|curr\.?|currency code|invoice currency|devise|währung|moneda|döviz|para birimi|العملة)$/,
  incoterm: /^(terms|incoterms?( 20(10|20))?|delivery terms|terms of delivery|trade terms|price terms|terms of sale|terms of sale \(incoterms?\)|shipping terms|price basis|delivery basis|conditions de livraison|lieferbedingungen|condiciones de entrega|teslim şekli|شروط التسليم|شرط التسليم|شروط البيع|شرط البيع)$/,
  // (a charges document's row naming what it totals: "Total freight 21,500.00"; manual run 7, M111)
  total: /^(total amount|invoice total|total freight|total freight charges|freight total|total charges|total ocean freight|total sea freight|total air freight|total for this invoice|total facture|somme à payer|total à payer|invoice total amount|total invoice amount|total invoice value|grand total|general total|total value|total due|amount due|total amount due|balance due|total payable|amount payable|net amount payable|total \(incl\.? vat\)|total incl\.? vat|total ttc|montant total|montant ttc|net à payer|gesamtbetrag|rechnungsbetrag|endbetrag|gesamtsumme|importe total|total a pagar|genel toplam|toplam tutar|الإجمالي|المجموع|المبلغ الإجمالي|الإجمالي المستحق)$/,
  packages: either(/^(packages|total packages|total packages,? ?\(?(pcs|pkgs)\)?|no\.? of packages|number of packages|total number of packages|pieces|no\.? of pieces|number of pieces|cartons|total cartons|pkgs|no\.? of pkgs|colis|nombre de colis|packstücke|anzahl packstücke|bultos|koli|kap adedi|عدد الطرود)$/, KIND_LABEL),
  grossKg: /^(gross ?kgs?|gross weight|gross weight \(kgs?\)|(total )?gross weight,? ?\(?kgs?\)?|gross wt\.?|g\.? ?w\.?|total gross weight|gross weight kgs|poids brut|bruttogewicht|peso bruto|brüt ağırlık|الوزن القائم)$/,
  netKg: /^(net ?kgs?|net weight|net weight \(kgs?\)|(total )?net weight,? ?\(?kgs?\)?|net wt\.?|n\.? ?w\.?|total net weight|poids net|nettogewicht|peso neto|net ağırlık|الوزن الصافي)$/,
  vessel: /^(vessel|vessel name|ocean vessel|vessel \/ voyage|vessel and voyage|vessel voy\.? no\.?|vessel \/ voy\.?|(ocean )?vessel ?\/ ?voy\.? no\.?|ocean vessel ?\/ ?voyage( no\.?)?|navire|schiff|buque|gemi|السفينة|اسم السفينة|السفينة \/ الرحلة|السفينة والرحلة)$/,
  voyage: /^(voyage|voyage no\.?|voy\.? no\.?|voy\.?|voyage number|رقم الرحلة)$/,
  flight: /^(flights?|flight no\.?|flight number|flight ?\/ ?date|requested flight|requested flight ?\/ ?date|routing \/ flights?|routing and flights?)$/,
  plate: /^(truck|truck no\.?|truck plate( no\.?| number)?|plate|plate no\.?|plate number|vehicle|vehicle no\.?|vehicle plate|vehicle registration|registration no\.?|registration plate|trailer no\.?|رقم اللوحة|رقم الشاحنة)$/,
  pol: /^(port of loading|airport of departure|place of loading|place of receipt|place of taking over|place and date of taking over|place and date of taking over the goods|place and date of taking over of the goods|taking over|taken over|goods taken over|place of taking over of the goods|loading port|pol|port de chargement|verladehafen|puerto de carga|yükleme limanı|ميناء الشحن)$/,
  pod: /^(port of discharge|airport of destination|place of discharge|place of delivery|place designated for delivery|place of delivery of the goods|discharge port|destination|pod|port of destination|port de déchargement|löschhafen|puerto de descarga|boşaltma limanı|ميناء التفريغ|ميناء الوصول)$/,
  // (a block for both: "Exporter / producer", "Producer & exporter", "Exporter and manufacturer"; run D on Test, 10 November)
  producerName: /^(producer|(?:exporter|shipper)\s*(?:\/|&|and)\s*(?:producer|manufacturer)|(?:producer|manufacturer)\s*(?:\/|&|and)\s*(?:exporter|shipper)|name of producer|producer's name|producer's name and address|name and address of producer|manufacturer|manufacturer's name|name of manufacturer|name and address of manufacturer|fabricant|hersteller|productor|fabricante|üretici|المنتج|المنتِج|اسم المنتج|اسم المنتج وعنوانه|المنتج والمصدر|المصنع|الشركة المصنعة)$/,
  consigneeName: /^(consignee|buyer \/ consignee|consigned to|consigned to (the )?order of|(to )?(the )?order of|consignee \(name and address\)|consignee name|destinataire|empfänger|consignatario|alıcı|المرسل إليه)$/,
  issuingBody: /^(issued by|issuing authority|issuing body|issuer|certifying authority|carrier|name of carrier|issuing bank|issuing bank name|institution issuing the certificate|issuing institution)$/,
  customsOffice: /^(customs office|customs post|customs office of departure|office of departure|port of entry|point of entry|المركز الجمركي|المنفذ الجمركي|منفذ الدخول)$/,
  validUntil: /^(valid until|valid to|valid thru|validity|expiry|expiry date|expires|date of expiry|expiration date|(31d:?\s*)?date and place of expiry)$/,
  issuedIn: /^(issued in|country of issue|place of issue)$/,
  latestShipment: /^(latest shipment|latest date of shipment|latest shipment date)$/,
  creditBy: /^((the )?(l\/c|lc|letter of credit|credit) (to be|must be|shall be) (opened|established|issued)( by| before| not later than)?|latest date (for|of) (opening|issuance of) (the )?(l\/c|lc|letter of credit|credit)|(l\/c|lc) opening date)$/,
  freeUntil: /^(free time (ends|ends on|expires|expiry|expiry date|until|till|up to)|free (until|till|up to)|free storage (until|till|up to)|storage free (until|till|up to)|free days (until|till|up to)|last free day|free time last day|demurrage (starts|from)|detention (starts|from))$/,
  // (or by the port it is expected at, a carrier's own heading: "Expected at Saint Petersburg", D442)
  eta: /^(eta|expected arrival|expected arrival date|expected date of arrival|estimated arrival|estimated time of arrival|estimated date of arrival|arrival date|date of arrival|due to arrive|(expected|eta|due) (at|in) [a-z][a-z .'-]{1,30}|الوصول المتوقع|تاريخ الوصول المتوقع)$/,
  bic: /^(bic|bic \(swift\)|swift|swift code|swift \/ bic|bic \/ swift|bic code|swift bic)$/,
  payBank: /^(bank|bank name|bank details|banking details|bank information|beneficiary bank details|beneficiary's bank details|name of bank|beneficiary bank|beneficiary's bank|beneficiary bank name|seller's bank|our bank|banker|bankers|advising bank|بنك المستفيد|اسم البنك|البنك)$/,
  payAccount: /^(iban|iban no\.?|account|account no\.?|account number|a\/c|a\/c no\.?|beneficiary account|beneficiary account no\.?|bank account|bank account no\.?|رقم الحساب|الآيبان|الحساب)$/,
  // (as insurers print it: "Premium paid", "Premium amount", "Net premium"; R19, D257)
  premium: /^(premium|insurance premium|premium paid|premium amount|premium charged|net premium|total premium|قسط التأمين|القسط)$/,
  verifyRef: /^(verification code|verification no\.?|security code)$/,
  // (the day an inspection report's goods were inspected: the technical regulations)
  attached: /^(documents attached|attached documents|documents annexed|documents enclosed|beigefügte dokumente|ekli belgeler)$/,
  inspectedAt: /^(date of inspection|inspection date|inspected on|date inspected|inspection carried out on|date of examination|تاريخ الفحص|تاريخ المعاينة)$/,
  produced: /^(produced|production|date produced|prod\.? date|production date|date of production|produced on|manufactured on|manufacturing date|date of manufacture|slaughter date|date of slaughter|slaughtered on|latest production|latest production date|latest date of production|produced up to)$/,
  effective: /^(effective (date|from)|cover (effective|commences)( from)?|insurance effective( from)?|attachment date|risk attaches( from)?|date cover attaches|period of cover from|(date of )?commencement of (cover|risk))$/,
  buyerName: /^(sold to|bill to|billed to|invoice to|invoiced to|buyer|the buyer|buyer,? (and )?consignee|buyer ?\/ ?consignee|messrs\.?|customer|importer|acheteur|käufer|comprador|alıcı|المشتري|المستورد|اسم المستورد|العميل|السادة)$/,
  creditRef: /^((documentary )?credit (no|number|ref)\.?|l\/c (no|number|ref)\.?|lc (no|number)\.?|letter of credit (no|number)\.?|documentary credit|l\/c|credit ref(erence)?\.?)$/,
  originals: /^(originals issued|originals|no\.? of originals?( issued)?|number of originals?( issued)?|no\.? of original (b\/?ls?|bs\/l|bills?( of lading)?)( issued)?|number of original (b\/?ls?|bs\/l|bills?( of lading)?)( issued)?|original (b\/?ls?|bills? of lading) issued|عدد الأصول|عدد النسخ الأصلية|عدد السندات الأصلية)$/,
  // (the seals on a bill's containers: LB-05)
  seal: /^(seal|seals|seal no\.?|seal nos\.?|seal number|seal numbers|container seals?|seal \/ seals)$/,
  marks: /^(marks|shipping marks|marks (&|and) (nos?\.?|numbers)|marks ?\/ ?nos?\.?|marks & no\.?|marques|marques et numéros|markierungen?|marcas|العلامات|علامات الشحن)$/,
};
// The same labels as Russian documents print them, and the Russian halves of bilingual ones (a contract's specification,
// a Russian carrier's consignment note, a certificate or declaration of conformity, a permit, a bank's details), matched
// as the labels above are: whole, ignoring case and a trailing colon, "№" read as "No.", a hyphen between words a space
// ("завод-изготовитель").
const RU_LABEL: Partial<Record<Scalar, string>> = {
  date: "дата|дата документа|дата выдачи|дата составления|дата оформления|дата регистрации|дата счета|дата инвойса|дата счета фактуры|дата сертификата|дата декларации|дата регистрации декларации( о соответствии)?|дата регистрации сертификата( соответствия)?|дата регистрации свидетельства",
  currency: "валюта|валюта платежа|валюта контракта|валюта счета|код валюты",
  incoterm: "условия поставки|базис поставки|базисные условия поставки|условия поставки по инкотермс|условия поставки \\(инкотермс( 20(10|20))?\\)|инкотермс|условия продажи",
  total: "итого|всего|итого к оплате|всего к оплате|общая сумма|общая стоимость|сумма к оплате|итоговая сумма|всего по счету|итого по счету|общая стоимость товара",
  packages: "количество мест|кол-во мест|число мест|количество грузовых мест|грузовых мест|мест|количество упаковок",
  grossKg: "(вес брутто|брутто|масса брутто|общий вес брутто)(,? кг| \\(кг\\))?",
  netKg: "(вес нетто|нетто|масса нетто|общий вес нетто)(,? кг| \\(кг\\))?",
  vessel: "судно|название судна|наименование судна|морское судно",
  voyage: "рейс|номер рейса|рейс no",
  flight: "авиарейс|номер авиарейса|рейс самолета",
  plate: "номер автомобиля|гос номер|госномер|государственный номер|государственный регистрационный номер|транспортное средство|номер транспортного средства|тягач|номер тягача",
  pol: "порт погрузки|порт отгрузки|место погрузки|место погрузки груза|место и дата погрузки|место и дата погрузки груза|пункт погрузки|место отправления|пункт отправления|место приема груза|место и дата приема груза|аэропорт отправления|станция отправления",
  pod: "порт выгрузки|порт назначения|место выгрузки|пункт выгрузки|место разгрузки|место разгрузки груза|место назначения|пункт назначения|место доставки|место доставки груза|аэропорт назначения|станция назначения",
  producerName: "производитель|изготовитель|наименование производителя|наименование изготовителя|завод изготовитель",
  consigneeName: "грузополучатель|получатель|получатель груза|наименование получателя|грузополучатель \\(наименование и адрес\\)",
  issuingBody: "выдан|выдано|кем выдан|орган выдавший документ|орган по сертификации|орган \\S{2} сертификации|наименование органа по сертификации|перевозчик|учреждение страны экспортера,? выдавшее сертификат|учреждение,? выдавшее сертификат|орган,? выдавший сертификат",
  customsOffice: "таможенный пост|таможенный орган|таможенный орган отправления|таможня|пункт пропуска|место таможенного оформления",
  validUntil: "(действителен|действительна|действительно|действительны|действует) (до|по)|срок действия|срок действия (до|по)|дата окончания действия|дата окончания срока действия",
  issuedIn: "место выдачи|место составления|страна выдачи|выдан в|выдан",
  latestShipment: "последняя дата отгрузки|последний срок отгрузки|крайний срок отгрузки",
  eta: "дата прибытия|ожидаемая дата прибытия|ориентировочная дата прибытия|расчетная дата прибытия",
  bic: "swift|swift код|код swift|бик swift",
  payBank: "банк|банк получателя|наименование банка|банк бенефициара|банк получателя платежа|банковские реквизиты",
  payAccount: "расчетный счет|р/с|р/сч|счет получателя|номер счета получателя|текущий счет",
  premium: "страховая премия|премия|сумма страховой премии",
  attached: "прилагаемые документы|приложенные документы|приложенные к накладной документы|документы, приложенные к накладной",
  inspectedAt: "дата осмотра|дата досмотра|дата инспекции|дата проведения осмотра|дата экспертизы",
  produced: "дата производства|дата изготовления|изготовлено|произведено|дата выработки|дата убоя",
  effective: "дата вступления в силу|действует с|вступает в силу|страхование действует с",
  buyerName: "покупатель|плательщик|импортер|заказчик|покупатель,? (и )?грузополучатель|покупатель ?\\/ ?грузополучатель",
  creditRef: "аккредитив|аккредитив no|номер аккредитива|документарный аккредитив no",
  originals: "количество оригиналов|число оригиналов|количество экземпляров оригинала",
  marks: "маркировка|отметки и номера|маркировка и номера|знаки и номера",
  seal: "пломба|пломбы|номер пломбы|номера пломб|пломба no",
};
// The labels Chinese documents print (a small factory's invoice, packing list or specification; RD-17), matched as the
// Russian ones are.
const ZH_LABEL: Partial<Record<Scalar, string>> = {
  date: "日期|发票日期|开票日期|装箱日期", currency: "币种|币别|货币", incoterm: "贸易条款|价格条款|交货条款|价格条件|成交方式",
  total: "合计|总计|总金额|合计金额|金额合计|总价", packages: "件数|总件数|箱数|总箱数", grossKg: "(毛重|总毛重)(\\((千克|公斤|kgs?)\\))?",
  netKg: "(净重|总净重)(\\((千克|公斤|kgs?)\\))?", vessel: "船名", voyage: "航次", pol: "装运港|起运港|装货港", pod: "目的港|卸货港",
  consigneeName: "收货人", buyerName: "买方|购货方|购买方", producerName: "生产商|制造商|生产厂家|生产企业", marks: "唛头|唛头及编号|标记唛头",
};
for (const [k, ru] of [...Object.entries(RU_LABEL), ...Object.entries(ZH_LABEL)] as [Scalar, string][]) LABEL[k] = LABEL[k] ? either(LABEL[k]!, new RegExp(`^(${ru})$`)) : new RegExp(`^(${ru})$`);
/** The voyage an insurance document covers, as it words it: "Voyage: from Ningbo to Saint Petersburg", "From", "To". */
/** A port or airport of loading by its own name, read before a place of receipt or of taking over where both are printed. */
const POL_PORT = /^(port of loading|loading port|pol|airport of departure|port de chargement|verladehafen|puerto de carga|yükleme limanı|порт погрузки|порт отгрузки|аэропорт отправления|ميناء الشحن)$/;
/** Where a multimodal bill's carriage ends, the place its form asks ("Place of delivery", entry.tsx, by land): read before
 *  the port of discharge its sea leg ends at where both are printed (a FIATA multimodal bill to a border post through a
 *  EAEU port; manual run 8, M121: "Dammam (King Abdulaziz Port)" was read for "Pogranichny border post"). */
const POD_DELIVERY = /^(place of delivery|place designated for delivery|place of delivery of the goods|final place of delivery|место доставки|конечное место доставки|مكان التسليم)$/;
/** The types whose carriage ends at their place of delivery, the place their form asks (catalog.ts M-FBL: by land only). */
const ENDS_AT_DELIVERY: DocType[] = ["FBL"];
const VOYAGE: Record<"pol" | "pod", RegExp> = {
  pol: /^(from|voyage from|sailing from|shipped from|conveyance from|voyage at and from|at and from|place of loading|port of loading)$/,
  pod: /^(to|voyage to|destination|final destination|place of destination|port of discharge|port of destination)$/,
};
/** The voyage in one box: "Voyage: Nansha, Guangzhou, China to the Big Port of Saint Petersburg, Russia" ("from" before it, "via" after) */
/** A voyage written into the vessel's box: its name, then "voyage", "voy." or "V." and the voyage's number. */
const VOYAGE_IN = /^(.*?\p{L}.*?)[,;]?\s+(?:voyage|voy\.?|v\.)\s*(?:no\.?\s*)?([A-Z0-9][A-Z0-9/-]{1,11})$/iu;
const VOYAGE_ONE = /^(voyage|voyage covered|voyage insured|transit|route|journey|from \/ to|from - to|conveyance|conveyance and voyage|vessel and voyage|per conveyance)$/;
// (a voyage in legs, "Duisburg by road to Hamburg, by sea to Dammam, by road to Pogranichny road crossing, Russia": from its first
// place to its last, each without the way it goes; manual run M11 F107 read "Duisburg by road")
const voyageSplit = (s: string) => {
  const m = /^(?:(?:at and )?from\s+)?(.+?)\s+to\s+(.+?)(?:,?\s+via\s+.*)?[.,;]?$/i.exec(s.replace(/\s+/g, " ").trim());
  if (!m) return undefined;
  const legs = m[2].split(/,?\s+(?:by\s+(?:road|sea|air|rail|truck|vessel)\s+)?to\s+/i), way = /,?\s+by\s+(?:road|sea|air|rail|truck|vessel)$/i;
  // (the conveyance a certificate names with its voyage is no place: "PEARL CANTON V.046W, Nansha to the Big Port of Saint Petersburg",
  // "Busan to the Big Port of Saint Petersburg, Russia, per HMM PROMISE 0126W"; manual run M2 F31)
  return { pol: m[1].replace(way, "").replace(/^[A-Z0-9 .'-]*\d[A-Z0-9 .'-]*,\s*/, "").replace(/,$/, ""), pod: legs[legs.length - 1].replace(way, "").replace(/,?\s+per\s+.*$/i, "") };
};
const NUMBER: Record<EntryKind, RegExp> = {
  invoice: /^((commercial |tax |export |proforma |pro forma )?invoice ?(no|nr|num|number|#|ref|reference|id)\.?|(pro ?forma|p\/?i) ?(no|nr|number|#)\.?|inv\.? ?(no|#)\.?|facture no|no de facture|numéro de facture|rechnung no|rechnung nr\.?|rechnungsnr\.?|rechnungsnummer|rechnungs-nr\.?|factura no|número de factura|fatura no|fatura numarası|رقم الفاتورة)$/,
  // (and a weight certificate's or weight list's own number: in bulk it stands for the packing list)
  packing: /^(packing list (no|nr|number)\.?|p\/l no\.?|packing list ref\.?|(weight (certificate|list|note) |certificate )(no|nr|number)\.?|رقم قائمة التعبئة|رقم القائمة|رقم الشهادة)$/,
  origin: /^((certificate|reference) (no|number)\.?|no\.?|certificate no|رقم الشهادة)$/,
  transport: /^((b\/l|bl|bill of lading|house b\/l|house bill of lading|hb\/l|hbl|awb|air waybill|house air waybill|house awb|waybill|cmr|(cmr |international |road )?consignment note|sea waybill|hawb|mawb|fbl|mtd|multimodal (transport )?(bill of lading|document)) ?(no|nr|number|#)\.?|b\/l|awb|mawb|hawb|رقم البوليصة|رقم بوليصة الشحن|رقم سند الشحن|رقم السند|رقم سند النقل)$/,
  certificate: /^((certificate|report|permit|licence|license) (no|number)\.?|no\.?|number|رقم الشهادة|رقم التصريح|رقم الإذن|رقم التقرير|الرقم)$/,
  paper: /^((licence|license|registration|certificate|membership) (no|number)\.?|no\.?|number|الرقم)$/,
  credit: /^((documentary )?credit (no|number)\.?|l\/c (no|number)\.?|lc (no|number)\.?)$/,
  charges: /^((invoice|policy|certificate|debit note) (no|number)\.?)$/,
};
/** The same as Russian documents print their numbers' labels ("Счет №", "Номер коносамента", "Разрешение №"). */
const RU_NUMBER: Partial<Record<EntryKind, string>> = {
  invoice: "счет no|счет фактура no|инвойс no|коммерческий счет no|счет проформа no|проформа no|номер счета|номер инвойса|номер счета фактуры|номер коммерческого счета|no счета|no инвойса",
  packing: "упаковочный лист no|номер упаковочного листа|отгрузочная спецификация no|весовая спецификация no",
  origin: "сертификат no|номер сертификата|сертификат происхождения no|no сертификата",
  transport: "коносамент no|номер коносамента|накладная no|номер накладной|транспортная накладная no|товарно транспортная накладная no|международная товарно транспортная накладная no|авианакладная no|номер авианакладной|железнодорожная накладная no|no накладной|no коносамента",
  certificate: "номер|регистрационный номер декларации о соответствии|регистрационный номер сертификата( соответствия)?|номер декларации о соответствии|номер сертификата соответствия|сертификат no|номер сертификата|сертификат соответствия no|декларация о соответствии no|номер декларации|разрешение no|номер разрешения|ветеринарный сертификат no|фитосанитарный сертификат no|свидетельство no|номер свидетельства|регистрационный номер|номер документа|no сертификата|no разрешения",
  paper: "номер|регистрационный номер|огрн|номер свидетельства|номер записи|свидетельство no|no",
  credit: "аккредитив no|номер аккредитива",
  charges: "счет no|номер счета|полис no|номер полиса|дебет нота no",
};
/** And as Chinese and Turkish documents print them (RD-17). */
const ZH_TR_NUMBER: Partial<Record<EntryKind, string>> = {
  invoice: "发票号码|发票号|发票编号|商业发票号|形式发票号", packing: "装箱单号|装箱单编号|çeki listesi no|çeki listesi numarası", transport: "提单号|运单号|运单号码",
};
for (const [k, ru] of [...Object.entries(RU_NUMBER), ...Object.entries(ZH_TR_NUMBER)] as [EntryKind, string][]) NUMBER[k] = either(NUMBER[k], new RegExp(`^(${ru})$`));
/** A type's own number label, where its form's kind reads another's (an export declaration reads its goods as an invoice
 * does, but its number is the declaration's, printed as the authority's form prints it, never the invoice's it lists:
 * "Certificate no." on R19's, D257). */
const TYPE_NO: Partial<Record<DocType, RegExp>> = {
  // (a bill of lading or a sea waybill printing its number under "No." alone at the head of its form, as the lines' own
  // forms do beside "Vessel / voyage" and the ports: the live run read none and the sender typed it, demo-3 run, 1 December)
  BL: either(NUMBER.transport, /^(no\.?|№)$/), SWB: either(NUMBER.transport, /^(no\.?|№)$/), HBL: either(NUMBER.transport, /^(no\.?|№)$/),
  // (a carrier's or a forwarder's freight invoice printing its number under "No." alone, "No. / Номер", as any paper
  // does: simulated runs, 29 November)
  FREIGHT: either(NUMBER.charges, /^(no\.?|номер|счет)$/),
  // (a contract's number as its title prints it, "КОНТРАКТ № 99/ИМ-2026", or under its label)
  CONTRACT: /^((внешнеторговый |внешнеэкономический )?(контракт|договор)( купли-продажи| поставки)? no|номер (контракта|договора)|(sales |purchase |supply )?contract (no|nr|number)\.?)$/,
  // (the bank's request, or what it sends in its place where it finances the goods, as catalog.ts names it: the drawdown
  // request under its import loan; beside the labels any document prints its number under, GENERIC_NO)
  BANKADV: /^((trust receipt|drawdown request|contract|advice|request|collection|bill) (no|nr|number|#)\.?|заявление( на выдачу транша)? (№|no)\.?)$/,
  // (the bank's demand for payment or acceptance under a collection, or its payment request under a credit: its own
  // reference under "Collection", "Инкассо", never the invoice's it lists below; live run of 14 December)
  PAYREQ: /^((collection|demand|request|advice|bill|our) ?(no|nr|number|#|ref\.?|reference)?\.?|инкассо( no)?|номер инкассо|требование( об (оплате|акцепте))? no|номер требования|наш номер)$/,
  EXPORTDECL: /^((export |customs |shipping )?(declaration|certificate|bill|entry|permit) (no|nr|num|number|#)\.?|declaration ref(erence)?\.?|shipping bill|رقم البيان|رقم بيان التصدير|رقم الشهادة)$/,
  // (a rail waybill's number, an SMGS's box 29 "Отправка №" and a CIM's "Consignment note No.")
  CIM: /^(отправка no|номер отправки|накладная( смгс| цим\/смгс)? no|номер накладной|(cim|smgs|cim\/smgs|rail) (consignment note|waybill)( no| number)?|consignment note (no|number)\.?|waybill (no|number)\.?)$/,
};
/** a table's total row, as it starts: "Total", "الإجمالي", "المجموع" */
// (and an e-Fatura's: "Mal Hizmet Toplam Tutarı", "Ödenecek Tutar"; audit 3 TF-03)
const TOTAL_ROW = /^(total\b|general total\b|итого|всего|الإجمالي|المجموع|合计|总计|genel toplam\b|toplam\b|mal hizmet toplam tutarı|ödenecek tutar|vergiler dahil toplam tutar)/iu;
const ORIGIN_LABEL = /^(country of origin|origin|made in|origin of goods|pays d'origine|ursprungsland|país de origen|menşe ülkesi|страна происхождения|страна изготовления|страна производства|происхождение|بلد المنشأ)$/;
/** the headings of a document's parties and blocks, which are labels too (a value is never one) */
const BLOCK = /^(shipper|exporter|seller|seller \/ exporter|shipper \/ exporter|consignee|buyer|sold to|bill to|ship to|notify|notify party|also notify|applicant|beneficiary|advising bank|issuing bank|carrier|agent|marks|shipping marks|marks and numbers|transport|invoice|freight|payment|payment terms|containers|models|result|terms of payment|purchase order no\.?|po no\.?|order no\.?|customer no\.?|tax id|vat no\.?|tax id\/vat no\.?|reason for export|booking no\.?|export references|contact name|telephone no\.?|e-mail|email|iban|swift|bank)$/;
const ALL = [...Object.values(LABEL), ...Object.values(NUMBER), ...Object.values(TYPE_NO), ORIGIN_LABEL, BLOCK];
/** a label Sila knows (not just any words before a colon) */
const known = (s: string) => ALL.some((re) => fits(re!, s)) || !!column(s);
/** a code some line of the home tariff starts with (any code while the tariff isn't loaded): one none starts with,
 * "100000" read off a scan for 9405420039, is read as printed, for the sender to check (simulated runs, 29 November) */
const onTariff = (hs: string) => !tariffReady() || linesUnder(hs, 1).length > 0;
/** a form's numbered box heading in two languages, "18 Масса (в кг) / 重量（公斤）", "3 Заявления отправителя / 发货人声明":
 * a label, never the value of the box beside it (an СМГС note's package count read as 18, simulated runs, 29 November);
 * a count and its unit, "10 PACKAGES", has no second language */
// (or its translation lost after the slash, on the line under it or off a photo: "6 Погранычныестанции nepeionce /")
const boxHeading = (s: string) => { const m = /^\s*\d{1,2}(?:\.\d{1,2})*\.?\s+(\p{L}.*)$/u.exec(s); return !!m && /\p{L}{2}\S*\s*\/(?:\s*\S|\s*$)/u.test(m[1]) && !/\d/.test(m[1]); };
const labelish = (s: string) => ALL.some((re) => fits(re!, s)) || /:\s*$/.test(s) || boxHeading(s);
/** a row of headings: two or more of its cells are labels */
const heading = (r: Row) => r.cells.filter((c) => labelish(c.s) || column(c.s)).length >= 2;

/** The cell under a heading, in the rows that follow it on the page, and (with `more`) the lines it runs on to. */
/** The cell under a heading, in the rows that follow it on the page, and (with `more`) the lines it runs on to. */
/** a name a box broke onto the next line: a quote left open, "г." or a joining word or mark left hanging */
const unfinished = (s: string, next: string) => (s.match(/«/g) ?? []).length > (s.match(/»/g) ?? []).length || /(\sг\.|[-,]|\s(и|для|по|of|and|for|de))$/i.test(s.trim()) || /^[а-яё]{3,}(?=[\s,.»]|$)/u.test(next.trim());
function under(rows: Row[], at: number, h: Cell, more: boolean | "name"): { s: string; c: number; x0: number; ran: boolean; first: string; list?: boolean } | undefined {
  let captioned = false;
  for (let r = at + 1; r < Math.min(rows.length, at + 4) && rows[r].page === rows[at].page; r++) {
    if (heading(rows[r])) return undefined;
    const c = rows[r].cells.filter((x) => overlap(x, h) > 0 || Math.abs(x.x0 - h.x0) < 12).sort((x, y) => overlap(y, h) - overlap(x, h))[0];
    if (!c) continue;
    // (the label's own last words, broken onto the line under it, "Institution issuing the" over "certificate:": the
    // value is under them)
    if (labelish(c.s) && !/[:：]\s*$/.test(h.s) && /[:：]\s*$/.test(c.s) && c.s.trim().split(/\s+/).length <= 4 && known(`${h.s} ${c.s}`)) continue;
    // (and the label's explanation in brackets on the line under it, "(наименование, адрес, страна)", however an OCR
    // garbled it: the value is under that: simulated runs, 29 November)
    if (/^\s*\([^\d]*$/.test(c.s)) continue;
    // (a label wrapped after its slash, "4. Место и дата погрузки /" over "Übernahme / Taking over": the line under it is
    // the label in its other languages, as a CMR's boxes print them; the value is under that: manual run 07)
    // (only a line that is itself labels joined by slashes: a name under "Получатель /" is the value)
    if (r === at + 1 && /\/\s*$/.test(h.s) && !/\d/.test(c.s) && /\S\s+\/\s+\S|\/\s*$/.test(c.s)) continue;
    // (or the label in the form's other language on a line of its own, as the Russian-German CMR blank prints each box,
    // "2 Получатель (наименование, адрес, страна)" over "Empfänger (Name, Anschrift, Land)": the value is under it; the
    // real shipments' run, 1 January 2027)
    if (r <= at + 2 && !/\d/.test(c.s) && CAPTION.test(c.s)) { captioned = true; continue; }
    // (a value under it starts in its box: a line of the box beside it running on under this one, its own empty, is none
    // of this box's: the consignee's line under an empty carrier's box)
    if (captioned && c.x0 < h.x0 - 4 * rows[at].h) return undefined;
    // (the blank's own sub-box words before the value, "Место / Ort İZMİR", "Дата / Datum": the value is after them,
    // or under them when they stand alone)
    const sub = /^(?:место|страна|дата)\s*\/\s*(?:ort|land|datum)?\s*/iu.exec(c.s);
    // (its value in the cell beside them on their line, "Место / Ort" then "İZMİR")
    const beside = sub && !c.s.slice(sub[0].length).trim() ? rows[r].cells.find((x) => x.x0 > c.x1 && x.x0 - c.x1 < 4 * rows[r].h) : undefined;
    if (beside && !labelish(beside.s)) return { s: beside.s.trim(), c: beside.c, x0: beside.x0, ran: false, first: beside.s };
    if (sub && !c.s.slice(sub[0].length).trim()) continue;
    if (sub) return { s: c.s.slice(sub[0].length).trim(), c: c.c, x0: c.x0, ran: false, first: c.s };
    if (labelish(c.s)) return undefined;
    let s = c.s, sure = c.c;
    if (more) for (let n = r + 1; n < Math.min(rows.length, r + 6) && rows[n].page === rows[r].page && !heading(rows[n]); n++) {
      // (two lines more, or as long as the value hangs on a word that joins it to the next: a voyage in legs, "Duisburg by
      // road to" / "Hamburg, by sea to" / "Dammam, by road to" / "Pogranichny road crossing, Russia"; manual run M11 F107)
      if (n >= r + 3 && !/(\b(to|and|of|via|per)|,)$/i.test(s.trim())) break;
      // (it runs on right below: a line after a gap is the next block's)
      if (Math.abs(rows[n].y - rows[n - 1].y) > 1.8 * rows[n - 1].h) break;
      // a line that runs on: its cells all sit under the value row's cells, and one under this heading
      const next = rows[n].cells.find((x) => overlap(x, c) > 0 || Math.abs(x.x0 - c.x0) < 4);
      // (another field's label under it ends it: "Place of delivery" under the place of taking over)
      if (!next || labelish(next.s) || rows[n].cells.length > rows[r].cells.length || !rows[n].cells.every((x) => rows[r].cells.some((y) => overlap(x, y) > 0))) break;
      // (nor does the next box's label with its value: "26 Марка / Make: Volvo FH" under a CMR's plates)
      const lv = /^(.{2,45}?)\s*[:：]\s*\S/.exec(next.s);
      const box = /^\s*\d{1,2}(?:\.\d{1,2})*\.?\s*(?=\p{L}{3})/u;
      if (lv && (known(lv[1]) || (box.test(lv[1]) && !/\d/.test(lv[1].replace(box, ""))))) break;
      // (nor the next box's number and heading alone, "18. Taşıyıcı notları" under a CMR's plates: the real shipments' run)
      if (/^\s*\d{1,2}\.\s*\p{Lu}/u.test(next.s) && !/\d/.test(next.s.replace(/^\s*\d{1,2}\.\s*/, ""))) break;
      // (a name runs on only while it is unfinished: "Провинциальное управление … г." over "Бурса")
      if (more === "name" && !unfinished(s, next.s)) break;
      // (a reference broken at its hyphen or slash joins up; a spaced slash keeps its space: "KOLOS / RUSSIA /" over "CHICKEN")
      s = /\S[-/]$/.test(s) ? s + next.s : `${s} ${next.s}`;
      sure = Math.min(sure, next.c);
    }
    // a reference with two more under it in its column is one of a list (a table's "Number" column, the documents a
    // trust receipt releases, each with its own), not its label's one value: read as found by its place, for the sender
    // to confirm (manual run E7: a trust receipt's number read, as sure, as the invoice's under "Number")
    const list = s === c.s && reference(s) && [1, 2].every((k) => {
      const n = rows[r + k];
      return !!n && n.page === rows[r].page && n.cells.some((x) => Math.abs(x.x0 - c.x0) < 4 && reference(x.s) && !labelish(x.s));
    });
    return { s, c: sure, x0: c.x0, ran: s !== c.s, first: c.s, ...(list ? { list } : {}) };
  }
  return undefined;
}

/**
 * The value printed with a label: "Label: value" in one cell, the cell beside it, or the cell under it in a row of
 * headings; the first that passes `ok` (a document's number has a figure in it, say). No surer than the text it was
 * read from: a value an OCR read from a scan carries the OCR's own score.
 */
/** the words of a street address after its house number ("No. 7 Lecong Furniture Avenue, Shunde District") */
const ADDRESS = /\b(avenue|ave|street|str|st|road|rd|lane|ln|boulevard|blvd|way|drive|building|bldg|block|floor|district|industrial|estate|zone|park|plaza|tower|village|town)\b\.?/i;
function* everyLabeled(rows: Row[], re: RegExp, more = false, okAs: (s: string) => boolean = () => true, wrap = false): Generator<Found> {
  // (a label's own translation a scan set apart from it, "/ Place and date of taking over the goods", is no value of it)
  // (no value starts with a slash and words: that is the half of a label or a value a scan split off)
  const ok = (x: string) => okAs(x) && !/^[/|]\s*\p{L}[^\d]*$/u.test(x.trim());
  for (const [r, row] of rows.entries()) for (const [i, cell] of row.cells.entries()) {
    const m = /^(.{2,45}?)\s*[:：]\s*(.+)$/.exec(cell.s);
    if (m && fits(re, m[1])) { if (ok(m[2].trim())) yield { s: m[2].trim(), conf: Math.min(0.95, cell.c), way: "box", label: m[1], rest: row.cells.slice(i + 1).map((c) => c.s) }; continue; }
    if (!fits(re, cell.s)) {
      // (a sentence is no label and value: "Our bank details are given only on this proforma and never change by
      // e-mail. Please call us…" names no bank; manual run 9, M131)
      if (/\p{Ll}{3,}[.!?]\s+\p{Lu}\p{Ll}/u.test(cell.s)) continue;
      // "Vessel voy no. 52W": a label and its value in one run without a colon (as an OCR often reads it)
      const words = cell.s.split(/\s+/);
      for (let n = Math.min(5, words.length - 1); n >= 1; n--) {
        const lab = words.slice(0, n).join(" "), val = words.slice(n).join(" ");
        // (a label's half before its slash, "Buyer /" in "Buyer / consignee", has the other half after it, not its value)
        // (and the other half, "/ consignee", a label of its own, joins it: its value is under them both)
        if (/[/&|]$/.test(lab) || !fits(re, lab) || (known(val) && !/^[/&]/.test(val))) continue;
        // "Date of inspection": a longer label its first word starts, not that word's label and value; the value under it
        // is the longer label's (an inspection report's issue date read as the day it inspected)
        if (!/\d/.test(val) && /^(of|for|and|in|on|at|from|to|by)\s/i.test(val)) break;
        // "No. 7 Lecong Furniture Avenue": a house number and its street, an address line, not a label and its value (R22c)
        if (/^\d+[a-z]?,?\s+\S/i.test(val) && ADDRESS.test(val)) break;
        const below = under(rows, r, cell, more || (wrap ? "name" : false));
        // "Buyer / consignee": two labels joined, not a label and its value; the value is under them
        if (/^[/&]/.test(val)) { if (below && ok(below.s)) yield { s: below.s, conf: Math.min(0.85, below.c), way: below.ran ? "runOn" : "box", label: cell.s }; break; }
        // a reference broken at its hyphen runs on under it ("Documentary credit STB-" over "ILC-26-007402")
        if (/-$/.test(val) && below && ok(val + below.s)) { yield { s: val + below.s, conf: Math.min(0.85, cell.c, below.c), way: "runOn", label: lab, inRun: true }; break; }
        // (a name the paragraph breaks onto its next line runs on there while it is unfinished: "…«Северо-Западный центр"
        // over "испытаний и сертификации». Место нахождения…")
        let whole = val;
        const nx = rows[r + 1], edge = row.cells[i + 1]?.x0 ?? Infinity;
        if (wrap && nx && nx.page === row.page && Math.abs(row.y - nx.y) < 1.8 * row.h && nx.cells[0] && Math.abs(nx.cells[0].x0 - cell.x0) < 3 * row.h && unfinished(val, nx.cells[0].s))
          whole = `${val} ${nx.cells.filter((c) => c.x0 < edge).map((c) => c.s).join(" ")}`;
        if (ok(val)) yield { s: whole, conf: Math.min(0.85, cell.c), way: "runOn", label: lab, inRun: true, read: cell.c };
        // (a bare preposition whose words aren't its value, "to the order of the buyer", labels nothing under it either:
        // manual run M11 F107 took the next box, "Claims payable at", for the voyage's end)
        // (nor one whose words are a label and value of their own, "Issued by agent: Emilia Air Cargo Srl": the line under
        // it, "IATA 38-4 3116/0042", is no value of its label: manual run M7 F73)
        else if (/^(to|from|at|by)$/i.test(lab) || /^[^:：]{2,30}[:：]\s*\S/.test(val)) break;
        // the value under it, too ("Vessel voy no. 52W" over the vessel's name)
        if (below && ok(below.s)) yield { s: below.s, conf: Math.min(0.85, below.c), way: "runOn", label: lab, inRun: true };
        break;
      }
      continue;
    }
    // in a row of headings, the value is under its heading; in a row of label and value, beside it
    // (nor is the label's own translation a scan set apart from it, "/ Place and date of taking over the goods")
    const next = row.cells[i + 1], beside = next && !labelish(next.s) && !column(next.s) && !/^.{2,45}?\s*[:：]\s*\S/.test(next.s) && !(/^[/|]/.test(next.s.trim()) && known(next.s.trim().replace(/^[/|]\s*/, ""))) ? { s: next.s, c: next.c } : undefined;
    const below = under(rows, r, cell, more || (wrap ? "name" : false));
    // the cell beside it in another block of the page ("Invoice number:" on the left, an address line on the right)
    // is the other block's: the value is the one under the label
    const far = !!next && next.x0 - cell.x1 > 8 * row.h && /[:：]\s*$/.test(cell.s);
    // a form of boxes (a bill of lading's): the label at the top of its box, the value starting under it
    const boxed = !!below && !/[:：]\s*$/.test(cell.s) && Math.abs(below.x0 - cell.x0) < 12 && !!next && next.x0 - cell.x1 > 3 * row.h;
    // (or beside it in a larger type, its baseline a line lower or higher: "B/L No." beside "BOLN94121143", a
    // certificate's "№" beside "UZ 443855566")
    const side = beside ? undefined : (() => {
      const near = [rows[r - 1], rows[r + 1]].filter((x) => x && x.page === row.page && Math.abs(x.y - row.y) <= 1.2 * Math.max(x.h, row.h))
        .flatMap((x) => x.cells.filter((c) => c.x0 >= cell.x1 - 2 && c.x0 - cell.x1 <= 3 * row.h && !labelish(c.s) && !column(c.s)))
        .sort((a, b) => a.x0 - b.x0)[0];
      return near && { s: near.s, c: near.c };
    })();
    const v = (heading(row) || far || boxed ? [below, beside ?? side] : [beside ?? side, below]).find((x) => x && ok(x.s));
    // (`wrap`: a name beside its label that the column broke onto the lines under it, "Ministry of Agriculture and
    // Forestry, General" over "Directorate of Food and Control": nothing stands under the label there, where a table of
    // labels and values has the next row's label, and the line under is the value's alone, in its column)
    if (v && wrap && v === beside && next) {
      let s = v.s, c = v.c;
      for (let n = r + 1; n < Math.min(rows.length, r + 3); n++) {
        const nr = rows[n];
        if (nr.page !== row.page || Math.abs(nr.y - rows[n - 1].y) > 1.8 * Math.max(nr.h, rows[n - 1].h) || nr.cells.some((x) => overlap(x, cell) > 0)) break;
        const cont = nr.cells.length === 1 && Math.abs(nr.cells[0].x0 - next.x0) < 8 ? nr.cells[0] : undefined;
        if (!cont || labelish(cont.s) || known(cont.s)) break;
        s = /\S[-/]$/.test(s) ? s + cont.s : `${s} ${cont.s}`; c = Math.min(c, cont.c);
      }
      if (s !== v.s && ok(s)) { yield { s, conf: Math.min(0.92, c), way: "runOn", label: cell.s, first: v.s }; continue; }
    }
    if (v) yield { s: v.s, conf: Math.min(heading(row) || v !== beside ? 0.95 : 0.92, v.c), way: v !== beside && below?.ran ? "runOn" : v !== beside && below?.list ? "place" : "box", ...(v !== beside && below?.ran ? { first: below.first } : {}), label: cell.s, rest: v === beside ? row.cells.slice(i + 2).map((c) => c.s) : [] };
  }
}
const labeled = (rows: Row[], re: RegExp, more = false, ok?: (s: string) => boolean, wrap = false): Found | undefined => everyLabeled(rows, re, more, ok, wrap).next().value ?? undefined;
/** The way a value taken from what was found came: one cut back to its box's first line was printed there whole. */
const wayOf = (f: Found, v: string): Way => (f.first !== undefined && v.trim() === f.first.trim() ? "box" : f.way);
/** how sure the words a phrase found in the text were read (an OCR's; a PDF's own text is sure): its line's least sure */
const sureOf = (rows: Row[], phrase: string) => {
  const row = rows.find((x) => x.text.replace(/\s+/g, " ").includes(phrase.replace(/\s+/g, " ").trim()));
  return row ? Math.min(...row.cells.map((c) => c.c)) : 1;
};
/** A company's name the line broke before its legal form ("Al-Kharj Dairy Industries" over "Co."): the form runs on. */
/** a name's last line, run on from the line above: its legal form, with at most two capitalised words before it
 * ("Cosmétiques SAS" under "Maison Lumière") */
const formLine = (x: string) => { const w = x.trim().split(/\s+/); return w.length <= 3 && endsInForm(x) && w.slice(0, -1).every((y) => /^\p{Lu}/u.test(y)); };
function formRunOn(rows: Row[], s: string): string {
  if (endsInForm(s)) return s;
  for (const [r, row] of rows.entries()) {
    const c = row.cells.find((x) => x.s.trim() === s.trim());
    if (!c) continue;
    const n = rows[r + 1]?.page === row.page ? rows[r + 1].cells.find((x) => Math.abs(x.x0 - c.x0) < 4) : undefined;
    return n && formLine(n.s) ? `${s.trim()} ${n.s.trim()}` : s;
  }
  return s;
}
/**
 * A name its box wrapped mid-bracket, "Baltika Foods Trading LLC (ООО" over "«Балтика Фудс Трейдинг»)": runs on to the
 * words under it in the same column, at most two lines on the same page, until its brackets and quotes close; kept as
 * read where they never do (manual broker run, 15 December: the CMR's consignee cut at "(ООО" matched no company).
 */
function bracketRunOn(rows: Row[], s: string): string {
  const open = (x: string) => (x.match(/[(«]/g)?.length ?? 0) > (x.match(/[)»]/g)?.length ?? 0);
  if (!open(s)) return s;
  for (const [r, row] of rows.entries()) {
    const c = row.cells.find((x) => x.s.trim() === s.trim());
    if (!c) continue;
    let out = s.trim();
    for (let k = r + 1; k < rows.length && k <= r + 2 && open(out); k++) {
      if (rows[k].page !== row.page) break;
      const n = rows[k].cells.find((x) => Math.abs(x.x0 - c.x0) < 12);
      if (!n) break;
      out = `${out} ${n.s.trim()}`;
    }
    return open(out) ? s : out;
  }
  return s;
}
/** a document's own number or reference: a short run with a figure in it (not a sentence that mentions one) */
/** the words that name a government office or a chamber, the issuer of a licence or a certificate */
/** a document's title, not a name: "Marine Cargo Insurance Certificate", "Certificate of Insurance", "Open Cover Policy" */
const titleCell = (s: string) => /^([\p{L}-]+\s+){0,5}(certificate|policy|cover note)$/iu.test(s.trim()) || /^(certificate|policy) of\b/i.test(s.trim())
  // (or the part of a bill's title its line breaks off, "(for) port-to-port or combined transport", "multimodal transport
  // bill of lading": simulated runs, 29 November, took it for the carrier off a photo)
  || /^(?:for\s+)?(?:port[-\s]to[-\s]port|combined|multimodal|intermodal)\b.*\btransport\b/i.test(s.trim())
  // (or a document's title as the library and its issuers name it: "ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ")
  || TITLES.some(([n]) => titleText(s) === n);
/** A line of an address: a street, a building or a box (ADDRESS), or a number among its words. */
const addressLine = (s: string) => ADDRESS.test(s) || /\bp\.?\s?o\.?\s*box\b/i.test(s) || /\p{L}.*\b\d+\b/u.test(s);
/** A carrier's or forwarder's name, as its letterhead prints it. */
const CARRIER = /\b(lines?|shipping|maritime|marine|container|navigation|logistics|freight|forwarding|express|airways|airlines?|air cargo|cargo|transport|carriers?)\b/i;
// (Russia's federal bodies are services, agencies and inspectorates, "Federal Service for Veterinary and Phytosanitary
// Surveillance", and their letterheads print the Russian name too: "Федеральная служба по ветеринарному…", "Министерство…")
const AUTHORITY = /\b(ministry|authority|administration|chamber|council|directorate|department|customs|municipality|agency|bureau|commission|central bank|court|registry|registrar|ihk|handelskammer|kammer|chambre|c[aá]mara|camera|odas[ıi]|cci|federal\s+(service|agency)|inspectorate)\b|(министерств|федеральн\S*\s+(служб|агентств)|палат[аы]|таможн|инспекци)/i;
/** a certifying body by its name ("Gulf Halal Certification Centre", "Halal Development Corporation", "Bureau of
 * Inspection Services"): a letterhead's issuer as a ministry or a chamber is; the producer named lower down never is
 * (manual run 6, M90: a halal certificate read as issued by its producer) */
const CERTIFIER = /\b(certification|accreditation|inspection|testing)\s+(centre|center|body|bureau|services?|council|company|authority|institute|agency|board|department|division|corporation)\b|\bhalal\s+(\w+\s+)?(centre|center|council|authority|institute|agency|board|department|division|services?|committee|foundation|association|corporation)\b/i;
/** a statement, not a name: "This certifies that…", "We hereby declare…", "The goods were inspected…" */
const SENTENCE = /^(this|these|we|it is|the undersigned|hereby)\b|\b(is|are|was|were|has been|have been|certif(y|ies)|declare[sd]?)\b.*\.$/i;
/** a certificate's certification box, by its heading ("13. Certification", "Certification by the issuing authority") */
const CERTIFIED = /^(certification|certification by the issuing authority|certificate of the issuing authority|certified by|visa of the issuing authority|attestation|удостоверение|удостоверение уполномоченного органа|заверение)( \(.*\))?$/;
/**
 * A certificate of origin's certification box, lower down than the exporter at its head: the chamber or office it
 * names, and the date it was certified on, from the lines under its heading on its side of the page (up to the next
 * numbered box).
 */
function certification(rows: Row[]): { by?: Cell; date?: Parsed } | undefined {
  const at = rows.findIndex((x) => x.cells.some((c) => fits(CERTIFIED, c.s)));
  if (at < 0) return undefined;
  const h = rows[at].cells.find((c) => fits(CERTIFIED, c.s))!, box: Cell[] = [];
  for (const row of rows.slice(at + 1, at + 14)) {
    if (row.page !== rows[at].page) break;
    const c = row.cells.find((x) => Math.abs(x.x0 - h.x0) < 6);
    if (!c) continue;
    if (/^\d{1,2}[.)]\s+\p{L}/u.test(c.s)) break;
    box.push(c);
  }
  // (its name, not the sentence that certifies: "It is certified that the declaration of the exporter is correct")
  const at2 = box.findIndex((c) => AUTHORITY.test(c.s) && !/^(it is|we|the undersigned|certified|hereby|stamp|signature|настоящим)\b/i.test(c.s.trim()) && !/[:：]/.test(c.s));
  let by = at2 < 0 ? undefined : box[at2];
  // (its name broken onto the next line, "Торгово-промышленная палата" over "Республики Узбекистан", "China Council for the
  // Promotion of" over "International Trade": a line of a few words, no figures, before the place and date)
  const more = by && box[at2 + 1];
  if (by && more && !/\d/.test(more.s) && more.s.trim().split(/\s+/).length <= 4 && !/[.:]$/.test(by.s.trim()) && /^\p{Lu}/u.test(more.s.trim())) by = { ...by, s: `${by.s.trim()} ${more.s.trim()}`, c: Math.min(by.c, more.c) };
  const dated = box.map((c) => ({ c, d: dateIn(c.s) })).find((x) => x.d);
  return { by, date: dated ? { s: dated.d!.s, conf: Math.min(dated.d!.conf, dated.c.c) } : undefined };
}

const reference = (s: string) => /\d/.test(s) && s.length <= 40 && s.trim().split(/\s+/).length <= 4;

// ---------------------------------------------------------------- values with their own checks

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** month names in the languages trade documents are printed in (English by their first three letters), Russian's as a date prints them ("12 мая 2026 г.") */
const MONTH_NAMES: Record<string, number> = Object.fromEntries(([
  ["janvier", "januar", "enero", "ocak", "يناير", "كانون الثاني", "январь", "января"], ["février", "fevrier", "februar", "febrero", "şubat", "subat", "فبراير", "شباط", "февраль", "февраля"],
  ["mars", "märz", "maerz", "marzo", "mart", "مارس", "آذار", "март", "марта"], ["avril", "abril", "nisan", "أبريل", "ابريل", "نيسان", "апрель", "апреля"],
  ["mai", "mayo", "mayıs", "mayis", "مايو", "أيار", "май", "мая"], ["juin", "juni", "junio", "haziran", "يونيو", "حزيران", "июнь", "июня"],
  ["juillet", "juli", "julio", "temmuz", "يوليو", "تموز", "июль", "июля"], ["août", "aout", "agosto", "ağustos", "agustos", "أغسطس", "آب", "август", "августа"],
  ["septembre", "septiembre", "eylül", "eylul", "سبتمبر", "أيلول", "сентябрь", "сентября"], ["octobre", "oktober", "octubre", "ekim", "أكتوبر", "اكتوبر", "تشرين الأول", "октябрь", "октября"],
  ["novembre", "noviembre", "kasım", "kasim", "نوفمبر", "تشرين الثاني", "ноябрь", "ноября"], ["décembre", "decembre", "dezember", "diciembre", "aralık", "aralik", "ديسمبر", "كانون الأول", "декабрь", "декабря"],
] as string[][]).flatMap((names, i) => names.map((n) => [n, i + 1])));
/** a Russian month's short form as it is printed with a stop ("янв.", "сент.") */
const RU_MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const monthOf = (w: string) => { const t = w.toLowerCase().replace(/\.$/, ""); return MONTH_NAMES[t] ?? ((/^[а-яё]{3,4}$/.test(t) ? RU_MONTHS.indexOf(t.slice(0, 3)) : MONTHS.indexOf(t.slice(0, 3))) + 1 || undefined); };
const iso = (y: number, m: number, d: number) => (m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : undefined);
/** A date as printed, in the forms documents use: sure unless its day and month could be read either way. */
/** Cyrillic letters that print as Latin ones, and back */
const CY_LA: Record<string, string> = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X", У: "Y" };
const LA_CY: Record<string, string> = Object.fromEntries(Object.entries(CY_LA).map(([c, l]) => [l, c]));
/** The registration number of an EAEU certificate or declaration of conformity, in the unified register's form:
 * "ЕАЭС RU С-CN.АБ10.В.01100/26", "ЕАЭС N RU Д-CN.РА01.В.12877/26" (the union's mark, "N" on a declaration, the
 * registering country, С for a certificate or Д for a declaration, the country of origin, the body's code, the series,
 * the number and the year). The letters both scripts print alike can't be told apart on a scan; the form says which
 * script each place takes, so the number reads as the register holds it: the mark, the scheme letter, the body's
 * letters and the series in Cyrillic, the countries and "N" in Latin. Undefined for anything else. */
export function eaeuNumber(s: string): { s: string; guessed: boolean } | undefined {
  const fold = [...s.trim().toUpperCase()].map((ch) => CY_LA[ch] ?? ch).join("");
  const D = "[\\dOIL]";
  const m = new RegExp(`^(?:(EA[Э3З]C)\\s*)?(?:(N|№|H|M|И)\\s*)?(RU|BY|KZ|KG|AM)\\s*([CД])\\s*[-–]\\s*([A-Z]{2})\\s*\\.\\s*([A-ZА-ЯЁ]{2})\\s*(${D}{2})\\s*\\.\\s*([AB])\\s*\\.\\s*(${D}{5})\\s*\\/\\s*(${D}{2})$`, "u").exec(fold);
  if (!m) return undefined;
  const [, mark, n, home, scheme, origin, body, bodyNo, series, no, year] = m;
  const cy = (x: string) => [...x].map((ch) => LA_CY[ch] ?? ch).join("");
  if (/[A-Z]/.test(cy(body))) return undefined;
  const figures = (x: string) => x.replace(/O/g, "0").replace(/[IL]/g, "1");
  // (a figure read as a letter, the mark read with a figure, or a body's "B", which is В or Б: the sender checks it)
  const guessed = /[OIL]/.test(bodyNo + no + year) || /[3З]/.test(mark ?? "") || /B/.test(body) || /[MИ]/.test(n ?? "");
  return { s: `ЕАЭС${n ? " N" : ""} ${home} ${cy(scheme)}-${origin}.${cy(body)}${figures(bodyNo)}.${cy(series)}.${figures(no)}/${figures(year)}`, guessed };
}

/** The first EAEU certificate or declaration number a page prints whole in the register's form (eaeuNumber), on one
 * line or carried over to the next ("ЕАЭС RU С-" / "CN.АБ12.В.06114/26"). */
export function eaeuNumberIn(lines: Pick<TextLine, "text">[]): { s: string; guessed: boolean } | undefined {
  const MARK = /(?:ЕАЭС|EAЭC|ЕАЭC|EAЭС|EA3C|ЕАЗС)\s*(?:N|№)?\s*(?:RU|BY|KZ|KG|AM)\s*[СCДD]\s*[-–]\s*[^\s]*/u;
  for (let i = 0; i < lines.length; i++) {
    for (const text of [lines[i].text, `${lines[i].text}${lines[i + 1]?.text ?? ""}`]) {
      const m = MARK.exec(text.replace(/\t/g, " "));
      const n = m && eaeuNumber(m[0]);
      if (n) return n;
    }
  }
  return undefined;
}

/** A Russian registration plate (ГОСТ Р 50577-2018): a car's or a tractor's "А123ВС 78", a semi-trailer's "АВ1234 78",
 * its region after. Its letters are only the twelve Cyrillic ones Latin prints alike, so a scan's reading of them, in
 * either script, is these. Undefined for any other plate (a Kazakh "123 ABC 02", a Turkish "34 ABC 117"). */
export function ruPlate(s: string): string | undefined {
  const fold = [...s.trim().toUpperCase()].map((ch) => CY_LA[ch] ?? ch).join("");
  const L = "[ABEKMHOPCTYX]";
  const cy = (x: string) => [...x].map((ch) => LA_CY[ch] ?? ch).join("");
  const car = new RegExp(`^(${L})\\s?(\\d{3})\\s?(${L}{2})\\s?(?:RUS\\s?)?(\\d{2,3})(?:\\s?RUS)?$`).exec(fold);
  if (car) return `${cy(car[1])}${car[2]}${cy(car[3])} ${car[4]}`;
  const trailer = new RegExp(`^(${L}{2})\\s?(\\d{4})\\s?(?:RUS\\s?)?(\\d{2,3})(?:\\s?RUS)?$`).exec(fold);
  if (trailer) return `${cy(trailer[1])}${trailer[2]} ${trailer[3]}`;
  return undefined;
}

export function dateIn(text: string): Parsed | undefined {
  // (a Russian contract's day in quotes, "«22» августа 2026 г."; the year's "г." a scan reads as "r." against it)
  const s = text.replace(/(?<=\d)(?:st|nd|rd|th)\b/gi, "").replace(/\s+,/g, ",").replace(/[«"„]\s*(\d{1,2})\s*[»"“]/g, "$1").replace(/(?<=\b\d{4})[гr]\.?(?!\p{L})/gu, " г.");
  let m = /\b(\d{4})[-./](\d{1,2})[-./](\d{1,2})\b/.exec(s);
  if (m) { const v = iso(+m[1], +m[2], +m[3]); if (v) return { s: v, conf: 1 }; }
  // as Chinese and Japanese papers print it, "2026年12月5日"
  m = /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})/.exec(s);
  if (m) { const v = iso(+m[1], +m[2], +m[3]); if (v) return { s: v, conf: 1 }; }
  // "05-DEC-26": the century is a guess, so always for the sender to check
  m = /(?<![\d\p{L}])(\d{1,2})-([A-Za-z]{3})-(\d{2})(?!\d)/u.exec(s);
  if (m && monthOf(m[2])) { const v = iso(+m[3] + (+m[3] < 70 ? 2000 : 1900), monthOf(m[2])!, +m[1]); if (v) return { s: v, conf: 0.6 }; }
  // "08 Oct 2026", "7. Mai 2014", "02 Juillet 2015", "12 مارس 2026"
  m = /(?<![\d.])(\d{1,2})\.?[\s-]+([\p{L}]{3,10})\.?[\s,-]+(\d{4})(?!\d)/u.exec(s);
  if (m && monthOf(m[2])) { const v = iso(+m[3], monthOf(m[2])!, +m[1]); if (v) return { s: v, conf: 1 }; }
  // "October 8, 2026", "August 3 , 2014"
  // (and as Chinese and Japanese papers print it, "SEP.8,2026", "Oct. 1,2026")
  m = /(?<![\p{L}])([\p{L}]{3,10})(?:\.\s*|\s+)(\d{1,2})(?:,\s*|\s+)(\d{4})(?!\d)/u.exec(s);
  if (m && monthOf(m[1])) { const v = iso(+m[3], monthOf(m[1])!, +m[2]); if (v) return { s: v, conf: 1 }; }
  m = /\b(\d{1,2})([./-])(\d{1,2})\2(\d{4})\b/.exec(s);
  if (m) {
    const a = +m[1], b = +m[3], y = +m[4];
    // day first, as most of the world writes it; sure only when one of the two can't be a month, or the date is written
    // with dots, as Russia and Europe write it and no one writes a month first ("05.06.2026", 5 June)
    if (a > 12 || m[2] === ".") { const v = iso(y, b, a); if (v) return { s: v, conf: 1 }; }
    if (b > 12) { const v = iso(y, a, b); if (v) return { s: v, conf: 1 }; }
    const v = iso(y, b, a); if (v) return { s: v, conf: a === b ? 1 : 0.6 };
  }
  // a two-digit year ("19/07/00"): read day first, and always for the sender to check
  m = /\b(\d{1,2})([./-])(\d{1,2})\2(\d{2})\b/.exec(s);
  if (m) {
    const a = +m[1], b = +m[3], y = +m[4] + (+m[4] < 70 ? 2000 : 1900);
    const v = b > 12 ? iso(y, a, b) : iso(y, b, a);
    if (v) return { s: v, conf: 0.6 };
  }
  return undefined;
}
/**
 * How the document being read writes its decimals, where its own figures say: a comma ("5.795,10"; more figures like
 * "0,9" than like "3.5") or a point ("24,400.00"; more like "3.5"); as many of each, a Russian text's comma (model
 * names, "BGH-1.6", print points in Russian packing lists too); unsaid otherwise. Set for one reading (readLines, which
 * runs through without waiting, so no other reading sees it).
 */
let decimals: "," | "." | undefined;
export function decimalsIn(text: string): "," | "." | undefined {
  const grouped = /\d\.\d{3},\d/.test(text), groupedPoint = /\d,\d{3}\.\d/.test(text);
  if (grouped !== groupedPoint) return grouped ? "," : ".";
  const n = (re: RegExp) => text.match(re)?.length ?? 0;
  const comma = n(/(?<![\d.,])\d+,\d{1,2}(?![\d.,])/g), point = n(/(?<![\d.,])\d+\.\d{1,2}(?![\d.,])/g);
  if (comma !== point) return comma > point ? "," : ".";
  // (a Russian page's comma is its decimal one, though every figure on it has three places: "162,840")
  return n(/[А-Яа-яЁё]/g) > n(/[A-Za-z]/g) ? "," : undefined;
}
/** An amount as printed: "24,400.00", "15.960,50", "80 040". */
/** A weight in kilograms: a figure printed in tonnes ("5,000.000 t", "5,000 MT", "metric tonnes") is a thousand each. */
export function kgIn(s: string): number | undefined {
  // a figure in pounds, "22,046 LBS": a pound is 0.45359237 kg; where the same cell prints kilograms too ("22046 LBS / 10000 KGS"), those
  const kg = /(-?\d[\d,. \u00A0]*?)\s*(?:kgs?|кг)(?![\p{L}\d])/iu.exec(s)?.[1];
  const lb = /(-?\d[\d,. \u00A0]*?)\s*(?:lbs?|pounds?)(?![\p{L}\d])/iu.exec(s)?.[1];
  if (lb && !kg) { const p = amountIn(lb); return p === undefined ? undefined : Math.round(p * 453.59237) / 1000; }
  const n = amountIn(kg ?? s);
  return n !== undefined && /^[^\d]*\d[\d,. ]*?\s*(?:t|mt|tonnes?|tons?|metric (?:tonnes?|tons?))\.?(?![\p{L}\d])/iu.test(s) ? Math.round(n * 1e6) / 1e3 : n;
}
export function amountIn(s: string): number | undefined {
  // a scan's figures as an OCR may misread them: a letter O for a zero, an l or I for a one, inside a number ("3,2O0")
  s = s.replace(/(?<=\d[,.]?)[Oo]+(?=[\d,.\s]|$)/g, (m) => "0".repeat(m.length)).replace(/(?<=\d[,.]?)[lI|]+(?=[\d,.\s]|$)/g, (m) => "1".repeat(m.length));
  // (and two marks where one is printed, "410,.500,00": a speck read beside the point; the last is the figure's own)
  s = s.replace(/(?<=\d)[,.]+([,.])(?=\d)/g, "$1");
  const m = /-?\d{1,3}(?:[ ,.\u00A0\u202F]\d{3})+(?:[.,]\d{1,3})?|-?\d+(?:[.,]\d{1,3})?/.exec(s.replace(/(?<=\d) (?=\d{3}\b)/g, "\u00A0"));
  if (!m) return undefined;
  let x = m[0].replace(/[\u00A0\u202F ]/g, "");
  const dot = x.lastIndexOf("."), comma = x.lastIndexOf(",");
  if (dot >= 0 && comma >= 0) x = dot > comma ? x.replace(/,/g, "") : x.replace(/\./g, "").replace(",", ".");
  // a comma groups thousands only where every group before it is one ("2,010", "1,250,000"); after five figures it is the
  // decimal one, as a Russian CMR prints a weight ("10310,840 KG" is 10 310,84 kg: QA RD-04); one group alone ("162,840")
  // is read as the document writes its decimals elsewhere
  else if (comma >= 0) x = /^-?[1-9]\d{0,2}(?:,\d{3})+$/.test(x) && !(decimals === "," && /^-?\d{1,3},\d{3}$/.test(x)) ? x.replace(/,/g, "") : x.replace(",", ".");
  // (a point between thousands, as a document that writes its decimals with a comma does: Turkish "1.200 çift", RD-17)
  else if (/\.\d{3}$/.test(x) && ((x.match(/\./g) ?? []).length > 1 || (decimals === "," && /^-?\d{1,3}(?:\.\d{3})+$/.test(x)))) x = x.replace(/\./g, "");
  const n = Number(x);
  return Number.isFinite(n) ? n : undefined;
}
/** A count of packages, a whole number: "1.600" is a thousand six hundred, as much of Europe writes it. */
export function countIn(s: string): number | undefined {
  const n = amountIn(s);
  if (n === undefined || Number.isInteger(n)) return n;
  const t = /\d{1,3}(?:[.,]\d{3})+(?!\d)/.exec(s);
  return t ? Number(t[0].replace(/[.,]/g, "")) : n;
}
const CURRENCIES = new Set(Intl.supportedValuesOf("currency"));
/** a currency as documents name it in words, in Russian, English or Arabic ("доллары США", "российские рубли", "ريال
 * سعودي"); a dollar, a rouble or a riyal not said whose is no currency (the Belarusian rouble is a rouble too) */
const CURRENCY_NAMES: [RegExp, string][] = [
  [/российск\S* рубл\S*|рубл\S* (?:РФ|России)|russian roubles?|russian rubles?/u, "RUB"], [/белорусск\S* рубл\S*|belarusian roubles?|belarusian rubles?/u, "BYN"],
  [/доллар\S* США|американск\S* доллар\S*/u, "USD"], [/китайск\S* юан\S*|юан\S* жэньминьби/u, "CNY"], [/казахстанск\S* тенге|kazakhstani tenge/u, "KZT"],
  [/турецк\S* лир\S*/u, "TRY"], [/индийск\S* рупи\S*/u, "INR"], [/дирхам\S* ОАЭ/u, "AED"], [/евро/u, "EUR"],
  [/(?:ريال|ريالات) (?:سعودي|سعودية)|saudi riyals?/u, "SAR"], [/(?:دينار|دنانير) (?:كويتي|كويتية)|kuwaiti dinars?/u, "KWD"],
  [/(?:درهم|دراهم) (?:إماراتي|إماراتية)|uae dirhams?|emirati dirhams?/u, "AED"], [/(?:ريال|ريالات) (?:قطري|قطرية)|qatari riy?als?/u, "QAR"],
  [/(?:ريال|ريالات) (?:عماني|عمانية)|omani rials?/u, "OMR"], [/(?:دينار|دنانير) (?:بحريني|بحرينية)|bahraini dinars?/u, "BHD"],
  [/(?:دولار|دولارات) (?:أمريكي|أمريكية|امريكي)|us dollars?|u\.s\. dollars?/u, "USD"], [/يورو|\beuros?\b/u, "EUR"],
  [/جنيه (?:إسترليني|استرليني)|pounds? sterling/u, "GBP"], [/يوان(?: صيني)?|renminbi|chinese yuan/u, "CNY"], [/ين ياباني|japanese yen/u, "JPY"],
  // (as a Chinese supplier's papers name them: 币种 人民币; audit 3 TF-02)
  [/人民币(?:元)?|rmb/u, "CNY"], [/美元/u, "USD"], [/欧元/u, "EUR"], [/(?:俄罗斯)?卢布/u, "RUB"], [/日元/u, "JPY"],
  [/روبية هندية|indian rupees?/u, "INR"], [/ليرة تركية|turkish lira/u, "TRY"], [/جنيه مصري|egyptian pounds?/u, "EGP"], [/دينار أردني|jordanian dinars?/u, "JOD"],
];
const currencyNamed = (s: string) => CURRENCY_NAMES.find(([re]) => new RegExp(`^(?:${re.source})$`, "iu").test(s.trim().replace(/[()]/g, "")))?.[1];
// (the place named in any script: "DAP منفذ السالمي")
const INCOTERMS = /\b(EXW|FCA|FAS|FOB|CFR|CIF|CPT|CIP|DAP|DPU|DDP)\b[ ,]*(?:[-–—][ ,]*)?([A-Za-zÀ-ÿĀ-ž\u0621-\u064A][^\t\n]{1,60})?/;
/** the named place after an Incoterms rule, up to the next label printed after it ("CIF  Telephone no.: …" names none) */
// (the rules' edition after the place, "CIF Saint Petersburg (Incoterms 2020)", "FCA Нинбо, Инкотермс 2020", is no part
// of the place, its bracket closed on the line under or not)
const placeOf = (s?: string) => (s ?? "").split(/\s*[^\s:：]+(?:\s[^\s:：]+){0,2}\s*[:：]/)[0].split(/[.;]/)[0].replace(/[,\s]*\(?\s*(?:incoterms|инкотермс)\b.*$/iu, "").trim();
/** A place printed with its translation, "Стамбул, Турция / Istanbul, Türkiye": its Russian half, as the file holds it. */
const bilingualPlace = (s: string) => s.replace(/\s*\/(?:\s*\/)+\s*/g, " / ").replace(/^([^/]*\p{Script=Cyrillic}[^/]*?)\s*\/\s*[A-Za-z][^/\p{Script=Cyrillic}]*$/u, "$1").replace(/^([A-Za-z][^/\p{Script=Cyrillic}]*?)\s*\/\s*([^/]*\p{Script=Cyrillic}[^/]*)$/u, "$2").trim();
// (the check digits of containers, wagons and air waybills are the core engine's: one function each, the file's own checks read them too)
export { awbOk, containerOk, wagonOk };
const COUNTRY_BY_NAME = new Map<string, string>([...Object.entries(COUNTRY).flatMap(([code, n]) => [[n.en.toLowerCase(), code], ...(n.ru ? [[n.ru.toLowerCase(), code]] : [])] as [string, string][]),
  ["turkey", "TR"], ["türkiye", "TR"], ["turkiye", "TR"], ["usa", "US"], ["united states of america", "US"], ["uk", "GB"], ["great britain", "GB"], ["uae", "AE"], ["prc", "CN"],
  ["people's republic of china", "CN"], ["китайская народная республика", "CN"], ["кнр", "CN"], ["кыргызская республика", "KG"], ["кыргызстан", "KG"], ["киргизия", "KG"],
  ["республика беларусь", "BY"], ["беларусь", "BY"], ["республика казахстан", "KZ"], ["республика узбекистан", "UZ"], ["республика армения", "AM"],
  ["турецкая республика", "TR"], ["турция", "TR"], ["korea", "KR"], ["south korea", "KR"], ["republic of korea", "KR"], ["viet nam", "VN"], ["holland", "NL"]]);
/** A country, as a name or its code. */
export function countryIn(s: string): string | undefined {
  const t = s.trim().toLowerCase().replace(/[.,]$/, "");
  if (/^[a-z]{2}$/.test(t) && COUNTRY[t.toUpperCase()]) return t.toUpperCase();
  // (a name's bounds as any script's letters end, "Республика Узбекистан": \b sees only Latin letters)
  return COUNTRY_BY_NAME.get(t) ?? [...COUNTRY_BY_NAME.entries()].find(([n]) => n.length > 3 && new RegExp(`(?<![\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(s))?.[1];
}

// ---------------------------------------------------------------- the goods table

const COLUMNS: [keyof ReadLine, RegExp][] = [
  ["hs", /^(hs|hs code|h\.s\.? code|hs-code|hs code no\.?|hts|hts code|hs no\.?|tariff|tariff (code|no\.?)|customs tariff( no\.?)?|commodity code|harmonized code|gtip|code sh|zolltarifnummer|رمز النظام المنسق|البند الجمركي|رقم البند الجمركي|البند التعريفي|رمز البند)$/],
  ["unitPrice", /^(unit price|price|unit cost|rate|unit value|net price|price per unit|u\/price|unit rate|prix unitaire|prix|einzelpreis|preis|precio unitario|precio|birim fiyat|fiyat|سعر الوحدة|السعر)( \([^()]{1,20}\)| \w{3})?$/],
  ["value", /^(amount|total|value|line total|total price|total value|net worth|net value|net amount|extended price|ext\.? price|total amount|montant|montant total|betrag|gesamtpreis|gesamt|importe|tutar|toplam|القيمة|المبلغ|الإجمالي|المجموع|القيمة الإجمالية)( \([^()]{1,20}\)| \w{3})?$/],
  ["qty", /^(qty|quantity|qty\.|quantities|no\.? units|no\.? of units|number of units|quantité|qté|menge|anzahl|cantidad|miktar|adet|الكمية|العدد)$/],
  ["unit", /^(unit|uom|u\/m|units|unit of measure|unité|einheit|unidad|birim|الوحدة)$/],
  ["packages", /^(packages|pkgs|cartons|ctns|pieces|no\.? of pieces( rcp)?|no\.? of packages|number of packages|no\.? of pkgs|colis|packstücke|bultos|koli|الطرود|عدد الطرود)$/],
  ["netKg", /^(net|net ?kgs?|net weight|net weight loaded|weight loaded|net wt\.?|n\.? ?w\.?|poids net|nettogewicht|peso neto|net ağırlık|الوزن الصافي|الصافي)( \((kgs?|كغ|كجم)\)| (kgs?|كغ|كجم))?$/],
  ["grossKg", /^(gross|gross ?kgs?|gross weight|gross weight in kg|gross wt\.?|g\.? ?w\.?|poids brut|bruttogewicht|peso bruto|brüt ağırlık|الوزن القائم|القائم|الوزن الإجمالي)( \((kgs?|كغ|كجم)\)| (kgs?|كغ|كجم))?$/],
  ["origin", /^(origin|country of origin|coo|c\/o|origin country|made in|pays d'origine|origine|ursprung|ursprungsland|origen|país de origen|menşe|المنشأ|بلد المنشأ)$/],
  ["kind", /^(kind|kind of packages?|type of packages?|package type|packing|packaging|type of packing|pkg\.? type|nature of packages|emballage|verpackung|embalaje|ambalaj|نوع الطرود|نوع التعبئة|التعبئة)$/],
  ["batch", /^(batch|lot|batch no\.?|lot no\.?|lot number|batch number|التشغيلة|رقم التشغيلة|الدفعة|رقم الدفعة|اللوط)$/],
  ["model", /^(model|model no\.?|model number|type|type no\.?|article|article no\.?|article code|art\.? no\.?|الطراز|الموديل)$/],
  ["year", /^(year|model year|year of manufacture|year of make|manufacturing year|make year|yom|سنة الصنع|سنة الصنع\/الموديل)$/],
  ["produced", /^(produced|production|production date|date of production|prod\.? date|manufactured|manufacturing date|mfg\.? date|mfd\.?|date of manufacture|slaughtered|slaughter date|date of slaughter|packed on|packing date|تاريخ الإنتاج|تاريخ التصنيع|تاريخ الذبح)$/],
  ["expires", /^(expires|expiry|expiry date|exp\.? date|exp\.?|best before|best before date|bbd|use by|use-by date|date of expiry|shelf life until|تاريخ الانتهاء|تاريخ انتهاء الصلاحية|ينتهي في)$/],
  ["desc", /^(description|descr\.?|description of goods|(number and kind of packages[;,]? |packages and )description( of goods)?|goods|item|items|product|products|commodity|cargo|description of cargo|cargo description|goods description|item description|product description|nature and quantity of goods|nature of goods|nature of the goods|equipment|equipment type|type of equipment|device|devices|designation|désignation|bezeichnung|beschreibung|warenbezeichnung|descripción|açıklama|mal cinsi|الوصف|البيان|وصف البضاعة)$/],
];
/** The same headings as Russian documents print them (a contract's specification, an invoice, a packing list), with a
 * unit or currency after a figure's heading ("Цена, USD", "Вес нетто (кг)"). */
const KG = "( \\(кг\\)|,? кг)?";
const MONEY = "( \\([^()]{1,20}\\)|,? \\p{L}{3})?";
const RU_COLUMNS: Partial<Record<keyof ReadLine, string>> = {
  // (and "КОД" alone beside "КОД ИЗДЕЛИЯ", as a parts supplier heads the ТН ВЭД column: a code not on the tariff is read
  // unsure, so an article number under it is for the sender to check)
  // ("описание товаров", the goods in the plural as a Russian packing list heads them, and "кодтн вэд", a scan's "код тн
  // вэд" run together: neither named its column, and the table wasn't found; the real shipments' run)
  hs: "код|код тн вэд|код тн вэд еаэс|тн вэд|тн вэд еаэс|код товара по тн вэд|код тнвэд|тнвэд|кодтн вэд",
  unitPrice: `(цена|цена за единицу|цена за ед|цена за ед\\.|стоимость за единицу)${MONEY}`,
  value: `(сумма|стоимость|общая стоимость|сумма итого|итого|всего)${MONEY}`,
  // (a parts supplier's "КОЛ-ВО ШТ", "НАИМЕНОВАНИЕ ИЗДЕЛИЯ", "КОД ИЗДЕЛИЯ", its catalogue number: the real shipments' run)
  // (or any word over "/ шт", the heading's word a scan made Latin, "KONMYECTBO/" over "ШТ": a count in pieces, which
  // the line's own sum then checks)
  qty: "(кол-во|кол во|количество)(,? ?\\/? ?шт\\.?)?|_?(?!цена|стоим|сумм)[^\\s/]{4,14} ?\\/ ?шт\\.?",
  unit: "ед изм|ед\\. изм\\.?|ед\\.изм\\.?|единица измерения|ед\\.?",
  packages: "мест|кол-во мест|количество мест|число мест|грузовых мест|упаковок|кол-во упаковок",
  netKg: `(нетто|вес нетто|масса нетто)${KG}`,
  grossKg: `(брутто|вес брутто|масса брутто)${KG}`,
  origin: "страна происхождения|происхождение|страна",
  kind: "вид упаковки|тип упаковки|упаковка",
  batch: "партия|номер партии|лот|номер лота",
  model: "модель|артикул|тип|код изделия|артикул изделия|каталожный номер|номер детали",
  year: "год выпуска|год изготовления",
  produced: "дата производства|дата изготовления|дата выработки",
  expires: "срок годности|годен до|употребить до|дата окончания срока годности",
  desc: "наименование|наименование товара|наименование товаров|описание|описание товара|описание товаров|товар|наименование и описание товара|наименование и описание товаров|наименование изделия|наименование изделий|наименование продукции|описание товара \\/ код тн вэд",
};
/** And as Chinese documents print them (RD-17). */
const ZH_COLUMNS: Partial<Record<keyof ReadLine, string>> = {
  hs: "hs编码|海关编码|商品编码|税号", unitPrice: "单价", value: "金额|总价|总金额", qty: "数量", unit: "单位", packages: "件数|箱数",
  netKg: "净重", grossKg: "毛重", origin: "原产地|原产国", kind: "包装|包装种类", model: "型号|规格型号", desc: "品名|货物描述|商品名称|货物名称|品名及规格|名称",
};
/** And as a Turkish e-Fatura prints them (GİB's form: "Mal Hizmet", "Mal Hizmet Tutarı"; audit 3 TF-03). */
const TR_COLUMNS: Partial<Record<keyof ReadLine, string>> = {
  desc: "mal hizmet|mal\\/hizmet|mal hizmet açıklaması|malın cinsi|ürün|ürün adı|açıklama", value: "mal hizmet tutarı|mal\\/hizmet tutarı|tutarı",
};
for (const [k, ru] of [...Object.entries(RU_COLUMNS), ...Object.entries(ZH_COLUMNS), ...Object.entries(TR_COLUMNS)] as [keyof ReadLine, string][]) {
  const at = COLUMNS.findIndex(([c]) => c === k), re = new RegExp(`^(${ru})$`, "u");
  if (at >= 0) COLUMNS[at] = [k, new RegExp(`(?:${COLUMNS[at][1].source})|(?:${re.source})`, "u")];
}
/** the goods table column a heading names (a note in brackets after it, like "(include HS code if known)", aside) */
export function column(s: string): keyof ReadLine | undefined {
  const k = key(s), bare = k.replace(/\s*[([].*$/, "").trim();
  // (a heading printed beside its translation, "Цена, USD / Price, USD": either half names the column)
  const sides = [...halves(s), ...(latinPart(s) !== undefined ? [latinPart(s)!] : [])].map(key);
  const hit = COLUMNS.find(([, re]) => [k, bare, plain(k), plain(bare), ...sides].some((x) => x && re.test(x)))?.[0];
  if (hit) return hit;
  // a heading that names a kind of package ("Cases", "No. of bags", "Pallets") counts the packages, in that kind
  return KIND_LABEL.test(k) || (bare && KIND_LABEL.test(bare)) ? "packages" : undefined;
}

type Col = { k: keyof ReadLine; cell: Cell };
/** a cell that is a figure alone, with its unit if it prints one ("900", "11,700 kg", "45 CTNS", "10.33 M3") */
const FIGURE = /^\d[\d.,\s]*(\s*[a-z³]{1,8}\.?)?$/i;
/** The goods table: its headings (a heading split over two lines taken whole), its rows, and its total row. */
function table(rows: Row[]): { cols: Col[]; body: Row[]; total?: Row } | undefined {
  let cols: Col[] = [], best = -1;
  for (let i = 0; i < rows.length && best < 0; i++) {
    if (!rows[i].cells.some((c) => column(c.s))) continue;
    // (a section's title over the table, "Товары / Goods", is no heading: the row under it names the columns)
    // (a line apart from it, never the upper part of a heading set over lines, "Gross" over "kg", which nearly touches it)
    if (rows[i].cells.length === 1 && rows[i + 1]?.page === rows[i].page && rows[i].y - rows[i + 1].y > 1.2 * Math.max(rows[i].h, rows[i + 1].h)
      && rows[i + 1].cells.filter((c) => column(c.s)).length >= 2) continue;
    // the headings: this line and those close under it that hold headings or carry no figures (a heading set over two
    // lines, like "Unit price" over "(USD)", "HS" over "code" or "Country" over "of origin"); a line with figures is a
    // goods row, even one whose unit names a heading ("60,000 pack")
    let j = i + 1;
    while (j < rows.length && rows[j].page === rows[i].page && rows[j - 1].y - rows[j].y < 2.2 * Math.max(rows[j].h, rows[j - 1].h)
      && !rows[j].cells.some((c) => FIGURE.test(c.s))
      && (rows[j].cells.some((c) => column(c.s)) || rows[j].cells.every((c) => !/\d/.test(c.s) && c.s.split(" ").length <= 3))) j++;
    const head = rows.slice(i, j), found: Col[] = [], used = new Set<Cell>();
    // (a heading of a column on a line under another's of the same name that stands over none of this one's, "DESCRIPTION" set
    // over the columns of "ARTICLE", "PRODUCT" and "QUANTITY", is that group's: the column is the lower one, A7-05)
    const rowOf = new Map<Cell, number>();
    const add = (k: keyof ReadLine, cell: Cell) => {
      const same = found.find((c) => c.k === k);
      if (same && rowOf.get(same.cell)! < rowOf.get(cell)! && overlap(same.cell, cell) <= 0 && !found.some((c) => c !== same && overlap(c.cell, cell) > 0)) found.splice(found.indexOf(same), 1, { k, cell });
      else if (!same && !found.some((c) => overlap(c.cell, cell) > 0)) found.push({ k, cell });
    };
    // each heading read top to bottom with the cells under it, as one; a cell that names a column alone, as itself
    head.forEach((r, at) => r.cells.forEach((top) => {
      rowOf.set(top, at);
      if (used.has(top)) return;
      const stack = [top];
      // (a heading set over lines may skip the line between: "Best" over "before" with the other headings on the line in the middle)
      // (a cell under two or more of the headings, "FOB GUANGZHOU" across the table, is none of theirs)
      const spans = (x: Cell) => r.cells.filter((t) => overlap(x, t) > 0).length > 1;
      for (const below of head.slice(at + 1)) { const c = below.cells.find((x) => !used.has(x) && overlap(x, stack[stack.length - 1]) > 0 && !spans(x)); if (c) stack.push(c); else if (below.cells.some((x) => overlap(x, stack[stack.length - 1]) > 0 && !spans(x))) break; }
      // (a heading hyphenated over two lines, "Кол-" over "во", is one word)
      // (the longest top part of the stack that names a column: a line under the headings that spans the table, "FOB
      // GUANGZHOU" under "UNIT" / "PRICE" / "(USD)", is none of theirs)
      for (let n = stack.length; n > 1; n--) {
        const part = stack.slice(0, n), whole = part.map((c) => c.s).join(" ").replace(/(?<=\p{L})- (?=\p{Ll})/gu, "-"), k = column(whole) ?? column(whole.replace(/(?<=\p{L})-(?=\p{Ll})/gu, ""));
        if (k) { part.forEach((c) => used.add(c)); add(k, { s: whole, x0: Math.min(...part.map((c) => c.x0)), x1: Math.max(...part.map((c) => c.x1)), c: Math.min(...part.map((c) => c.c)) }); return; }
      }
      const whole = stack.map((c) => c.s).join(" ");
      const alone = column(top.s);
      // "Gross" over "worth" is an amount, not a weight
      if (alone && !((alone === "grossKg" || alone === "netKg") && /worth|value|amount|price/i.test(whole))) { used.add(top); add(alone, top); }
    }));
    if (found.length >= 2 && found.some((c) => c.k === "desc" || c.k === "hs")) { cols = found; best = j - 1; }
  }
  if (best < 0) return undefined;
  const body: Row[] = [];
  let total: Row | undefined;
  const desc = cols.find((c) => c.k === "desc")?.cell;
  // the heading to the right of the description: a line running past it is prose under the table, not a description
  const edge = desc ? Math.min(...cols.map((c) => c.cell.x0).filter((x) => x > desc.x0 + 4), Infinity) : Infinity;
  const left = Math.min(...cols.map((c) => c.cell.x0));
  // a cell running on under the next heading is two: split where a word starts under that heading, as a scan's words
  // set close join ("12,000 kg QVM-FQ-2611-07" under Quantity and Batch: the batch column lost; manual run 6, M89)
  const starts = cols.map((c) => c.cell.x0), split = new Map<Row, Row>();
  const apart = (row: Row): Row => {
    // (a goods row's cells only: a line of prose under the table, one run from under the description, stays whole)
    if (!split.has(row)) split.set(row, { ...row, cells: row.cells.length < 2 ? row.cells : row.cells.flatMap((c) => {
      // (a description's cell is cut only where figures alone follow under the next heading: a code the line set close to
      // it, "Монеты (кроме золотых), не" then "7118100000" seven points on, simulated runs, 29 November)
      const fromDesc = !!desc && c.x0 <= desc.x0 + 6, ws = c.ws ?? [];
      const cuts = ws.slice(1).map((w, i) => (starts.some((h) => h > c.x0 + 4 && h < c.x1 && ws[i].x1 <= h + 2 && w.x0 >= h - 4)
        && (!fromDesc || ws.slice(i + 1).every((x) => /^[\d\s.,]+$/.test(x.s))) ? i + 1 : -1)).filter((i) => i > 0);
      if (!cuts.length) return [c];
      return [0, ...cuts].map((from, k) => { const part = ws.slice(from, cuts[k] ?? ws.length);
        return { s: part.map((w) => w.s).join(" "), x0: part[0].x0, x1: part[part.length - 1].x1, c: c.c, ws: part }; });
    }) });
    return split.get(row)!;
  };
  for (let r = best + 1; r < rows.length && rows[r].page === rows[best].page; r++) {
    const row = apart(rows[r]);
    // the rest of a heading set over lines ("HS" over "code"): its second line carries no figures
    if (!body.length && row.cells.every((c) => !/\d/.test(c.s) && c.s.split(" ").length <= 2)) continue;
    // a wide gap after the rows ends the table
    if (body.length && rows[r - 1].y - row.y > 5 * Math.max(row.h, rows[r - 1].h)) break;
    // a row that wraps the line above it, right under it: each of its cells continues a cell of that line, the
    // description's words under the description ("…12 per" over "case", even a word that names a kind of package), a
    // unit or kind under its figure ("1,100" over "boxes"), shipping marks under no heading left of the table; and no
    // figure of its own under a heading. One rule for every cell a row can wrap (B4 by hand on Test, 8 Nov, units under
    // figures; manual run 2, 15 November: "1400" under the marks, "carton" under the description and "cartons" under the
    // packages on one row ended the table, and every line after the first was lost)
    const last = body[body.length - 1];
    if (last && last === apart(rows[r - 1]) && wraps(cols, last, row, left)) { body.push(row); continue; }
    // prose under the table: one run of words from the description's side across the next heading
    if (row.cells.length === 1 && row.cells[0].x0 < edge - 6 && row.cells[0].x1 > edge + 6 && !TOTAL_ROW.test(row.cells[0].s)) break;
    // or a sentence of its own after a gap, figure-less and ending on its full stop ("Goods exported from the Kingdom of
    // Saudi Arabia to the Russian Federation by road."), however far it runs: manual run M5 F58 took it into the line
    if (body.length && row.cells.length === 1 && rows[r - 1].y - row.y > 2.2 * Math.max(row.h, rows[r - 1].h) && !/\d/.test(row.cells[0].s)
      && /\.$/.test(row.cells[0].s.trim()) && row.cells[0].s.trim().split(/\s+/).length >= 6) break;
    // or one starting under a heading left of the description and running across it (a certificate's attestation under
    // its goods: "The undersigned authority certifies…" from under Marks)
    if (row.cells.length === 1 && desc && row.cells[0].x0 < desc.x0 - 6 && row.cells[0].x1 > desc.x1 + 6 && !TOTAL_ROW.test(row.cells[0].s)) break;
    if (/^\(?[A-Z]{3}\)?$/.test(row.cells[0]?.s ?? "") && row.cells.every((c) => /^\(?[A-Z]{3}\)?$|^\(kg\)$/i.test(c.s))) continue;
    if (TOTAL_ROW.test(row.cells[0]?.s ?? "")) {
      total = row;
      // (its amount set on the line under it, the currency above it in a narrow cell: "USD" over "2,397,232.60")
      const next = rows[r + 1], val = cols.find((c) => c.k === "value")?.cell;
      if (val && next && next.page === row.page && row.y - next.y < 1.6 * Math.max(row.h, next.h) && !row.cells.some((c) => overlap(c, val) > 0 && /\d/.test(c.s))) {
        const more = next.cells.filter((c) => overlap(c, val) > 0 && /^[A-Z]{0,3}\s*[\d.,\s]+$/.test(c.s.trim()));
        if (more.length) total = { ...row, cells: [...row.cells, ...more] };
      }
      break;
    }
    // a group's subtotal inside the table: neither a line nor part of one
    if (/^sub-?total\b/i.test(row.cells[0]?.s ?? "")) continue;
    // the table's total row with no word of its own (a parts invoice's "12 · 3215,40 · $41 075,20" under its lines, "ВСЕГО"
    // printed under the table): no description or code, and an amount under the amount's heading that is the sum of the
    // amounts above it (the real shipments' run)
    const valCol = cols.find((c) => c.k === "value"), amt = (x: Row) => x.cells.filter((c) => valCol && colOf(cols, c) === valCol).map((c) => amountIn(c.s.replace(/^[$S]\s*/, ""))).find((n) => n !== undefined);
    if (valCol && body.length >= 2 && !row.cells.some((c) => { const k = colOf(cols, c)?.k; return (k === "desc" || k === "hs") && /\p{L}{2}|\d{4}/u.test(c.s); })) {
      const sum = body.reduce((t, x) => t + (amt(x) ?? 0), 0), own = amt(row);
      if (own !== undefined && sum > 0 && Math.abs(sum - own) <= Math.max(0.011, own * 0.0001)) { total = row; break; }
    }
    // the next section ("Summary", "Remarks"), or a second row of headings with no figures (a summary table's)
    if ((/^(summary|totals|remarks|notes|terms and conditions|bank details|payment terms)\b/i.test(row.cells[0]?.s ?? "") && row.cells.length === 1)
      || (body.length && row.cells.some((c) => column(c.s)) && row.cells.every((c) => !/\d/.test(c.s) || /^[^\d]*\[?%\]?$/.test(c.s)))) {
      // the goods' total may still follow in that section ("Total  $ 2 053,73  $ 205,37  $ 2 259,10")
      total = rows.slice(r + 1, r + 8).find((x) => x.page === row.page && TOTAL_ROW.test(x.cells[0]?.s ?? ""));
      break;
    }
    if (heading(row)) break;
    if (!row.cells.some((c) => cols.some((x) => overlap(x.cell, c) > -8))) {
      // shipping marks running on under their first line, left of every heading ("BARKHAN / RUSSIA /" over "SHEEP"),
      // with goods rows after them: the table goes on
      if (body.length && row.cells.every((c) => c.x1 < left - 4) && rows[r + 1]?.page === row.page) continue;
      break;
    }
    body.push(row);
  }
  // an article code alone on a line above its goods row (a Turkish exporter's invoice, A7-05): the row's own, under the same heading
  const art = cols.find((c) => c.k === "model");
  if (art) for (let i = body.length - 2; i >= 0; i--) {
    const [a, next] = [body[i], body[i + 1]];
    if (a.cells.length === 1 && colOf(cols, a.cells[0]) === art && /\d/.test(a.cells[0].s) && a.y - next.y < 3 * Math.max(a.h, next.h) && !next.cells.some((c) => colOf(cols, c) === art)) {
      body.splice(i, 2, { ...next, cells: [...a.cells, ...next.cells].sort((x, y) => x.x0 - y.x0) });
    }
  }
  // a goods row whose cells are set in the middle of its height (an e-Fatura's: "Çikolata kaplı bisküvi 200" and "4.800"
  // over the row's number, code and amounts, "g" and "Koli" under them): the line over its figures, after the table's
  // headings or another row's last line, is the row's own when the line under the row runs on the same columns; a
  // row's description wrapping under it, the next row after, stays as it is (audit 3 TF-03)
  const figs = cols.filter((c) => c.k === "hs" || c.k === "unitPrice" || c.k === "value");
  const figured = (row: Row) => row.cells.some((c) => figs.includes(colOf(cols, c)!) && /\d/.test(c.s));
  const kinds = (row: Row) => new Set(row.cells.map((c) => colOf(cols, c)?.k));
  if (figs.length) for (let i = body.length - 3; i >= 0; i--) {
    const [a, next, under] = [body[i], body[i + 1], body[i + 2]];
    if (figured(a) || !figured(next) || figured(under) || (i > 0 && figured(body[i - 1]))) continue;
    if (a.y - next.y > 1.6 * Math.max(a.h, next.h) || next.y - under.y > 1.6 * Math.max(next.h, under.h)) continue;
    const ka = kinds(a);
    const ku = [...kinds(under)].filter((k) => k !== undefined);
    if (ka.has(undefined) || !ku.length || !ku.every((k) => ka.has(k))) continue;
    body.splice(i, 2, { ...next, cells: [...a.cells, ...next.cells].sort((x, y) => x.x0 - y.x0) });
  }
  // a goods row whose cells sit at different heights in one tall row (a parts invoice's: the figures a little over the
  // row's number, code and description, as the scan sets them): two lines less than half a line apart, with no figure
  // under a heading in both, are one row, a word wrapping its cell ("ВЕЛИКОБРИТАНИ" over "я") joining it (the real
  // shipments' run)
  for (let i = 0; i + 1 < body.length; i++) {
    const [a, next] = [body[i], body[i + 1]];
    if (a.page !== next.page || a.y - next.y >= 0.6 * Math.max(a.h, next.h)) continue;
    const ka = new Set(a.cells.map((c) => colOf(cols, c)?.k).filter(Boolean));
    if (next.cells.some((c) => { const k = colOf(cols, c)?.k; return !!k && ka.has(k) && /\d/.test(c.s); })) continue;
    body.splice(i, 2, { ...next, cells: [...a.cells, ...next.cells].sort((x, y) => x.x0 - y.x0) });
    i--;
  }
  // codes no heading names ("Код ТН ВЭД" a photo reads as "Код TH Bon"): a column of goods codes, one on each goods row,
  // set one under another, is the codes' column
  if (!cols.some((c) => c.k === "hs")) {
    const goods = body.filter((row) => row.cells.some((c) => cols.some((x) => x.k !== "desc" && overlap(x.cell, c) > 0) && /\d/.test(c.s)));
    const codes = goods.map((row) => row.cells.find((c) => HS_SHAPE.test(c.s.trim()) && !cols.some((x) => x.k !== "desc" && overlap(x.cell, c) > (c.x1 - c.x0) / 2)));
    const h = Math.max(...body.map((r) => r.h), 1);
    if (goods.length && codes.every(Boolean) && Math.max(...codes.map((c) => c!.x0)) - Math.min(...codes.map((c) => c!.x0)) < 2 * h) {
      cols = [...cols, { k: "hs", cell: { s: "", x0: Math.min(...codes.map((c) => c!.x0)), x1: Math.max(...codes.map((c) => c!.x1)), c: Math.min(...codes.map((c) => c!.c)) } }];
    }
  }
  return { cols, body, total };
}
/** A goods code as printed in a table: six to ten figures, grouped as the tariff prints them or not ("8413 70 210 0",
 * "8413702100", "8413.70"), its chapter one the Harmonized System has (01 to 97, not 77). */
const HS_SHAPE = /^(?!77|9[89]|00)\d{4}(?:[\s.]?\d{2})(?:[\s.]?\d{3}[\s.]?\d|[\s.]?\d{2}(?:[\s.]?\d{2})?)?$/;
/** Which heading a cell stands under: the one it overlaps most, else the nearest within a short way (a cell under no
 * heading, like shipping marks beside the goods, is none's). */
const mid = (c: Cell) => (c.x0 + c.x1) / 2;
function colOf(cols: Col[], c: Cell): Col | undefined {
  const best = [...cols].sort((a, b) => overlap(b.cell, c) - overlap(a.cell, c) || Math.abs(mid(a.cell) - mid(c)) - Math.abs(mid(b.cell) - mid(c)))[0];
  return best && (overlap(best.cell, c) > 0 || Math.abs(mid(best.cell) - mid(c)) < 40) ? best : undefined;
}
/** Whether a row wraps the goods row right above it (table): see there. */
function wraps(cols: Col[], last: Row, row: Row, left: number): boolean {
  if (last.y - row.y > 1.6 * Math.max(row.h, last.h)) return false;
  // (a total or a subtotal under the description is never the line's: "Subtotal 65,00")
  if (TOTAL_ROW.test(row.cells[0]?.s ?? "") || /^sub-?total\b/i.test(row.cells[0]?.s ?? "")) return false;
  let goes = false;
  for (const c of row.cells) {
    const col = colOf(cols, c);
    // shipping marks running on, left of every heading
    if (c.x1 < left - 4 && (!col || col.k !== "desc")) continue;
    // a column the reader names no field for, its words running on under its own word above ("Solanum" over
    // "lycopersicum" under "Botanical name": manual run 3, 15 November, a phytosanitary certificate read one line of two)
    if (!col && !/\d/.test(c.s) && last.cells.some((p) => Math.abs(p.x0 - c.x0) < 4 && !colOf(cols, p) && !/\d/.test(p.s))) continue;
    if (!col) return false;
    // the description's words, under the description's cell above
    // (its figures are its words: "600 x 600 mm, polished, 4" over "tiles per box")
    if (col.k === "desc" && last.cells.some((p) => Math.abs(p.x0 - c.x0) < 4 && colOf(cols, p)?.k === "desc")) { goes = true; continue; }
    // a unit or kind of package under a figure
    if (["qty", "unit", "packages", "kind", "netKg", "grossKg"].includes(col.k) && /^[A-Za-z]{2,10}\.?$/.test(c.s.trim())) { goes = true; continue; }
    return false;
  }
  return goes;
}
const rv = <T>(value: T, confidence: number): ReadValue<T> => ({ value, confidence });
/** A quantity with its unit ("24,000 kg", "1,200 cartons"): never part of a batch or lot number. */
const QTY_IN = /(?<![\p{L}\d])\d[\d,.]*\s*(?:kgs?|kgm|kilos?|mt|tne|tonnes?|tons?|g|l|ltrs?|litres?|liters?|cartons?|ctns?|cases?|bags?|boxes|pcs|pieces|units?|packages?|pkgs?|pallets?|drums?)\.?(?![\p{L}\d])/giu;
/** A batch or lot number as printed, without a quantity its cell ran into: what's left is the sender's to confirm. */
function batchOf(s: string, conf: number): ReadValue<string> | undefined {
  const t = s.replace(QTY_IN, " ").replace(/\s{2,}/g, " ").replace(/^[\s,;]+|[\s,;]+$/g, "");
  return t ? rv(t, t === s.trim() ? conf : Math.min(conf, 0.6)) : undefined;
}

/** The kind of package words name ("900 CTNS", "No. of cartons"): not "packages" alone, which doesn't say what they are. */
function kindIn(s?: string): string | undefined {
  const k = s ? packageKindOf(s.replace(/\s*[([].*$/, "").replace(/^[\d.,\s]+/, "").replace(/^(total |no\.? of |number of )/i, "")) : undefined;
  return k === "PK" ? undefined : k;
}

/** a unit that has a figure in its name: square and cubic metres ("m2", "m³", "sqm", "cbm") */
const UNIT_FIGURE = /^(m2|m3|m²|m³|sq\.?\s?m|sqm|cbm)$/i;
/** a date printed after a batch in its cell, by its label */
const DATES_IN_BATCH: ["produced" | "expires", RegExp][] = [
  ["expires", /\s*[/,;]?\s*(?<![\p{L}])(?:exp(?:iry)?(?: date)?|best before|bbd|use by|годен до|срок годности(?: до)?)\.?\s*[:.]?\s*(\d[\d./-]*\d)/iu],
  ["produced", /\s*[/,;]?\s*(?<![\p{L}])(?:mfg|mfd|prod(?:uction)?(?: date)?|manufactured|дата производства|дата изготовления|изготовлено)\.?\s*[:.]?\s*(\d[\d./-]*\d)/iu],
];
/** a code, letters and figures in one word, "BRK-CMR-26-1407", "FREIGHT-7": a document's reference, never a name */
const CODE = /^[\p{Lu}\d][\p{Lu}\d\-/.]*\d[\p{Lu}\d\-/.]*$/u;
/** the goods table's columns that hold one figure each */
const FIGURE_COLS: (keyof ReadLine)[] = ["qty", "unitPrice", "value", "packages", "netKg", "grossKg"];
/** the labels a description prints a line's batch and dates after, with a colon */
const IN_DESC: [("batch" | "produced" | "expires"), string][] = [
  ["batch", "batch(?: no\\.?| number)?|lot(?: no\\.?| number)?|партия|номер партии"],
  ["produced", "production date|date of production|prod\\. date|manufacturing date|mfg\\.? date|date of manufacture|дата производства|дата изготовления|дата выработки"],
  ["expires", "expiry date|exp\\.? date|date of expiry|best before|use by|срок годности(?: до)?|годен до|употребить до"],
];
const IN_DESC_RE = new RegExp(`(?<![\\p{L}])(${IN_DESC.map(([, re]) => re).join("|")})\\s*:\\s*`, "giu");
/** A description's batch and dates, each the words after its label up to the next label, and the description without them. */
export function labelledIn(desc: string): { rest: string; batch?: string; produced?: string; expires?: string } {
  const at = [...desc.matchAll(IN_DESC_RE)];
  if (!at.length) return { rest: desc };
  const out: { rest: string; batch?: string; produced?: string; expires?: string } = { rest: desc.slice(0, at[0].index).replace(/[\s,;·–-]+$/, "") };
  at.forEach((m, i) => {
    const k = IN_DESC.find(([, re]) => new RegExp(`^(${re})$`, "iu").test(m[1]))?.[0];
    const v = desc.slice(m.index! + m[0].length, at[i + 1]?.index ?? desc.length).replace(/[\s,;·]+$/, "").trim();
    if (k && v && out[k] === undefined) out[k] = v;
  });
  return out;
}
/** The table's rows as goods lines; a row with only a description runs the line above on. */
function goodsLines(t: NonNullable<ReturnType<typeof table>>, origin?: string): ReadLine[] {
  const out: ReadLine[] = [];
  // the kind the packages' heading names: "Cartons", "No. of cartons", "Ctns"
  const headKind = kindIn(t.cols.find((c) => c.k === "packages")?.cell.s);
  // the unit the quantity's heading names: "Qty (pcs)", "Quantity (kg)"
  // (every unit as the document prints it, "TNE", "PCS", "kg": manual run M6 F6 showed "64 TNE" changed to "64 tne")
  const headUnit = /\(([a-z]{1,8})\.?\)$/i.exec(t.cols.find((c) => c.k === "qty")?.cell.s.trim() ?? "")?.[1];
  const ruCode = /[\p{Script=Cyrillic}]/u.test(t.cols.find((c) => c.k === "hs")?.cell.s ?? "");
  // a line's batch and dates as printed, which a wrapped cell continues on the row under it, read once the rows are in
  const raw = new Map<ReadLine, Partial<Record<"batch" | "produced" | "expires" | "origin", string>>>(), conf = new Map<ReadLine, (k: keyof ReadLine) => number>();
  for (const row of t.body) {
    const by = new Map<keyof ReadLine, string>(), sure = new Map<keyof ReadLine, number>();
    const at = new Map<keyof ReadLine, Cell>();
    for (const c of row.cells) {
      const col = colOf(t.cols, c);
      if (!col) continue;
      // (the row's running number left of the article's heading, "1" before "100078422900" under a "№" heading that names
      // no field, is no part of the article: the real shipments' run, 1 January 2027)
      if (col.k === "model" && /^\d{1,3}$/.test(c.s.trim()) && Number(c.s.trim()) === out.length + 1 && c.x1 <= col.cell.x0 + 2) continue;
      // two figures apart under one figure's heading ("10" and "100.00" under N.W., a scan's "CTNS" heading unread): one
      // is another column's, never one number with them both ("10 100.00" read as 10,100 kg as sure, simulated runs,
      // 29 November); the one under the heading is kept, for the sender to check
      // (a figure's thousands an OCR read apart, "12" and "876" or "10" and "100,00" as Russian prints them, are one figure)
      const was = at.get(col.k), thousands = was && /^\d{1,3}$/.test(was.s.trim()) && /^\d{3}(?:,\d{1,2})?$/.test(c.s.trim()) && c.x0 - was.x1 < 1.2 * row.h;
      if (was && !thousands && FIGURE_COLS.includes(col.k) && FIGURE.test(was.s.trim()) && FIGURE.test(c.s.trim())) {
        if (overlap(col.cell, c) > overlap(col.cell, was)) { by.set(col.k, c.s); at.set(col.k, c); }
        sure.set(col.k, Math.min(sure.get(col.k) ?? 1, c.c, 0.6));
        continue;
      }
      at.set(col.k, c);
      by.set(col.k, by.has(col.k) ? `${by.get(col.k)} ${c.s}` : c.s); sure.set(col.k, Math.min(sure.get(col.k) ?? 1, c.c));
    }
    const rvc = <T>(k: keyof ReadLine, v: T, conf: number) => rv(v, Math.min(conf, sure.get(k) ?? 1));
    // "400 pcs" across the quantity and unit headings: the figure is the quantity
    if (!by.has("qty") && by.has("unit") && amountIn(by.get("unit")!) !== undefined) { by.set("qty", by.get("unit")!); by.delete("unit"); }
    // a row with no figures runs the line above on: its description, and a unit printed under the quantity (a unit that
    // has a figure in its name, "m2" under "3,000", is the unit still, not a quantity of 2 on a line of its own)
    // (a model code of its own, letters and digits, under the model heading is a line of its own too, as on an approval
    // listing equipment with no quantities: "NL-AX3000" then "NL-AP650", manual run 4, M51; one the line above left
    // broken, "NL-" over "AP650", runs it on)
    const model = by.get("model")?.trim() ?? "", prevModel = out[out.length - 1]?.model?.value;
    const ownModel = /[A-Za-z]/.test(model) && /\d/.test(model) && !(typeof prevModel === "string" && /[-/.]$/.test(prevModel));
    // (so is a product with a batch of its own beside its description, on a certificate whose table has no figures to
    // tell its lines apart: a laboratory's analysis listing each product and its batch, manual run 5, M63; never a batch
    // the line above left broken, "RS35-2610-" over "A", which runs it on)
    const prevBatch = out.length ? raw.get(out[out.length - 1])?.batch : undefined;
    const ownBatch = !!by.get("batch")?.trim() && !!by.get("desc")?.trim() && prevBatch !== undefined && !/[-/.]$/.test(prevBatch.trim());
    const figures = ownModel || ownBatch || (["hs", "qty", "unitPrice", "value", "packages", "kind", "netKg", "grossKg"] as const).some((k) => /\d/.test(by.get(k) ?? "") && !(k === "qty" && UNIT_FIGURE.test(by.get(k)!.trim())));
    if (out.length && !figures) {
      const prev = out[out.length - 1];
      // an HS code on the line under the description ("8512.40.4000.8") is the line's code
      const code = by.get("desc")?.trim().match(/^(?:hs(?: code)?[:\s]*)?(\d{4}\.?\d{2}(?:\.?\d{2,4}){0,2}(?:\.\d)?)$/i)?.[1];
      if (code && !prev.hs) { const d = code.replace(/\D/g, ""); if (d.length >= 6 && d.length <= 12) prev.hs = rv(d, Math.min(onTariff(d) ? 0.85 : 0.6, sure.get("desc") ?? 1)); }
      else if (by.has("desc") && prev.desc) {
        prev.desc.value = String(prev.desc.value).endsWith("-") ? `${prev.desc.value}${by.get("desc")}` : `${prev.desc.value} ${by.get("desc")}`;
        // (as sure as its least sure part)
        prev.desc.confidence = Math.min(prev.desc.confidence, sure.get("desc") ?? 1);
      }
      // a batch or a date the cell wrapped ("FWZ-SL-" over "2610-07", "2026-10-" over "02") runs on under it
      for (const k of ["batch", "produced", "expires"] as const) {
        const more = by.get(k), was = raw.get(prev)?.[k];
        if (more && was !== undefined) raw.get(prev)![k] = /[-/.]$/.test(was) ? `${was}${more}` : `${was} ${more}`;
      }
      // a country's name the cell wrapped ("Saudi" over "Arabia", run D on Test, 10 November) is read whole
      const moreOrigin = by.get("origin"), wasOrigin = raw.get(prev)?.origin;
      if (moreOrigin && wasOrigin !== undefined) {
        const joined = `${wasOrigin} ${moreOrigin}`, c = countryIn(joined);
        raw.get(prev)!.origin = joined;
        if (c && (!prev.origin || prev.origin.confidence < 0.95)) prev.origin = rv(c, Math.min(0.95, sure.get("origin") ?? 1));
      }
      const u = by.get("unit") ?? by.get("qty");
      if (u && (/^[A-Za-z]{1,8}$/.test(u) || UNIT_FIGURE.test(u.trim())) && prev.qty && !prev.unit) prev.unit = rv(u.trim(), 0.9);
      const k = kindIn(by.get("kind") ?? by.get("packages"));
      if (k && prev.packages && !prev.kind) prev.kind = rv(k, 0.9);
      continue;
    }
    const l: ReadLine = {};
    // an HS code printed in the description ("Wiper blades - 8512.40.4000"), where the table has no column for it
    let descText = by.get("desc");
    // (or named by its label anywhere in it, "HS CODE no:8501.10.99.00.00 Made in …": the code's first ten figures, for
    // the sender to check: the real shipments' run)
    const named = !by.has("hs") && descText ? /\b(?:hs\s*code|h\.s\.(?:\s*code)?|gtip|код тн вэд|тн вэд)\s*(?:n[o0u]\.?|№)?\s*[:.]?\s*(\d{2}\s?\d{2}(?:[.\s]?\d{2}){1,4})/iu.exec(descText) : null;
    if (named && descText && named[1].replace(/\D/g, "").length >= 6) { by.set("hs", named[1].replace(/\D/g, "").slice(0, 10)); sure.set("hs", Math.min(sure.get("desc") ?? 1, 0.7)); descText = descText.replace(named[0], "").replace(/\s{2,}/g, " ").trim(); }
    const hsIn = !by.has("hs") && descText ? /\b(\d{4}\.\d{2}(?:\.\d{2,4}){0,2}(?:\.\d)?)\s*$/.exec(descText) : null;
    if (hsIn && descText) { by.set("hs", hsIn[1]); sure.set("hs", Math.min(sure.get("desc") ?? 1, 0.85)); descText = descText.slice(0, hsIn.index).replace(/[\s,;:–-]+$/, ""); }
    // the row's own number printed before the description ("1.", "2)", or a "№" column's bare "1" its cell ran into,
    // the description starting with a capital) isn't part of it
    if (descText) descText = descText.replace(/^\d{1,3}[.)]\s+(?=\S)/, "").replace(/^\d{1,3}\s+(?=\p{Lu}\p{Ll})/u, "").replace(/\s+[-–]$/, "");
    if (by.has("model")) l.model = rvc("model", by.get("model")!.trim(), 0.95);
    const yr = /\b(19|20)\d\d\b/.exec(by.get("year") ?? "");
    if (yr) l.year = rvc("year", Number(yr[0]), 0.95);
    if (descText) l.desc = rvc("desc", descText, 0.95);
    // (a letter a scan made of a figure inside the code, "850440900В", is that figure; and the row's number set apart
    // before the code, "7 850440900В", is no part of it: the real shipments' run)
    const hsRaw = by.get("hs")?.trim().replace(/(?<=\d)[ВB](?=\d|$)/g, "8").replace(/(?<=\d)[ОOоo](?=\d|$)/g, "0").replace(/(?<=\d)З(?=\d|$)/g, "3");
    const ledBy = hsRaw ? /^(\d{1,2})\s+(\d[\d.\s]{7,})$/.exec(hsRaw) : null;
    let hs = (ledBy ? ledBy[2] : hsRaw)?.replace(/\D/g, "");
    // (eleven figures under a ТН ВЭД heading is no code of its ten: the table's row number read onto the code beside it, "1" and
    // "8504409000" as "18504409000"; the code is its last ten, for the sender to check: the real shipments' run)
    const rowNo = hs?.length === 11 && ruCode ? hs.slice(1) : ledBy || hsRaw !== by.get("hs")?.trim() ? hs : undefined;
    if (rowNo) hs = rowNo;
    if (hs && hs.length >= 6 && hs.length <= 12) l.hs = rvc("hs", hs, !onTariff(hs) ? 0.6 : rowNo ? 0.85 : 0.95);
    let q = by.get("qty");
    // (a ten-digit ТН ВЭД code read into the quantity's column, the code's own column not found on a scan: it is the
    // line's code, never a quantity, and the figure after it the quantity; audit 3 TF-02)
    const code = q !== undefined ? /^\s*(\d{10})(?!\d)\s*(.*)$/.exec(q) : null;
    if (code && !l.hs && onTariff(code[1])) { l.hs = rvc("hs", code[1], 0.85); q = code[2] || undefined; }
    if (q !== undefined) {
      const n = amountIn(q);
      if (n !== undefined) l.qty = rvc("qty", n, 0.9);
      const unit = /\d[\d,.\s]*\s*([A-Za-z]{1,8}[23²³]?)(?![\p{L}\d])/u.exec(q)?.[1];
      if (unit && !by.has("unit")) l.unit = rvc("qty", unit, 0.9);
    }
    if (by.has("unit")) l.unit = rvc("unit", by.get("unit")!.replace(/\.$/, ""), 0.95);
    else if (l.qty && !l.unit && headUnit) l.unit = rv(headUnit, 0.9);
    for (const k of ["unitPrice", "value", "packages", "netKg", "grossKg"] as const) {
      // (two figures, each with its decimals, in the amount's cell, "245,00 490.000,00": the price run into it from a
      // heading a scan lost; the amount is the last, for the sender to check: the real shipments' run)
      const two = k === "value" ? /^(\S*\d[.,]\d{2})\s+(\S*\d[.,]\d{2})$/.exec(by.get(k)?.trim() ?? "") : null;
      if (two) { const n = amountIn(two[2]); if (n !== undefined) { l[k] = rvc(k, n, 0.7); continue; } }
      const n = by.has(k) ? (k === "packages" ? countIn : k === "netKg" || k === "grossKg" ? kgIn : amountIn)(by.get(k)!) : undefined;
      // (a figure read with marks round it that no figure prints, "«4.412,", is a scan's guess at it: the sender checks it)
      const clean = /^[$€£¥₽]?\s*[\d\s.,]+%?(?:\s*[\p{L}³]{1,8}\.?)?$/u.test(by.get(k)?.trim() ?? "");
      if (n !== undefined) l[k] = rvc(k, n, clean ? 0.9 : 0.7);
    }
    // the kind of its packages: its own column, the word printed with their count ("900 CTNS"), or the count's heading
    // ("Cartons"); a count printed only in the kind's column ("900 CTNS" under "Packing") is the packages too
    const kindText = by.get("kind");
    if (kindText && !l.packages && /^\d/.test(kindText.trim())) { const n = countIn(kindText); if (n !== undefined) l.packages = rvc("kind", n, 0.9); }
    const kindOf = kindIn(kindText) ?? kindIn(by.get("packages"));
    if (kindOf) l.kind = rvc(kindText ? "kind" : "packages", kindOf, 0.95);
    else if (l.packages && headKind) l.kind = rv(headKind, 0.9);
    // a quantity counted in packages ("3,200 CTNS", or "cases" as its unit) is the packages too, where no column says them
    const qtyKind = l.unit && kindIn(String(l.unit.value));
    if (!l.packages && l.qty && qtyKind) { l.packages = rv(Number(l.qty.value), l.qty.confidence); l.kind ??= rv(qtyKind, 0.9); }
    // nothing else names the kind: the package the description counts its units in ("8 cartons per case") is the outer one
    const per = !l.kind && l.packages && descText ? /\bper\s+([a-z]+)\b/i.exec(descText)?.[1] : undefined;
    const perKind = per ? kindIn(per) : undefined;
    if (perKind) l.kind = rv(perKind, 0.8);
    // (a cell that names no country it reads, as one wrapped over two lines, "People's Republic of" / "China": the
    // country the document states for all its goods, a little less sure)
    // (a country's name broken over its cell's lines, "ВЕЛИКОБРИТАНИ" over "я", is one word)
    const own = by.has("origin") ? countryIn(by.get("origin")!) ?? countryIn(by.get("origin")!.replace(/(?<=\p{L}) (?=\p{L}{1,3}$)/u, "")) : undefined;
    if (own) l.origin = rvc("origin", own, 0.95);
    else if (origin) l.origin = rv(origin, by.has("origin") ? 0.8 : 0.9);
    raw.set(l, { batch: by.get("batch"), produced: by.get("produced"), expires: by.get("expires"), origin: by.get("origin") });
    for (const k of ["batch", "produced", "expires"] as const) if (by.has(k)) sure.set(k, sure.get(k) ?? 1);
    conf.set(l, (k) => Math.min(0.9, sure.get(k) ?? 1));
    // the line's own sum checks its quantity, price and amount: sure when they agree, to check when they don't
    if (l.qty && l.unitPrice && l.value) {
      const fits = (qty: number) => Math.abs(qty * Number(l.unitPrice!.value) - Number(l.value!.value)) <= Math.max(0.01, Number(l.value!.value) * 0.001);
      // (a quantity printed with a space between its thousands, "2 400", that a scan reads as a point, "2.400": the
      // thousands where only they make the sum; audit 3 TF-02)
      if (!fits(Number(l.qty.value)) && /^\s*\d{1,3}[.,]\d{3}(?!\d)/.test(q ?? "") && fits(Number(l.qty.value) * 1000)) l.qty = rv(Number(l.qty.value) * 1000, l.qty.confidence);
      // (a scan's misreadings the line's own sum shows, each put right only where the sum then holds exactly, and left for
      // the sender to confirm; a price that is simply wrong, its sum off by a little, stays wrong for the check to find: the amount's currency sign read as a figure, "$2.310,00" as "52.310,00"; a price's decimal
      // comma lost, "418,00" as "41800"; or its decimals split off into a cell of their own, "212" and "40"; the real
      // shipments' run, 1 January 2027)
      const qn = Number(l.qty.value), pn = Number(l.unitPrice.value), vn = Number(l.value.value), rawV = (by.get("value") ?? "").trim();
      const within = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.01, b * 0.001);
      let mended = false;
      if (!fits(qn) && /^[58S$]\s*\d/.test(rawV)) { const w = amountIn(rawV.replace(/^[58S$]\s*/, "")); if (w !== undefined && within(qn * pn, w)) { l.value = rv(w, 0.85); mended = true; } }
      if (!mended && !fits(qn) && qn > 0) {
        const per = vn / qn;
        // (or its first figures lost to a smudge, "М27.00" for "6 327,00", where the sum's price ends in what was read)
        if ([pn / 100, pn / 10].some((x) => within(x, per)) || (Number.isInteger(pn) && pn >= 10 && Math.abs(per - Math.round(per)) < 0.001 && String(Math.round(per)).endsWith(String(pn)) && Math.round(per) !== pn) || (Number.isInteger(pn) && Math.trunc(per) === pn && per !== pn && Math.abs(per * 100 - Math.round(per * 100)) < 1e-6)) { l.unitPrice = rv(Math.round(per * 10000) / 10000, 0.85); mended = true; }
      }
      const agree = fits(Number(l.qty.value));
      for (const v of [l.qty, l.unitPrice, l.value]) v.confidence = agree ? (mended ? Math.min(v.confidence, 0.85) : 1) : Math.min(v.confidence, 0.6);
    }
    // (a package count alone on its line, the cell merged over the lines round it, "1" over two lines' rows, is theirs
    // together, no line of its own: the real shipments' run)
    const alone = Object.keys(l).filter((k) => k !== "origin" && k !== "kind");
    if (Object.keys(l).length >= 1 && !(out.length && alone.length === 1 && alone[0] === "packages")) out.push(l);
  }
  for (const l of out) {
    // a vehicle's year as its description gives it, its wrapped rows included ("…, year of manufacture 2014", "model
    // year 2019"), where no column of its own gave it (or the year ran into another cell): the sender confirms it (a car
    // invoice left Russia's required year empty, 9 November)
    const said = l.desc && !l.year ? /\b(?:year of (?:manufacture|make)|manufacturing year|model year|make year|yom)\s*[:.-]?\s*((?:19|20)\d\d)\b|سنة الصنع\s*[:.-]?\s*((?:19|20)\d\d)/i.exec(String(l.desc.value)) : null;
    if (said) l.year = rv(Number(said[1] ?? said[2]), Math.min(0.85, l.desc!.confidence));
    const r = raw.get(l), c = conf.get(l);
    if (!r || !c) continue;
    // a batch and its dates printed under the description, each after its label ("BATCH: B-1", "PRODUCTION DATE:
    // 01.09.2026", "Годен до: 01.10.2027"), where no column of its own gives them: its fields, the description without
    // them (simulated runs, 29 November: an invoice's lines read with batch and dates in their descriptions)
    if (l.desc) {
      const said = labelledIn(String(l.desc.value));
      for (const k of ["batch", "produced", "expires"] as const) if (said[k] && r[k] === undefined) r[k] = said[k];
      if (said.rest && said.rest !== String(l.desc.value)) l.desc.value = said.rest;
    }
    // a batch's cell that gives its dates after it, "B-1 / EXP 01.10.2027", "LOT 7781 MFG 08.2026": the dates their own
    // fields, the batch without them (simulated runs, 29 November: "B-1 / EXP 01.10.2027" read as the batch)
    for (const [k, re] of DATES_IN_BATCH) {
      const m = r.batch ? re.exec(r.batch) : null;
      if (!m) continue;
      if (r[k] === undefined) r[k] = m[1];
      r.batch = `${r.batch!.slice(0, m.index)} ${r.batch!.slice(m.index + m[0].length)}`.replace(/[\s/,;]+$/, "").trim();
    }
    const bt = r.batch ? batchOf(r.batch, c("batch")) : undefined;
    if (bt) l.batch = bt;
    // the model the description names ("… · model HX-AC-18R32", "Model No.: KX-200"), its wrapped rows included: its
    // own field, as conformity certificates list models
    const d = l.desc && !l.model ? /(?:^|[\s·,;(–-])\s*model(?:\s+no\.?)?\s*[:#]?\s*([A-Z0-9][A-Z0-9./-]{2,}[A-Z0-9])\)?\s*$/i.exec(String(l.desc.value)) : null;
    if (d && l.desc && /\d/.test(d[1])) { l.model = rv(d[1], Math.min(0.9, l.desc.confidence)); l.desc.value = String(l.desc.value).slice(0, d.index).replace(/[\s·,;(–-]+$/, ""); }
    for (const k of ["produced", "expires"] as const) { const d = r[k] && dateIn(r[k]!); if (d) l[k] = rv(d.s, Math.min(c(k), d.conf)); }
  }
  return out.filter((l) => Object.keys(l).length >= 2);
}

// ---------------------------------------------------------------- the document

/** Read what a PDF's text states, as the form of its type asks; throws Unreadable for a file with no text to read. */
export async function readWithRules(type: DocType, bytes: Buffer, ocr?: OcrConfig, fetcher?: typeof fetch): Promise<{ reading: Reading; ms: number }> {
  const started = Date.now();
  const lines = await textLinesOf(bytes, ocr, fetcher);
  return { reading: readLines(type, lines), ms: Date.now() - started };
}

/** A file's text as the rules read it: a PDF's own lines, and its OCR's where it has none or can't be read as written. */
export async function textLinesOf(bytes: Buffer, ocr?: OcrConfig, fetcher?: typeof fetch): Promise<TextLine[]> {
  // an Excel workbook: its cells, as they are (В-43), no OCR for them
  const mime = sniff(bytes);
  if (isWorkbook(mime)) {
    const cells = workbookCells(bytes, mime!);
    // a cell's number is held with a point; where the sheet's own words write their decimals with a comma (a Russian one), it is
    // written so, as the rules read a PDF's: "162.845" is not one hundred sixty-two thousand there
    if (decimalsIn(cells.flatMap((l) => l.words.filter((w) => !w.num).map((w) => w.s)).join("\n")) === ",")
      for (const l of cells) { for (const w of l.words) if (w.num) w.s = w.s.replace(".", ","); l.text = joined(l.words); }
    if (!hasText({ pages: 0, lines: cells, text: cells.map((l) => l.text).join("\n") })) throw new Unreadable("no text to read (an empty workbook)");
    return cells;
  }
  const t = await pdfText(bytes);
  let lines = t?.lines ?? [];
  // a scan, a photo, or the pages of a PDF that carry no text of their own (a scanned invoice with a printed annex) or
  // text that can't be read as written (letters without their dots): their text by OCR, when Sila runs it, read by the
  // same rules
  const own = (p: number) => lines.filter((l) => l.page === p);
  const pages = t ? Array.from({ length: Math.min(t.pages, 12) }, (_, i) => i + 1) : [];
  const bare = t ? pages.filter((p) => !!t.under?.includes(p) || own(p).reduce((n, l) => n + l.text.replace(/\s+/g, "").length, 0) < 40 || garbled(own(p).map((l) => l.text).join("\n"))) : undefined;
  // pages whose own text has figures among Arabic words: a word processor can store those other than as they print
  // ("2018م" kept as "8112م"), so the OCR reads them off the page too, and only the figures it sees there are read
  const mixed = pages.filter((p) => !bare!.includes(p) && own(p).some((l) => ARABIC.test(l.text) && /\d/.test(l.text)));
  // (a page whose text is a scanner's OCR under its image, or junk, is read as a scan: by Sila's OCR, without that text to
  // check it, or not at all, never as sure as a PDF's own text: QA RD-05, text.ts underImage)
  const junk = t ? pages.filter((p) => !!t.under?.includes(p) || junkLayer(own(p).map((l) => l.text).join("\n"))) : [];
  lines = lines.filter((l) => !junk.includes(l.page));
  const raw = t?.raw?.map((r, i) => (junk.includes(i + 1) ? [] : r));
  let shown: Set<string> | undefined;
  if (ocr && "local" in ocr) {
    // Sila's own OCR (reader/engine.ts) reads a page with Arabic on it in both scripts, the PDF's own text checking it,
    // and takes the page's place: a PDF's Arabic is stored in as many ways as there are programs that make PDFs
    const arabic = pages.filter((p) => !bare!.includes(p) && own(p).some((l) => ARABIC.test(l.text)));
    if (!t || bare!.length || arabic.length) {
      const o = await engineText(bytes, t ? [...bare!, ...arabic].sort((a, b) => a - b) : undefined, raw && t?.sizes ? { raw, sizes: t.sizes } : undefined);
      if (o) {
        lines = [...lines.filter((l) => !o.lines.some((x) => x.page === l.page)), ...o.lines].sort((a, b) => a.page - b.page || b.y - a.y);
        // (a page the OCR could not read keeps its own text, its figures as below)
        shown = new Set();
      }
    }
  } else if (ocr && (!t || bare!.length || mixed.length)) {
    const o = await ocrText(ocr, bytes, t ? [...bare!, ...mixed].sort((a, b) => a - b) : undefined, fetcher);
    if (o) {
      const read = o.lines.filter((l) => !mixed.includes(l.page));
      lines = [...lines.filter((l) => !read.some((x) => x.page === l.page)), ...read].sort((a, b) => a.page - b.page || b.y - a.y);
      shown = figuresIn(o.lines.filter((l) => mixed.includes(l.page)).map((l) => l.text).join("\n"));
    }
  }
  if (mixed.length) lines = lines.map((l) => (mixed.includes(l.page) ? asShown(l, shown) : l));
  if (!hasText({ pages: 0, lines, text: lines.map((l) => l.text).join("\n") })) throw new Unreadable(ocr ? "no text could be read" : "no text to read (a scan or a photo)");
  return lines;
}

/** A printed form's own caption: a CMR's box headings in the languages it prints them in, a party box's "(name, address,
 * country)", its signature boxes. Never a value (QA RD-03: a carrier read as "Frachtführer (Name, Anschrift, Land)"). */
const CAPTION = /\((?:name|nom|isim|наименование)(?!\p{L})[^)]*\)|\b(?:des gutes|(?:of|over) the goods|frachtf[üu]hrer|absender|empf[äa]nger|g[öo]nderen|unterschrift|stempel)\b|подпись и штамп|stamp and signature|signature and stamp/iu;
const WORDY = ["issuingBody", "consigneeName", "buyerName", "producerName", "pol", "pod", "vessel"];
/** a party, place or vessel that is a form's caption, or named by fewer than three letters (a box's number, "16") */
const noName = (v?: ReadValue) => !!v && (CAPTION.test(String(v.value)) || (String(v.value).match(/\p{L}/gu) ?? []).length < 3);
/**
 * What no value of its field looks like, marked for the sender (QA RD-03, RD-11: real consignment notes and invoices
 * filled the form with these as sure): a count of packages that is no count (a 10-digit tax number), a truck's load over
 * 100 t, a plate without a letter, a buyer that is an address.
 */
/**
 * Weights the page leaves in doubt, for the sender to check (the declaration states kilograms: boxes 35 and 38): a page that
 * prints pounds, whose figures kgIn converted; a page that doesn't say which mark is its decimal one, whose "162,840" may be
 * 162.84 kg or 162 840 kg (A3-01).
 */
function unitsOut(text: string, r: Reading) {
  const pounds = /\d\s*(?:lbs?|pounds?)(?![\p{L}\d])/iu.test(text);
  const grouped = decimals ? [] : (text.match(/(?<![\d.,])\d{1,3},\d{3}(?![\d.,])/g) ?? []).map((t) => Number(t.replace(",", "")));
  if (!pounds && !grouped.length) return;
  for (const v of [r.grossKg, r.netKg, ...(r.lines ?? []).flatMap((l) => [l.grossKg, l.netKg])]) if (v && (pounds || grouped.includes(Number(v.value)))) v.confidence = Math.min(v.confidence, 0.6);
}
function implausibleOut(type: DocType, r: Reading) {
  const at = r as Record<string, ReadValue | undefined>;
  const low = (k: string) => { const v = at[k]; if (v) at[k] = rv(v.value, Math.min(0.6, v.confidence)); };
  const pk = Number(r.packages?.value);
  if (r.packages && (!Number.isInteger(pk) || pk > 10_000)) low("packages");
  if (onRoad(type)) for (const k of ["grossKg", "netKg"]) if (Number(at[k]?.value) > 100_000) low(k);
  const plate = String(r.plate?.value ?? "");
  // (nor one with a double slash: a file's reference stamped under the box)
  if (r.plate && (!/\p{L}/u.test(plate) || plate.replace(/[^\p{L}\d]/gu, "").length < 4 || plate.includes("//"))) low("plate");
  const buyer = String(r.buyerName?.value ?? "");
  if (r.buyerName && (/^\d/.test(buyer.trim()) || ADDRESS.test(buyer) || /\b(region|oblast|province|street|st\.)|област|край|ул\./iu.test(buyer))) low("buyerName");
}
const onRoad = (type: DocType) => (DOC_GROUPS.road as DocType[]).includes(type) || (DOC_GROUPS.rail as DocType[]).includes(type);
/**
 * A road note's lines without its boxes' numbers: each box's number stands before its caption ("7 Количество
 * мест", "16 Перевозчик (…)"), several to a line, and was read as the field under it (packages 8, gross 12, a carrier
 * "16": QA RD-03). A number goes where its line holds two such, or its caption is one; `heads` gets each caption's first
 * word, `boxes` each number.
 */
export function withoutBoxNumbers(lines: TextLine[], heads = new Set<string>(), boxes = new Set<string>()): TextLine[] {
  const box = (l: TextLine, i: number) => /^\d{1,2}$/.test(l.words[i].s.trim()) && Number(l.words[i].s) <= 27 && /^\p{Lu}/u.test(l.words[i + 1]?.s.trim() ?? "");
  return lines.map((l) => {
    const at = l.words.map((_, i) => box(l, i));
    const drop = at.map((b, i) => b && (at.filter(Boolean).length >= 2 || CAPTION.test(l.words[i + 1].s)));
    if (!drop.some(Boolean)) return l;
    drop.forEach((d, i) => {
      if (!d) return;
      boxes.add(String(Number(l.words[i].s)));
      const w = l.words[i + 1].s.trim().split(/\s+/)[0].toLowerCase(); if (w.length >= 4) heads.add(w);
    });
    const words = l.words.filter((_, i) => !drop[i]);
    return { ...l, words, text: joined(words) };
  }).filter((l) => l.words.length);
}

/** What a document of the type states, read by the rules from its text's lines (a PDF's own, or the OCR's). */
const vowelless = (s: string) => s.split(/[\s,.;:«»"()/-]+/).some((w) => w.length >= 4 && /\p{Ll}/u.test(w) && /^\p{L}+$/u.test(w) && !/^gmbh$/i.test(w) && !/[aeiouyàâäéèêëîïôöûüıаеёиоуыэюяіїєөүұ]/iu.test(w));
export function readLines(type: DocType, lines: TextLine[]): Reading {
  decimals = decimalsIn(lines.map((l) => l.text).join("\n"));
  try {
    const r = readLinesAsWritten(type, lines) as Record<string, ReadValue | undefined>;
    // a road note whose party or place read as a caption or a box's number, or its packages or weight as a box's number:
    // those read again from its lines without the boxes' numbers (the reader's own boxes, a rail note's two to a line and
    // the notes it reads right, keep their reading). A value there that starts as a caption is that caption ("Оговорки и
    // замечания перевозчика" as the place of loading).
    const heads = new Set<string>(), boxes = new Set<string>();
    const bare = (DOC_GROUPS.road as DocType[]).includes(type) ? withoutBoxNumbers(lines, heads, boxes) : lines;
    const wordy = WORDY.filter((k) => noName(r[k])), counted = ["packages", "grossKg"].filter((k) => r[k] && boxes.has(String(r[k]!.value)));
    if (boxes.size && (wordy.length || counted.length)) {
      const again = readLinesAsWritten(type, bare) as Record<string, ReadValue | undefined>;
      const named = (v?: ReadValue) => !!v && !noName(v) && !heads.has(String(v.value).trim().split(/\s+/)[0].toLowerCase());
      for (const k of wordy) if (named(again[k])) r[k] = again[k];
      for (const k of counted) if (again[k]) r[k] = again[k]; else delete r[k];
    }
    for (const k of WORDY) if (noName(r[k])) delete r[k];
    // a name with a word no language writes, four or more letters in lower case with no vowel ("KrTnv", a stamp's letters
    // read through its ink), is a scan's guess: the sender checks it (the real shipments' run)
    for (const k of WORDY) { const v = r[k]; if (v && typeof v.value === "string" && vowelless(v.value)) v.confidence = Math.min(v.confidence, 0.6); }
    // a document's package count that is one goods line's of several, and not their sum (an e-Fatura's "2.400 Koli" under
    // its last line, read for the document's: audit 3 TF-03): the sender checks it
    const rd = r as Reading;
    if (rd.packages && rd.lines && rd.lines.length > 1) {
      // (a line's packages, or its quantity counted in a kind of package: "4.800 Koli")
      const each = rd.lines.map((l) => Number(l.packages?.value ?? (l.unit && kindIn(String(l.unit.value)) ? l.qty?.value : undefined))).filter(Number.isFinite), n = Number(rd.packages.value);
      if (each.includes(n) && Math.abs(each.reduce((a, x) => a + x, 0) - n) > 0.5) rd.packages.confidence = Math.min(rd.packages.confidence, 0.6);
    }
    return r as Reading;
  } finally { decimals = undefined; }
}
function readLinesAsWritten(type: DocType, lines: TextLine[]): Reading {
  // a type with no form of its own (a delivery order, a release note): its number and date, as any paper prints them
  const kind = entryKind(type) ?? "paper", generic = !entryKind(type);
  // (what the type states beyond its kind's usual fields, read where asked: a transfer's account, a delivery order's free time)
  const reading = readRows(kind, lines, generic ? (TYPE_NO[type] ? either(TYPE_NO[type]!, GENERIC_NO) : GENERIC_NO) : TYPE_NO[type], scalarsOf(type).filter((k) => !SCALARS[kind].includes(k)), ENDS_AT_DELIVERY.includes(type));
  // an EAEU certificate's or declaration's number is in its register's form ("ЕАЭС RU С-…", before 2016 "ТС RU Д-…"):
  // a number in any other is another paper's its text cites ("Протокола испытаний № 7807/31"), for the sender to check
  if ((type === "COC" || type === "DOCONF") && reading.number && !/(?:ЕАЭС|EAЭC|ТС|TC)\s*(?:N|№)?\s*(?:RU|BY|KZ|KG|AM)\b/u.test(String(reading.number.value)))
    reading.number = rv(reading.number.value, Math.min(0.6, reading.number.confidence));
  // the number printed whole in the register's form anywhere on it ("ЕАЭС RU С-CN.АБ12.В.06114/26" under its title), where
  // its box gave none or another's: the box wraps it over two lines on the register's own layout (demo-3 run, 1 December)
  if ((type === "COC" || type === "DOCONF") && (!reading.number || reading.number.confidence <= 0.6)) {
    const whole = eaeuNumberIn(lines);
    if (whole) reading.number = rv(whole.s, whole.guessed ? 0.85 : 0.95);
  }
  // a transit declaration of the Union is registered in the declarations' form ("10216100/050826/0012345", Решение
  // Комиссии ТС № 257): a number in another form is another paper's (a caption it read, "Alıcı [13 03]", or the MRN of
  // the transit system the goods left their country under, whose document ends at the Union's border), for the sender
  // to check; and the goods enter the Union in a member state, so a non-member's name it prints is where they came from
  // (the real shipments' run, 1 January 2027)
  if (type === "ENTRYDECL") {
    const reg = DT_NO.exec(lines.map((l) => l.text).join("\n"))?.[0];
    if (reg) reading.number = rv(reg, 0.85);
    else if (reading.number) reading.number = rv(reading.number.value, Math.min(0.6, reading.number.confidence));
    const at = String(reading.issuedIn?.value ?? "");
    if (at && at !== "RU" && !UNION_MEMBERS.includes(at)) delete reading.issuedIn;
  }
  // a declaration of conformity's issuer on its form is its applicant (APPLICANT), whatever the page's head guessed
  if (type === "DOCONF") { const a = applicantIn(lines); if (a) reading.issuingBody = rv(a.s, Math.min(WAY[a.way], a.conf)); }
  // a bank's request for payment says in its text by when it is to be paid (or its draft accepted)
  if (type === "BANKADV" && !reading.validUntil) { const v = payByIn(lines.map((l) => l.text).join(" ")); if (v) reading.validUntil = rv(v.s, Math.min(WAY.prose, 0.8, v.conf)); }
  // an air waybill's flights printed in a box a sea form calls "Vessel / voyage" ("QR 128 / QR 1076 13 Nov") are its
  // flights: an aircraft has no vessel (manual run M7 F73 left the flight empty and the vessel holding them)
  if ((type === "AWB" || type === "HAWB") && reading.vessel && !reading.flight) {
    const v = [reading.vessel.value, reading.voyage?.value].filter(Boolean).join(" "), fl = flightsIn(String(v));
    if (fl !== String(v).trim()) { reading.flight = rv(fl, Math.min(WAY.runOn, reading.vessel.confidence)); delete reading.vessel; delete reading.voyage; }
  }
  // (only what the type's table reads, web/src/lib/sila/doc-fields.ts: what a document states that its form has no field
  // for is never kept, so nothing read reaches the file unseen by its sender)
  // what no such field looks like, read from a scan's debris, for the sender to check: an issuer's name that starts in
  // lowercase or is a word of three letters ("use", of "For certifying authority use only"); a document's number of
  // one or two characters ("16", the last of a box's words); a plate longer than any country's, two run together ("41
  // AUN 31841 AUN 319")
  const mark = (k: keyof Reading, conf: number) => { const v = reading[k] as ReadValue | undefined; if (v) (reading as Record<string, ReadValue>)[k] = rv(v.value, Math.min(conf, v.confidence)); };
  const issuer = String(reading.issuingBody?.value ?? "").trim();
  if (reading.issuingBody && (!/^[\p{Lu}\d«"„(]/u.test(issuer) || (issuer.match(/\p{L}/gu) ?? []).length < 4)) mark("issuingBody", 0.6);
  if (reading.number && String(reading.number.value).replace(/\s/g, "").length <= 2) mark("number", 0.85);
  if (reading.plate && String(reading.plate.value).split(/\s*[/,;]\s*/).some((x) => x.replace(/\s/g, "").length > 11)) mark("plate", 0.6);
  implausibleOut(type, reading);
  unitsOut(lines.map((l) => l.text).join("\n"), reading);
  // (an invoice's totals, which its form doesn't show and its sender never checks: kept only where the reader is sure of them)
  if (type === "INV") for (const k of keptReads(type)) { const v = (reading as Record<string, ReadValue | undefined>)[k]; if (v && v.confidence < 0.9) delete (reading as Record<string, unknown>)[k]; }
  const reads = new Set<string>(scalarsOf(type));
  const kept = Object.fromEntries(Object.entries(reading).filter(([k]) => k === "lines" || k === "covers" || reads.has(k))) as Reading;
  // (a type whose form asks less of its lines, a proforma: only those)
  const only = ONLY[type];
  if (only && kept.lines) kept.lines = kept.lines.map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => only.lines.includes(k as keyof ReadLine))) as typeof l);
  // (what a certificate covers, only as its form asks it: an approval naming a model in its text has no box for it)
  if (kept.covers) {
    const on = coversOn(type) as string[], cov = Object.fromEntries(Object.entries(kept.covers).filter(([k]) => on.includes(k)));
    if (Object.keys(cov).length) kept.covers = cov; else delete kept.covers;
  }
  return unreadOutOf(kept, lines.map((l) => l.text).join("\n"));
}

/**
 * The document's own title, read against the trade's document names (English and Arabic): a short line near the top of
 * its first page that is the title, with at most its number after it. Used only to tell the sender, before signing,
 * that the file it chose names another document (the owner, 7 November: W5, a bill of lading uploaded as a proforma was
 * filled in without a word). The names are the catalogue's own, every document Sila knows (library.ts LIBRARY), with
 * the variants practice writes besides; the longer names first: "proforma invoice" before "invoice". (Manual run E5: a
 * list of nine names written here let an inspection certificate into the certificate of origin's row without a word.)
 */
const titleText = (x: string) => x.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\p{N}\s-]+/gu, " ").replace(/\s+/g, " ").trim();
const bare = (ar: string) => ar.split(" ").map((w) => (/^ال.{3,}/.test(w) ? w.slice(2) : w)).join(" ");
const VARIANTS: [string, DocType][] = [["pro forma invoice", "PROFORMA"], ["pro-forma invoice", "PROFORMA"], ["فاتورة أولية", "PROFORMA"], ["فاتورة شكلية", "PROFORMA"],
  ["invoice", "INV"], ["بوليصة الشحن", "BL"], ["بوليصة شحن", "BL"], ["سند شحن", "BL"], ["insurance policy", "INSCERT"], ["marine insurance certificate", "INSCERT"],
  ["marine cargo insurance certificate", "INSCERT"], ["قائمة تعبئة", "PL"], ["شهادة منشأ", "COO"], ["إذن تسليم", "DO"], ["وثيقة تأمين", "INSCERT"],
  // (the titles Russian documents print, as their issuers set them: "Счет-проформа", "Декларация о соответствии")
  ["инвойс", "INV"], ["счет", "INV"], ["коммерческий счет", "INV"], ["счет-фактура", "INV"], ["счет-проформа", "PROFORMA"], ["проформа-инвойс", "PROFORMA"],
  ["упаковочный лист", "PL"], ["коносамент", "BL"], ["авианакладная", "AWB"], ["авиагрузовая накладная", "AWB"],
  ["международная товарно-транспортная накладная", "CMR"], ["сертификат происхождения", "COO"], ["сертификат происхождения товара", "COO"],
  ["декларация о соответствии", "DOCONF"], ["сертификат соответствия", "COC"], ["ветеринарный сертификат", "VET"], ["фитосанитарный сертификат", "PHYTO"],
  ["разрешение на ввоз", "IMPPERMIT"], ["свидетельство о государственной регистрации", "SGR"], ["регистрационное удостоверение", "REGCERT"],
  ["страховой полис", "INSCERT"], ["страховой сертификат", "INSCERT"]];
const TITLES: [string, DocType][] = [...new Map<string, DocType>([
  // (each document's English and Russian names, as a title prints them; an Arabic one's too, as its issuer prints it,
  // often without the article: "فاتورة مبدئية" for "الفاتورة المبدئية")
  ...LIBRARY.filter((e) => !GENERAL.includes(e.type)).flatMap((e) => [e.name.en, e.short.en, e.name.ru ?? "", e.short.ru ?? ""].map((n) => [titleText(n), e.type] as [string, DocType])),
  ...AR_TITLES.filter(([, t]) => !GENERAL.includes(t)).flatMap(([n, t]) => [n, bare(n)].map((x) => [titleText(x), t] as [string, DocType])),
  ...VARIANTS.map(([n, t]) => [titleText(n), t] as [string, DocType]),
].filter(([n]) => n.length > 2)).entries()].sort((a, b) => b[0].length - a[0].length);
export function titleOf(lines: (Pick<TextLine, "text" | "page"> & { words?: Pick<TextLine["words"][number], "h">[] })[]): DocType | undefined {
  const first = lines.filter((l) => l.page === 1).slice(0, 15);
  // (a title is set in the page's large type: a document a table names in body type is no title, as the invoice a
  // bank's trust receipt lists among the documents it releases; B6, 8 November)
  const size = (l: (typeof first)[number]) => (l.words?.length ? Math.max(...l.words.map((w) => w.h)) : undefined);
  const top = Math.max(0, ...first.map((l) => size(l) ?? 0));
  for (const l of first) {
    const t = titleText(l.text);
    if (!t || t.split(" ").length > 7) continue;
    const h = size(l);
    if (h !== undefined && top > 0 && h < 0.8 * top) continue;
    const hit = TITLES.find(([n]) => t === n || t.startsWith(`${n} `));
    // (a title naming the document's terms, its instructions or an application for it is the title of another paper:
    // a line's "Bill of lading terms and conditions" are its terms of carriage, manual run 4, M40)
    if (hit) return ABOUT.test(t) ? undefined : hit[1];
  }
  return undefined;
}
const ABOUT = /\b(?:terms|conditions|clauses|instructions?|application|request)\b|(?:^|\s)(?:ال)?(?:شروط|أحكام|تعليمات|طلب)(?:\s|$)/;
/** The title of a file Sila holds, from its own text, or a scan's or a photo's from its OCR (QA RD-15: an invoice's
 * photo on the CMR's row went unnoticed). */
export async function titleIn(bytes: Buffer, ocr?: OcrConfig, fetcher?: typeof fetch): Promise<DocType | undefined> {
  const mime = sniff(bytes);
  if (isWorkbook(mime)) { const first = workbookCells(bytes, mime!).filter((l) => l.page === 1); return first.length ? titleOf(first) : undefined; }
  const t = await pdfText(bytes).catch(() => null);
  const first = (t?.lines ?? []).filter((l) => l.page === 1), own = first.map((l) => l.text).join("\n");
  if (!ocr || (own.replace(/\s+/g, "").length >= 40 && !garbled(own))) return first.length ? titleOf(first) : undefined;
  // (only the first page, where a title is, by OCR: its text none, too little, or a scanner's junk)
  const o = "local" in ocr ? await engineText(bytes, t ? [1] : undefined) : await ocrText(ocr, bytes, t ? [1] : undefined, fetcher);
  return o?.lines.length ? titleOf(o.lines) : undefined;
}
/** A PDF longer than Sila reads: the pages it read of how many, for the sender to check the rest (QA RD-08). */
export async function pagesRead(bytes: Buffer): Promise<{ read: number; of: number } | undefined> {
  if (isWorkbook(sniff(bytes))) return undefined;
  const t = await pdfText(bytes).catch(() => null);
  // (a scan, by the pages the engine reads now: a small server may read fewer, QA RD-10)
  const read = t && !hasText(t) ? Math.min(MAX_PAGES, ocrPages()) : MAX_PAGES;
  return t && t.pages > read ? { read, of: t.pages } : undefined;
}
/** The most pages of a combined PDF Sila looks through for where each document begins. */
const SPLIT_PAGES = 60;
/**
 * The documents one PDF holds, proposed for the sender to confirm: a page whose own title (titleOf) names another document
 * than the one running begins a new one; a page with no title, or the running document's own, belongs to the running one.
 * Pages from the text the PDF carries, so a scan with no text proposes nothing (QA RD-08). Nothing proposed for one document.
 */
export async function splitOf(bytes: Buffer): Promise<{ from: number; to: number; type?: DocType }[] | undefined> {
  if (isWorkbook(sniff(bytes))) return undefined;
  const t = await pdfText(bytes, SPLIT_PAGES).catch(() => null);
  if (!t || t.pages < 2 || t.pages > SPLIT_PAGES) return undefined;
  const parts: { from: number; to: number; type?: DocType }[] = [];
  for (let p = 1; p <= t.pages; p++) {
    const type = titleOf(t.lines.filter((l) => l.page === p).map((l) => ({ ...l, page: 1 })));
    const run = parts[parts.length - 1];
    if (run && (!type || type === run.type)) run.to = p;
    else parts.push({ from: p, to: p, ...(type ? { type } : {}) });
  }
  return parts.length > 1 ? parts : undefined;
}

/** the mark a figure the page doesn't show is taken out for (asShown): one no document prints (an ellipsis is a
 * document's own text, a description clipped as the tariff clips it, "…ПРИМЕЧАНИИ…", and its line was dropped:
 * simulated runs, 29 November) */
const UNSHOWN = "\uE000";
/** The figures a text shows, each run of digits (its thousands separators aside: "12,500.00" shows 12500 and 00). */
const figuresIn = (text: string) => new Set(text.replace(/(?<=\d)[,\u066C](?=\d{3})/g, "").match(/\d+/g) ?? []);
/**
 * A PDF's own line among Arabic words with only the figures its page shows (as the OCR reads them, `shown`): any other
 * figure, or every one when no OCR read the page, is taken out, so no rule reads it and the field is left for the sender.
 */
function asShown(l: TextLine, shown?: Set<string>): TextLine {
  if (!ARABIC.test(l.text) || l.words.some((w) => w.c !== undefined)) return l;
  const keep = (s: string) => s.replace(/\d(?:[\d,./-\u066C]*\d)?/g, (n) => ([...figuresIn(n)].every((f) => shown?.has(f)) ? n : UNSHOWN));
  const words = l.words.map((w) => ({ ...w, s: keep(w.s) }));
  return { ...l, words, text: keep(l.text) };
}

/** Arabic script, as a PDF's text or the OCR gives it. */
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
/**
 * Arabic that reads back to front: a PDF that keeps its letters in the order they print, which no rule can read as
 * written. Its words then end where Arabic words begin (the article "ال" last) and begin where they end ("ة" first)
 * more often than the other way round.
 */
export function backToFront(text: string): boolean {
  let ahead = 0, behind = 0;
  for (const w of text.match(/[ء-ي]{3,}/g) ?? []) {
    if (w.startsWith("ال")) ahead++; else if (w.endsWith("لا")) behind++;
    if (w.endsWith("ة")) ahead++; else if (w.startsWith("ة")) behind++;
  }
  return behind >= 3 && behind > ahead;
}
/**
 * What Sila can't read as written is never filled in: on a document whose Arabic reads back to front, or whose letters
 * lost their dots (and no OCR read it again), a value in Arabic script is left for the sender to type, and so is a goods
 * line whose description is; a goods line's other values each on their own.
 */
function unreadOutOf(r: Reading, text: string): Reading {
  // (and a value with a figure in it its page doesn't show, asShown)
  const unread = (v: unknown) => JSON.stringify(v).includes(UNSHOWN) || ((backToFront(text) || garbled(text)) && ARABIC.test(JSON.stringify(v)));
  const out = Object.fromEntries(Object.entries(r).filter(([k, v]) => k === "lines" || !unread(v))) as Reading;
  if (r.lines) {
    const lines = r.lines.filter((l) => !(l.desc && unread(l.desc))).map((l) => Object.fromEntries(Object.entries(l).filter(([, v]) => !unread(v))) as typeof l).filter((l) => Object.keys(l).length);
    if (lines.length) out.lines = lines; else delete out.lines;
  }
  return out;
}

/** The day a bank's request asks to be paid (or its draft accepted) by, as its text states it: "Please arrange payment of
 * USD 58,960.00 plus our charges by 25 Oct 2026". (A period within days, "within 3 working days", the bank confirms.) */
export function payByIn(text: string): Parsed | undefined {
  const m = /\b(?:pay|payment|settle|settlement|remit|accept|acceptance)\b(?:[^.]|\.(?=\d)){0,160}?\b(?:by|before|not later than|no later than|on or before)\s+([^;\n]{6,30})/i.exec(text.replace(/\s+/g, " "));
  return m ? dateIn(m[1]) : undefined;
}

/** The labels any document prints its own number under: "D/O no.", "Reference no.", "Order number", a bank's "Our
 * reference" (its request for payment) and an MT103's "Sender's reference" (field 20). */
// (a customs declaration's own number, a transit declaration or a country's export declaration: "Declaration no.", "Bill
// of entry no.", «رقم البيان»)
const GENERIC_NO = either(/^((d\/o|delivery order|release order|release|order|document|reference|ref\.?|permit|certificate|licence|license|report|receipt|notice|letter|registration|bill of exchange|draft|(customs |import |export |exit )?declaration|bill of entry)\s?(no|nr|number|#)\.?|no\.?|number|ref\.?|reference|(our|sender's|transaction) (ref\.?|reference)|رقم الإذن|رقم إذن التسليم|رقم المرجع|المرجع|رقم البيان( الجمركي)?)$/,
  // (and as Russian papers print it: "Регистрационный номер", "Номер документа", "№")
  /^(номер|регистрационный номер|номер документа|номер декларации|декларация no|документ no|no)$/);

/** The rules on a document's lines. */

/** "To r der", "TO 0RDER", "T0 ORDER": the words "to order" as an OCR garbles them, not a name (two letters off at most, no "of") */
function nearOrder(x: string) {
  const m = /^t[o0]\s+(.+)$/i.exec(x.trim());
  if (!m || / of /i.test(x) || /^to (the )?order\b/i.test(x.trim())) return false;
  const rest = m[1].replace(/[^a-z0-9]/gi, "").toLowerCase().replace(/0/g, "o");
  if (rest.length < 3 || rest.length > 7) return false;
  // the edit distance to "order"
  let row = Array.from({ length: 6 }, (_, j) => j);
  for (let i = 1; i <= rest.length; i++) {
    const next = [i];
    for (let j = 1; j <= 5; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (rest[i - 1] === "order"[j - 1] ? 0 : 1));
    row = next;
  }
  return row[5] <= 2;
}
/** A SWIFT field's tag at a line's start (":20:", "31C:", ":41D:"), and what follows it on that line. */
const SWIFT_TAG = /^\s*:?(\d{2}[A-Za-z]?):\s*(.*)$/;
/** a field's tag as a print gives it: ":20:" or "20:", or set in a column of its own before the field's name, "20
 * Documentary Credit Number LC-3" (a bank portal's print of an MT700: simulated runs, 29 November) */
const swiftTag = (t: string) => SWIFT_TAG.exec(t) ?? ((m) => (m && SWIFT_NAME.test(m[2]) ? m : null))(/^\s*(\d{2}[A-Za-z]?)\s+(\S.*)$/.exec(t));
/** the field's name a print may give after its tag ("31C: Date of issue"), before its value */
// (MT700's, MT707's and MT103's field names as SWIFT prints them, "Available With ... By ..." with its dots)
const SWIFT_NAME = /^(documentary credit number|sender'?s? reference|bank operation code|value date,? currency( code)?,? (interbank settled )?amount|currency\/instructed amount|instructed amount|ordering (customer|institution)|account with institution|beneficiary customer|remittance information|details of charges|sender'?s charges|receiver'?s charges|exchange rate|intermediary( institution)?|sender'?s correspondent|receiver'?s correspondent|instruction code|regulatory reporting|receiver'?s reference|reference to pre-advice|date of issue|date of amendment|date and place of expiry|new date of expiry|currency code,? amount|available with\s*[.…,]*\s*by\s*[.…,]*|latest date of shipment|shipment period|documents required|number of amendment|applicable rules|form of documentary credit|sequence of total|applicant( bank)?|beneficiary|percentage credit amount tolerance|additional amounts covered|drafts at( \.{3})?|drawee|mixed payment details|negotiation\/deferred payment details|partial shipments|transhipment|place of taking in charge\/dispatch from( \.{3})?\/place of receipt|port of loading\/airport of departure|port of discharge\/airport of destination|place of final destination\/for transportation to( \.{3})?\/place of delivery|description of goods and\/or services|additional conditions|special payment conditions for (beneficiary|bank only)|charges|period for presentation( in days)?|confirmation instructions|requested confirmation party|reimbursing bank|instructions to the paying\/accepting\/negotiating bank|"?advise through"? bank|sender to receiver information)(?![\p{L}\d])\s*:?\s*/iu;
/**
 * A credit as its bank's system prints the SWIFT message (an MT700, or its amendment, an MT707): each field by its tag,
 * its value on the tag's line or under it, through the lines up to the next tag. Only a credit's own message: its
 * reference (:20:) with its form (:40A:), its sequence (:27:) or its amendment's number (:26E:).
 */
/** a page's running head in a SWIFT print, the message type repeated at the top of the next page ("MT 700") or its page
 * number: no part of the field the page break falls in (manual run M6 F61 read ":44C:" as "MT 700", its date lost) */
const PAGE_HEAD = /^\s*(MT\s?-?\d{3}|page\s+\d+(\s+of\s+\d+)?)\s*$/i;
export function swiftFields(texts: string[]): Map<string, string> | undefined {
  const out = new Map<string, string>();
  let tag: string | undefined;
  for (const t of texts) {
    const m = swiftTag(t);
    if (m) { tag = m[1].toUpperCase(); out.set(tag, m[2].replace(SWIFT_NAME, "").trim()); continue; }
    if (tag && t.trim() && !PAGE_HEAD.test(t)) out.set(tag, `${out.get(tag)}\n${t.trim()}`.trim());
  }
  // (or a bank's own print of its credit, the reference in its head box and the fields a table of tags and names, «44C
  // Latest date of shipment | 6 Dec 2026»: a credit by four of the fields only a credit's message carries; manual run 11)
  const own = ["31D", "41A", "41D", "43P", "43T", "44C", "44E", "44F", "45A", "46A", "47A", "48", "49"].filter((x) => out.has(x)).length;
  return (out.has("20") && (out.has("40A") || out.has("27") || out.has("26E"))) || own >= 4 ? out : undefined;
}
/** Any SWIFT message as printed: each field by its tag (":20:", ":59:"), with the lines under it, when it carries the
 * tags asked for (an MT103's reference and value). */
export function swiftMessage(texts: string[], needs: string[]): Map<string, string> | undefined {
  const out = new Map<string, string>();
  let tag: string | undefined;
  for (const t of texts) {
    const m = swiftTag(t);
    // (the field's name a print gives after its tag, ":20: Sender's Reference", is no part of its value: run H,
    // 10 November, read the transfer's number as "Sender's" and found no amount: D378)
    if (m) { tag = m[1].toUpperCase(); out.set(tag, m[2].replace(SWIFT_NAME, "").trim()); continue; }
    if (tag && t.trim() && !PAGE_HEAD.test(t)) out.set(tag, `${out.get(tag)}\n${t.trim()}`.trim());
  }
  return needs.every((x) => out.has(x)) ? out : undefined;
}
/**
 * A credit its bank prints as a table of its fields: the tag and the field's name in the first column, wrapped there
 * ("44C Latest date" over "of shipment"), the value beside it and running on under it. Each field as a ":44C:" line and
 * its value's lines, for swiftFields, with how sure the reading of each is (manual run 11: no field of such a print read).
 */
function swiftTable(rows: Row[]): { texts: string[]; sure: Map<string, number> } {
  const texts: string[] = [], sure = new Map<string, number>();
  let col: Cell | undefined, tag: string | undefined;
  for (const row of rows) {
    const [first, ...rest] = row.cells;
    const m = first && /^(\d{2}[A-Z]?)\s+\p{L}/u.exec(first.s.trim());
    if (m && rest.length && (!col || Math.abs(first.x0 - col.x0) < 12)) {
      col = first; tag = m[1];
      texts.push(`:${tag}: ${rest.map((c) => c.s.trim()).join(" ")}`);
      sure.set(tag, Math.min(...row.cells.map((c) => c.c)));
      continue;
    }
    if (!col || !tag) continue;
    // (the name's words wrapped under it are no part of the value; a line that reaches across the first column ends the table)
    if (row.cells.some((c) => c.x0 < col!.x0 + 12 && c.x1 > col!.x1 + 40)) { tag = undefined; continue; }
    const vals = row.cells.filter((c) => c.x0 > col!.x1 - 4);
    if (!vals.length) continue;
    texts.push(vals.map((c) => c.s.trim()).join(" "));
    sure.set(tag, Math.min(sure.get(tag) ?? 1, ...vals.map((c) => c.c)));
  }
  return { texts, sure };
}
/**
 * A SWIFT message printed as boxes side by side, each headed by its tag (":20: Sender reference" over its value, ":32A:
 * Value date, currency," over "amount" over "261113USD1150000,00"): each box's lines in order, its tag first, for
 * swiftMessage (manual run M10 F103 read the value date, 261113, as the amount from such a print).
 */
function swiftColumns(rows: Row[]): string[] {
  const out: string[] = [];
  for (const [r, row] of rows.entries()) for (const c of row.cells) {
    if (!/^\s*:\d{2}[A-Za-z]?:/.test(c.s)) continue;
    out.push(c.s);
    for (let n = r + 1; n < Math.min(rows.length, r + 7) && rows[n].page === row.page; n++) {
      if (rows[n].y !== undefined && Math.abs(rows[n].y - rows[n - 1].y) > 2.2 * rows[n - 1].h) break;
      const x = rows[n].cells.find((y) => overlap(y, c) > 0 || Math.abs(y.x0 - c.x0) < 12);
      if (!x || /^\s*:\d{2}[A-Za-z]?:/.test(x.s)) break;
      out.push(x.s);
    }
  }
  return out;
}
/** A SWIFT date (YYMMDD, as "261103"), as the date it is. */
const swiftDate = (s?: string) => { const m = /^\s*(\d{2})(\d{2})(\d{2})(?!\d)/.exec(s ?? ""); return m ? iso(2000 + +m[1], +m[2], +m[3]) : undefined; };
/** a credit's date in its field: as SWIFT writes it, or as a print sets it out, "30.11.2026 CHINA" */
const fieldDate = (s?: string) => swiftDate(s) ?? (s && /^\s*\d/.test(s) ? dateIn(s.split("\n")[0])?.s : undefined);

/**
 * A label the layout broke over two lines in its narrow column ("Регистрационный" over "номер:", the value beside the
 * first line): one label, on the first line, the second line's part gone from the line under it. Only where the two
 * together are a label and the first alone isn't.
 */
/**
 * A label a justified line spreads over cells, "ОРГАН   ПО   СЕРТИФИКАЦИИ Общество…": its words one cell each, a
 * justified line's gaps wider than a space. Cells close together (within a few letters) whose words together begin
 * with a label no one of them is are one run again.
 */
function joinSpreadLabels(rows: Row[]): Row[] {
  for (const r of rows) {
    for (let i = 0; i + 1 < r.cells.length; i++) {
      for (let j = Math.min(r.cells.length - 1, i + 3); j > i; j--) {
        const run = r.cells.slice(i, j + 1);
        if (run.some((c, k) => k && c.x0 - run[k - 1].x1 > 4 * r.h) || run.slice(0, -1).some((c) => known(c.s) || /\d/.test(c.s))) continue;
        const words = run.map((c) => c.s).join(" ").split(/\s+/), first = run.slice(0, -1).map((c) => c.s).join(" ").split(/\s+/).length;
        // (the label ends in the last cell or is its start: more words than the cells before it hold)
        const n = [6, 5, 4, 3, 2].find((k) => k > first - 1 && k <= words.length && ALL.some((re) => fits(re!, words.slice(0, k).join(" "))));
        if (!n || n < first) continue;
        // (with the rest of its run, the value the line spreads after it the same way)
        while (j + 1 < r.cells.length && r.cells[j + 1].x0 - r.cells[j].x1 <= 4 * r.h && !known(r.cells[j + 1].s)) { j++; run.push(r.cells[j]); words.push(...r.cells[j].s.split(/\s+/)); }
        r.cells.splice(i, j - i + 1, { s: words.join(" "), x0: run[0].x0, x1: run[run.length - 1].x1, c: Math.min(...run.map((c) => c.c)), ws: run.flatMap((c) => c.ws ?? []) });
        break;
      }
    }
  }
  return rows;
}

function joinBrokenLabels(rows: Row[]): Row[] {
  for (let i = 0; i + 1 < rows.length; i++) {
    const r = rows[i], n = rows[i + 1];
    // (never a table's headings, which stack over lines as they are: "Gross" over "kg" is the table's to read)
    if (n.page !== r.page || Math.abs(r.y - n.y) > 1.6 * Math.max(r.h, n.h) || r.cells.filter((c) => column(c.s)).length >= 2) continue;
    // (nor a title over a row of headings: "Number" under a title heads its column, it doesn't end the title)
    if (n.cells.filter((x) => labelish(x.s) || ALL.some((re) => fits(re!, x.s))).length >= 2) continue;
    for (const c of r.cells) {
      // a label whose explanation in brackets the box broke, "Получатель (наименование, адрес, страна) / Consignee (name,
      // address," over "country)": the words that close it are its own, never the box's value (simulated runs, 29
      // November: a CMR's consignee read as "country)")
      if ((c.s.match(/\(/g) ?? []).length > (c.s.match(/\)/g) ?? []).length && labelish(c.s)) {
        // (or its last words in small letters, the bracket lost off a scan: "count" for "country)")
        const end = n.cells.find((x) => Math.abs(x.x0 - c.x0) < 2 * r.h && (/^[^()\d]{1,40}\)[.:]?$/.test(x.s.trim()) || (/^\p{Ll}[\p{Ll}\s,]{0,30}[.:)]?$/u.test(x.s.trim()) && x.s.trim().split(/\s+/).length <= 3)));
        if (end) { c.s = `${c.s} ${end.s}`; c.x1 = Math.max(c.x1, end.x1); n.cells = n.cells.filter((x) => x !== end); continue; }
      }
      if (labelish(c.s) || /\d/.test(c.s.replace(BOX_NO, "")) || column(c.s)) continue;
      const u = n.cells.find((x) => Math.abs(x.x0 - c.x0) < 4 && x.x1 <= (r.cells.find((y) => y.x0 > c.x1)?.x0 ?? Infinity));
      if (!u || /\d/.test(u.s)) continue;
      const joined = `${c.s} ${u.s}`;
      if (!labelish(joined) || !ALL.some((re) => fits(re!, joined)) || column(joined)) continue;
      c.s = joined; c.x1 = Math.max(c.x1, u.x1);
      n.cells = n.cells.filter((x) => x !== u);
    }
  }
  return rows.filter((r) => r.cells.length);
}

/** a Russian or EAEU company's name, its legal form first and the name in quotes: "ООО «Горизонт Трейд»" */
const RU_FORM = /^(?:ООО|АО|ПАО|ЗАО|ОАО|НАО|ИП|ТОО|ОДО)\s*«/u;
/** a company's name as a line gives it with its numbers and its address after: "ООО «Горизонт Трейд», ИНН 7802345673,
 * Санкт-Петербург" is "ООО «Горизонт Трейд»" */
/** a company's name as its legal form and its name in quotes, which end it: «…», "…" or „…“ */
const QUOTED_NAME = /^((?:ООО|АО|ПАО|ЗАО|ОАО|НАО|ИП|ТОО|ОДО|ОсОО|LLC|JSC|OOO|LTD|Ltd\.?)\s*(?:«[^»]+»|"[^"]+"|„[^“”]+[“”]))/u;
export const companyNameOf = (s: string) => {
  // (its quoted name in straight quotes too, the address run on after it with no space, 'LLC "VOLGATEKS"443001, Russia':
  // the real shipments' run, 1 January 2027)
  const quoted = QUOTED_NAME.exec(s.trim());
  if (quoted) return quoted[1];
  // (a name in full, its legal form in words, "Общество с ограниченной ответственностью «Центр сертификации
  // «Стандарт-Тест». Место нахождения: …": up to where its address, its numbers or its next sentence begins, never at an
  // abbreviation's full stop, "г. Бурса")
  return s.replace(/[.,;]?\s+(?:место нахождения|адрес|юридический адрес|почтовый адрес|ИНН|ОГРН|ОГРНИП|КПП|ОКПО|INN|OGRN|телефон|тел\.|e-?mail|адрес электронной почты|\d{6},)[\s\S]*$/iu, "")
    .replace(/(?<!(?:^|\s)(?:г|ул|им|обл|д|пос|пр|р|с|ст|наб|пер|корп|стр|пом|кв|т))\.\s+(?=\p{Lu})[\s\S]*$/u, "").replace(/[,;.]\s*$/, "").trim();
};
/** a name in its legal form, abbreviated ("ООО «…»") or in words ("Общество с ограниченной ответственностью «…»") */
const LEGAL_FORM = /^(?:(?:ООО|АО|ПАО|ЗАО|ОАО|НАО|ИП|ТОО|ОДО|ОсОО)\s*«|общество с ограниченной ответственностью|(?:публичное |непубличное |закрытое |открытое )?акционерное общество|(?:федеральное |государственное |муниципальное )+(?:бюджетное |автономное |казенное )?учреждение|индивидуальный предприниматель)/iu;
/** a certification body's accreditation after its name ("…, RA.RU.11АБ10", "аттестат аккредитации № RA.RU.10АЯ46"): its
 * entry in the register of accredited persons, not part of its name */
const ACCREDITATION = /,?\s*(?:(?:уникальный номер записи об аккредитации|аттестат аккредитации|accreditation)[^,]*?)?(?:№\s*)?RA\.RU\.[\p{L}\d.]+\s*$/iu;
/** A declaration of conformity's applicant registered in the EAEU, by its label ("Заявитель"): the form's issuer on a
 * declaration, which the applicant registers itself (Решение Совета ЕЭК № 44 of 2017), never the union heading the page. */
const APPLICANT = /^(заявитель|applicant|declarant)$/;
export function applicantIn(lines: TextLine[]): Found | undefined {
  const rows = joinBrokenLabels(joinSpreadLabels(lines.map((l) => ({ page: l.page, y: l.y, h: Math.max(...l.words.map((w) => w.h)), cells: cellsOf(l), text: l.text }))));
  for (const f of everyLabeled(rows, APPLICANT, true)) { const name = companyNameOf(f.s); if (/\p{L}{3}/u.test(name)) return { ...f, s: name }; }
  return undefined;
}

export function readRows(kind: EntryKind, lines: TextLine[], numberLabel = NUMBER[kind], extra: Scalar[] = [], delivery = false): Reading {
  const rows: Row[] = joinBrokenLabels(joinSpreadLabels(lines.map((l) => ({ page: l.page, y: l.y, h: Math.max(...l.words.map((w) => w.h)), cells: cellsOf(l), text: l.text }))));
  const text = lines.map((l) => l.text).join("\n");
  const r: Reading = {};
  const put = (k: Scalar, v: unknown, way: Way, conf: number) => { if (v !== undefined && v !== "" && !(k in r)) (r as Record<string, ReadValue>)[k] = rv(v, Math.min(WAY[way], conf)); };

  // a transfer printed as its SWIFT message (an MT103: the importer's bank's confirmation of an advance): the sender's
  // reference (:20:), the value date, currency and amount (:32A:, "261105EUR13000,00") and the beneficiary's account
  // (:59:, after its slash), which the transfer check compares with the proforma's
  const mt = extra.includes("payAccount") ? swiftMessage(lines.map((l) => l.text), ["20", "32A"]) ?? swiftMessage(swiftColumns(rows), ["20", "32A"]) : undefined;
  if (mt) {
    // (the reference: its first word with a figure, never a word of the field's name left before it)
    // (as sure as the OCR read its line; and in Cyrillic, which SWIFT can't carry, misread: "ЗЕТТLЕ-2" off a photo for
    // "SETTLE-2", simulated runs, 29 November)
    const ref = (mt.get("20") ?? "").split(/\s+/).find((w) => /\d/.test(w)), line20 = lines.find((l) => swiftTag(l.text)?.[1] === "20");
    put("number", ref, "box", Math.min(ref && /\p{Script=Cyrillic}/u.test(ref) ? 0.5 : 1, ...(line20?.words.filter((w) => /[\p{L}\d]/u.test(w.s)).map((w) => w.c ?? 1) ?? [])));
    // (the date, currency and amount wherever in the field, after what's left of its name: "amount 261113USD1150000,00")
    const v = /(\d{6})([A-Z]{3})([\d.,]+)/.exec(mt.get("32A")?.replace(/\s+/g, "") ?? "");
    if (v && CURRENCIES.has(v[2])) {
      put("date", swiftDate(v[1]), "box", 1); put("currency", v[2], "box", 1);
      const amount = Number(v[3].replace(/\./g, "").replace(",", "."));
      if (Number.isFinite(amount)) put("total", amount, "box", 1);
    }
    // (the account on the field's first line that is one: a print's box may hold the field's name above it)
    const acct = (mt.get("59") ?? mt.get("59A") ?? "").split("\n").map((x) => /^\/?([A-Z]{2}\d{2}[A-Z0-9]{10,30}|\d{6,30})$/.exec(x.replace(/\s+/g, ""))).find(Boolean);
    if (acct) put("payAccount", acct[1], "box", /^[A-Z]{2}\d{2}/.test(acct[1]) && !validIban(acct[1]) ? 0.5 : 1);
  }
  // a credit printed as its SWIFT message: its fields by their tags, before any label is looked for (each tag says
  // which field it is; the documents and the bank it is available with are its own words, for the bank to check)
  const swLines = kind === "credit" ? swiftFields(lines.map((l) => l.text)) : undefined;
  const swTable = kind === "credit" && !swLines ? swiftTable(rows) : undefined;
  const sw = swLines ?? (swTable ? swiftFields(swTable.texts) : undefined);
  if (sw) {
    const at = (t: string) => sw.get(t);
    // (each field as sure as its lines were read: a scan's or a photo's OCR says how sure it is of each word; and SWIFT's
    // character set has no Cyrillic, so a field read with it is misread, "ис-2" off a photo for "LC-2": simulated runs,
    // 29 November)
    const sureOf = new Map<string, number>();
    if (swLines) { let tag: string | undefined; for (const l of lines) { const m = swiftTag(l.text); if (m) tag = m[1].toUpperCase(); if (tag) sureOf.set(tag, Math.min(sureOf.get(tag) ?? 1, ...l.words.filter((w) => /[\p{L}\d]/u.test(w.s)).map((w) => w.c ?? 1))); } }
    else for (const [k, v] of swTable?.sure ?? []) sureOf.set(k, v);
    const field = (k: Scalar, v: unknown, tags: string[], conf = 1) => {
      const tag = tags.find((t) => sw.has(t));
      put(k, v, "box", Math.min(conf, tag ? sureOf.get(tag) ?? 1 : 1, typeof v === "string" && /\p{Script=Cyrillic}/u.test(v) ? 0.5 : 1));
    };
    field("number", at("20")?.split(/\s+/)[0], ["20"]);
    // the date it was issued, or an amendment's own date (:30:); its expiry, or an amendment's new one (:31E:)
    field("date", fieldDate(at("30")) ?? fieldDate(at("31C")), ["30", "31C"]);
    field("validUntil", fieldDate(at("31E")) ?? fieldDate(at("31D")), ["31E", "31D"]);
    field("latestShipment", fieldDate(at("44C")), ["44C"]);
    // its amount, in the credit's own message (an amendment states only an increase or a decrease: 32B, 33B)
    const amt = at("26E") ? undefined : /^([A-Z]{3})\s*([\d.,]+)/.exec(at("32B") ?? "");
    if (amt && CURRENCIES.has(amt[1])) { field("currency", amt[1], ["32B"]); field("total", amountIn(amt[2]), ["32B"]); }
    // (what an OCR leaves of the field's name before it, "... By ...", is no part of it)
    const avail = (at("41A") ?? at("41D"))?.split(/\n|\bby (?:negotiation|payment|acceptance|def(?:erred)? payment|mixed p(?:ay)?me?nt)\b/i)[0].replace(/^(?:[\s.…,]*(?:with|by)\b)+[\s.…,]*/i, "").replace(/^[\s.…,]+/, "").trim();
    if (avail) field("availableWith", /^any bank\b/i.test(avail) ? "Any bank" : avail.replace(/[\s,;]+$/, ""), ["41A", "41D"], 0.9);
    // (field 40E as its code, the form's choice: a credit that also names eUCP for its electronic records is under eUCP; the
    // field's own words beside the code, "UCP latest version (UCP 600), eUCP latest version for the electronic records", are
    // no value the form takes: manual run RA-129)
    const r40e = at("40E")?.toUpperCase();
    field("rules", !r40e ? undefined : /\bEUCP/.test(r40e) ? "EUCP LATEST VERSION" : /\bUCP/.test(r40e) ? "UCP LATEST VERSION" : /^\s*OTHR\b/.test(r40e) ? "OTHR" : undefined, ["40E"]);
    // how it is honoured (UCP 600 Art. 6 b: field 41a's manner), the term of a deferred or accepted one (42P, 42C: "90 DAYS
    // AFTER B/L DATE", "AT SIGHT") and a transferable one (40A, Art. 38)
    const by = /\bby\s+(negotiation|payment|acceptance|def(?:erred)?\s+payment|mixed\s+p(?:ay)?me?nt)\b/i.exec(`${at("41A") ?? at("41D") ?? ""}`.replace(/\s+/g, " "))?.[1].toLowerCase();
    field("availableBy", by && (by.startsWith("def") ? "deferred" : by.startsWith("mixed") ? "mixed" : by), ["41A", "41D"], 0.9);
    const term = (at("42P") ?? at("42C") ?? "").replace(/\s+/g, " ").toUpperCase(), n = /(\d{1,3})\s*DAYS?\b/.exec(term);
    if (n || /\bAT SIGHT\b/.test(term)) {
      field("tenorDays", n ? Number(n[1]) : 0, ["42P", "42C"], 0.9);
      field("tenorFrom", /\b(?:B\/?L|BILL OF LADING|SHIPMENT|SHIPPING|TRANSPORT DOCUMENT|WAYBILL|AWB|CMR|CONSIGNMENT NOTE)\b/.test(term) ? "bl" : /\bINVOICE\b/.test(term) ? "invoice" : /\bPRESENT/.test(term) ? "presentation" : /\bSIGHT\b/.test(term) ? "sight" : undefined, ["42P", "42C"], 0.9);
    }
    if (/\bTRANSFERABLE\b/i.test(at("40A") ?? "") && !/\bNON[\s-]?TRANSFERABLE\b/i.test(at("40A") ?? "")) field("transferable", true, ["40A"]);
    // the bank that issued it: the message's sender, as its print heads it ("Sender: PJSC SEVERNY BANK  Receiver: …"),
    // never the message's title (simulated runs, 29 November: "MT 700 ISSUE OF A DOCUMENTARY CREDIT" read as its issuer)
    const sender = lines.slice(0, 8).map((l) => /\bsender\s*:\s*(.+?)(?:\s+receiver\s*:.*)?$/i.exec(l.text.replace(/\t/g, " "))?.[1].trim()).find((x) => x && /\p{L}{3}/u.test(x));
    if (sender && !/^[A-Z0-9]{8}(?:[A-Z0-9]{3})?$/.test(sender)) put("issuingBody", sender, "box", 0.9);
    field("amendment", /^\d{1,3}\b/.exec(at("26E")?.trim() ?? "")?.[0], ["26E"]);
    // the days to present in (:48:), partial shipments (:43P:: allowed, or not allowed or prohibited; conditional is the
    // bank's to read) and the tolerance on the amount (:39A:, the same either way, as the form asks it)
    // ("21 DAYS AFTER …", or as the field is written since 2018, the days alone: "21", "21/FROM THE DATE OF SHIPMENT")
    // (or as a bank's own print words it, "Within 21 days after the date of shipment")
    const days = /^\s*(?:within\s+)?(\d{1,3})(?:\s*DAYS?\b|\s*\/|\s*(?:\n|$))/i.exec(at("48") ?? "");
    if (days) field("presentationDays", Number(days[1]), ["48"]);
    const p43 = at("43P")?.split("\n")[0].trim().toUpperCase();
    if (p43) field("partials", /^(NOT ALLOWED|PROHIBITED)\b/.test(p43) ? "not allowed" : /^ALLOWED\b/.test(p43) ? "allowed" : undefined, ["43P"]);
    const tol = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/.exec(at("39A") ?? "");
    if (tol && +tol[1] === +tol[2] && +tol[1] > 0) field("tolerance", +tol[1], ["39A"]);
    // (each document its own item, as the clause numbers them or marks them "+"; a line it wrapped runs on)
    const docs = at("46A")?.split("\n").map((x) => x.trim()).filter(Boolean)
      // ("+SIGNED COMMERCIAL INVOICE": SWIFT's "+" needs no space after it; a "-" does, a hyphen being part of a word)
      .reduce<string[]>((all, x) => (all.length && !/^(\d{1,2}[.)]\s|\+\s?(?=\S)|-\s)/.test(x) ? [...all.slice(0, -1), `${all[all.length - 1]} ${x}`] : [...all, x]), []);
    if (docs?.length) field("calls", docs.join("; "), ["46A"], 0.9);
    // who the transport document is made out to, as the clause words it (ISBP 821 E5, E6): to the order of, or consigned
    // to, the issuing bank (by that name, or by its own name: a bank's), or the applicant (by that name, or as :50: names
    // it). Read with less than full confidence, so the sender confirms it
    const made = docs?.join(" ").toUpperCase().replace(/\s+/g, " ") ?? "", applicant = at("50")?.split("\n")[0].trim().toUpperCase();
    const end = String.raw`(?=\s+(?:MARKED|NOTIFY|NOTIFYING|SHOWING|AND|FREIGHT|INDICATING|BLANK|ENDORSED)\b|[,;.]|$)`;
    const orderOf = new RegExp(String.raw`\bTO (?:THE )?ORDER OF (?:THE )?(.+?)${end}`).exec(made)?.[1];
    const consigned = new RegExp(String.raw`\b(?:CONSIGNED|MADE OUT) TO (?!(?:THE )?ORDER\b)(?:THE )?(.+?)${end}`).exec(made)?.[1];
    const whom = (t?: string) => (!t ? undefined : /^(?:THE )?SHIPPERS?\b/.test(t) ? "shipper" as const : /\bAPPLICANT\b/.test(t) || (!!applicant && applicant.length > 3 && t.startsWith(applicant.slice(0, 16))) ? "applicant" as const
      : /\b(?:ISSUING|OPENING) BANK\b|\bISSUER\b|\bOURSELVES\b|^US$|\bBANK\b|\bBANCO\b|\bBANQUE\b/.test(t) ? "bank" as const : undefined);
    const o = whom(orderOf), c = whom(consigned), plain = /\b(?:ISSUING|OPENING) BANK\b|\bAPPLICANT\b/.test(orderOf ?? consigned ?? "");
    // (to the shipper's order, or plainly "to order", the shipper endorsing it on: in blank or to the bank, ISBP 821 E5)
    const toOrder = !orderOf && new RegExp(String.raw`\b(?:MADE OUT |ISSUED |CONSIGNED )?TO ORDER${end}`).test(made);
    put("consigneeAsked", o === "bank" ? "order_issuing_bank" : o === "shipper" || toOrder ? "order_shipper" : o === "applicant" || c === "applicant" ? "applicant" : c === "bank" ? "issuing_bank" : undefined, "prose", plain || o === "shipper" ? 0.9 : 0.8);
  }

  // a reference (or its first word, when the value runs on: "562044387 du 02 Juillet 2015")
  const refOrFirst = (x: string) => reference(x) || (/\d/.test(x.split(/\s+/)[0]) && reference(x.split(/\s+/)[0]));
  // (a label that says what the number is, "Регистрационный номер декларации о соответствии:", before a bare sign the
  // text uses for every paper it cites, "Протокола испытаний № 7807/31")
  const found = [...everyLabeled(rows, numberLabel, false, refOrFirst)];
  let no = found.find((f) => key((f.label ?? "").replace(BOX_NO, "")).split(/\s+/).filter((w) => !/^(no|n|nr|number|номер)$/.test(w)).length >= 1) ?? found[0];
  if (no && !reference(no.s)) no = { ...no, s: no.s.split(/\s+/)[0] };
  // "Invoice INV/2023/03/0008": the document's own title with its reference, the whole of one cell
  if (!no && kind === "invoice") {
    const c = rows.slice(0, 15).flatMap((x) => x.cells).find((x) => /^(?:commercial |tax |proforma )?invoice\s+[A-Z0-9]*\d[\w/.-]*$/i.test(x.s));
    if (c) no = { s: c.s.replace(/^(?:commercial |tax |proforma )?invoice\s+/i, ""), conf: Math.min(0.85, c.c), way: "place" };
  }
  // "COMMERCIAL INVOICE    No. NTS-INV-2026-0001 · 22 Oct 2026": the number beside the document's title, its date after it
  if (!no && kind === "invoice") {
    const title = rows.slice(0, 4).find((x) => x.cells.some((c) => /^(commercial |tax |export |proforma |pro forma )?invoice$/i.test(c.s.trim())));
    const c = title?.cells.find((x) => /^(?:(?:no|nr)[.:#\s]|#)\s*[:#]?\s*[A-Z0-9][\w/.-]*\d/i.test(x.s.trim()));
    if (c) no = { s: c.s.trim().replace(/^(?:(?:no|nr)\.?\s*[:#]?|#)\s*/i, "").split(/\s+/)[0], conf: Math.min(0.85, c.c), way: "place" };
  }
  // "No. / №" over "KFI-PI-26-1182": a bilingual invoice's (or packing list's, insurance certificate's, freight invoice's) head box gives its number under the bare sign in both
  // languages; read there only (its first rows), and only a reference of letters and figures joined by a hyphen or a
  // slash, one word, never a goods line's "№ 1" (manual runs 05 and 11, F64) nor an address's door, "NO: 38 ÜSKÜDAR/
  // İZMİR" (the real shipments' run, 1 January 2027)
  if (!no && (kind === "invoice" || kind === "packing" || kind === "charges")) {
    const f = labeled(rows.slice(0, 12), /^(no|nr|№)\.?$/i, false, (x) => !/\s/.test(x.trim()) && /\p{L}/u.test(x) && /\d/.test(x) && /[-/]/.test(x) && reference(x));
    if (f) no = { ...f, conf: Math.min(0.85, f.conf), way: "place" };
  }
  // "NO: EXP2026000000042" alone in a cell at the head of an invoice (a Turkish exporter's): the bare sign, a reference with
  // letters and figures; its first rows only, where an address's "NO: 12" has its words before the sign
  if (!no && (kind === "invoice" || kind === "packing")) {
    const c = rows.slice(0, 6).flatMap((x) => x.cells).find((x) => { const v = /^(?:no|nr|№)\s*[:：]\s*(\S+)$/i.exec(x.s.trim())?.[1]; return !!v && /\p{L}/u.test(v) && /\d/.test(v) && reference(v); });
    if (c) no = { s: c.s.trim().replace(/^(?:no|nr|№)\s*[:：]\s*/i, ""), conf: Math.min(0.85, c.c), way: "place" };
  }
  // one wrapped before its first figure ("TRANSFORMERS-COO-" over "26-1"): no reference until the line under it joins
  // it, one word with no space in it
  if (!no) {
    const on = labeled(rows, numberLabel, true, (x) => !/\s/.test(x.trim()) && /\p{L}[-/]/u.test(x) && reference(x));
    if (on) no = { ...on, conf: Math.min(0.85, on.conf), way: "runOn" };
  }
  // a reference the line wrapped at a hyphen or a slash runs on to the line under it
  if (no && /[-/]$/.test(no.s.trim())) {
    const on = labeled(rows, numberLabel, true, refOrFirst);
    if (on?.s.startsWith(no.s)) no = { ...no, s: no.s + on.s.slice(no.s.length).split(/\s+/)[0], way: "runOn" };
  }
  // "# BLR-0982590", "No. 30136": the reference without the sign printed before it
  // "No. 123", "Nr: 5", "#123" lose their sign; a number that only starts with those letters ("NRT-CMR-26-55120") keeps them
  // an air waybill's own number at its head, its prefix and serial, the serial's last figure checking it (IATA): before
  // any reference a box labels ("HAWB 27357", the forwarder's)
  if (kind === "transport") {
    const head = rows.slice(0, 3).filter((x) => !/\b(tel|phone|fax|тел)\b/i.test(x.text)).map((x) => x.text).join("\n");
    const m = [...head.matchAll(/(?<![\d+])(\d{3})-(\d{4})\s?(\d{4})(?!\d)/g)].find((x) => awbOk(x[2] + x[3]));
    if (m && (!no || !/^\d{3}-?\d{4}\s?\d{4}$/.test(no.s.trim()))) no = { s: `${m[1]}-${m[2]}${m[3]}`, conf: 0.95, way: "checked" };
  }
  // a packing list with no number of its own, only its invoice's ("INVOICE NO.: GU2026252", as Chinese suppliers print
  // it): that is its reference, for the sender to confirm
  if (!no && kind === "packing") { const inv = labeled(rows, NUMBER.invoice, false, refOrFirst); if (inv) no = { ...inv, conf: Math.min(0.85, inv.conf) }; }
  // "CMR" over "№ 2835201": a consignment note's own number under its title, the sign alone before it (the CMR form
  // prints no label for it)
  if (!no && kind === "transport") {
    const top = rows.slice(0, 12), title = top.findIndex((x) => x.cells.some((c) => /(^|\s)(cmr|смр)$|товарно-транспортная|накладная$|consignment note|waybill|bill of lading/i.test(c.s.trim())));
    // (the sign as a Turkish or English blank prints it, "No : 731504-2", "N° 5512", "CMR No: 731504-5": a colon or a
    // scan's semicolon after it, a degree sign in it)
    const SIGN = /^(?:cmr\s+)?(?:№|n[°º]|no\.?|nr\.?)\s*[:.;]?\s*/i;
    const c = title < 0 ? undefined : top.slice(title, title + 6).flatMap((x) => x.cells).find((x) => SIGN.test(x.s.trim()) && /^[A-Z0-9][\w/‘’'-]*\d[\w/‘’'-]*$/i.test(x.s.trim().replace(SIGN, "")));
    if (c) no = { s: c.s.trim().replace(SIGN, ""), conf: Math.min(0.85, c.c), way: "place" };
    // (or the sign alone in its cell, the number in the next: "№:" then "731504-5")
    const alone = c || title < 0 ? undefined : top.slice(title, title + 6).map((x) => x.cells.findIndex((y) => /^(?:cmr\s+)?(?:№|n[°º]|no\.?|nr\.?)\s*[:.;]?$/i.test(y.s.trim())) >= 0 ? x : undefined).find(Boolean);
    const after = alone && alone.cells[alone.cells.findIndex((y) => /^(?:cmr\s+)?(?:№|n[°º]|no\.?|nr\.?)\s*[:.;]?$/i.test(y.s.trim())) + 1];
    if (!no && after && /^[A-Z0-9][\w/‘’'-]*\d[\w/‘’'-]*$/i.test(after.s.trim()) && !/^\d{1,2}[./]\d{1,2}[./]\d{2,4}$/.test(after.s.trim())) no = { s: after.s.trim(), conf: Math.min(0.85, after.c), way: "place" };
    // (or beside it on its line, the blank printing no sign: "CMR" then "2415", the Russian-German blank's; the real
    // shipments' run, 1 January 2027)
    const at = title < 0 ? undefined : top[title].cells.findIndex((x) => /(^|\s)(cmr|смр)$/i.test(x.s.trim()));
    const by = at !== undefined && at >= 0 ? top[title].cells[at + 1] : undefined;
    if (!no && by && /^[A-Z0-9][\w/-]*\d[\w/-]*$/i.test(by.s.trim()) && !/^\d{1,2}[./]\d{1,2}[./]\d{2,4}$/.test(by.s.trim())) no = { s: by.s.trim(), conf: Math.min(0.85, by.c), way: "place" };
  }
  if (no) {
    // ("№ 12/26 от 05.10.2026", "No. 15 dated 05.10.2026": the number ends where its date begins)
    const v0 = no.s.split(/\s{2,}|\t/)[0].replace(/^(?:#|n[°º]|(?:no|nr)\.|(?:no|nr)(?=[\s:]))\s*[:.]?\s*/i, "").replace(/\s+(?:от|dated|of)\s+[«"]?\d{1,2}\b.*$/iu, "").trim();
    // (a quote between two of its characters is a scan's hyphen, "731504‘2" for "731504-2": no reference holds a
    // quote; read so, the sender checks it)
    const quoted = /[\p{L}\d][‘’'`´][\p{L}\d]/u.test(v0), v = v0.replace(/(?<=[\p{L}\d])[‘’'`´](?=[\p{L}\d])/gu, "-");
    if (quoted) no = { ...no, conf: Math.min(0.85, no.conf) };
    // (an EAEU certificate's or declaration's number in the register's own letters, its figures marked where a letter stood)
    const eaeu = eaeuNumber(v);
    // (a space between two figures inside a reference, "26C4146A7 154/00673", is a scan's split word as often as the
    // number's own: the sender checks it; an air waybill's and an EAEU number's spaces are their formats')
    const split = !eaeu && no.way !== "checked" && /\d\s+\d/.test(v);
    // (a date alone is never a document's number: the date box beside the number's label, read for it, as a vehicle's
    // registration certificate prints its registration day there; the real shipments' run, 1 January 2027)
    if (!/^\d{1,2}[./-]\d{1,2}[./-](?:\d{2}|\d{4})$/.test(v)) put("number", eaeu?.s ?? v, no.way, eaeu?.guessed || split ? Math.min(0.85, no.conf) : no.conf);
    // a customs declaration's registration number holds the day it was registered (box A: office/DDMMYY/number)
    const dt = DT_NO.exec(v)?.[0].split("/")[1];
    const day = dt && `20${dt.slice(4, 6)}-${dt.slice(2, 4)}-${dt.slice(0, 2)}`;
    if (day && !Number.isNaN(Date.parse(day))) put("date", day, "checked", Math.min(0.95, no.conf));
  }
  // a certificate dated where it says it was issued: the "Date" beside or under its "Place of issue", never a treatment's
  // or an inspection's date higher up (an IPPC phytosanitary certificate's section III dates its fumigation)
  const issuedAt = rows.findIndex((x) => x.cells.some((c) => /^(place of issue|место выдачи)\s*[:：]?/i.test(c.s.trim())));
  if (issuedAt >= 0) { const d0 = labeled(rows.slice(issuedAt, issuedAt + 3), LABEL.date!, false, (x) => !!dateIn(x)), dd = d0 && dateIn(d0.s); if (dd) put("date", dd.s, d0!.way, Math.min(dd.conf, d0!.conf)); }
  // a bank's copy of a transfer (an MT103) is dated by its value date, the day the money moved
  const transfer = extra.includes("payAccount");
  // an EAEU certificate's term as its form words it (Решение Коллегии ЕЭК № 293), "СРОК ДЕЙСТВИЯ С 01.09.2026 ПО
  // 31.08.2031 ВКЛЮЧИТЕЛЬНО": from the day it was registered, its date, to its last; a declaration's, "действительна с
  // даты регистрации по 05.10.2031 включительно", its last day only (its registration date is printed on its own)
  if (kind === "certificate") {
    const flat = text.replace(/\s+/g, " "), D = "(\\d{1,2}\\.\\d{1,2}\\.\\d{4})";
    // (a scan's "С" read by both models, side by side: "С C 01.09.2026"; "ПО" in Latin twins, "NO")
    const term = new RegExp(`(?:срок действия|действител\\p{L}*|period of validity|valid)\\s*:?\\s*(?:[сc]|from)(?:\\s*[сc])?\\s+(?:${D}|даты (?:регистрации|выдачи))(?:\\s*г\\.)?\\s*(?:по|no|to|until|till)\\s+${D}`, "iu").exec(flat);
    const from = term?.[1] ? dateIn(term[1]) : undefined, till = term && dateIn(term[2]);
    if (till) put("validUntil", till.s, "box", 0.95);
    if (from) put("date", from.s, "box", 0.95);
  }
  // a certificate of origin is dated where it is certified: its certification box's date, before any other date it
  // prints (the exporter's declaration, the invoice's)
  if (kind === "origin") { const c = certification(rows)?.date; if (c) put("date", c.s, "place", Math.min(0.85, c.conf)); }
  // a consignment note dated where it was made out, its box 21 "Составлена в … Дата / Established in … on", whatever a
  // scan made of its labels ("Istanbul ata / on: 30.09.2026")
  if (kind === "transport") {
    // (the blank's own spelling, "Establised in", and its place and day on the line under the label)
    const m = /(?:составлена в|establi\w* in)\b(?:[^\n]{0,80}?|[^\n]*\n(?:[^\n]{0,20}\n)?[^\n]{0,60}?)(\d{1,2}[./]\d{1,2}[./]\d{4})/iu.exec(text), d = m && dateIn(m[1]);
    if (d) put("date", d.s, "box", Math.min(0.9, d.conf, sureOf(rows, m![0].slice(0, 30))));
  }
  // ("№ 12 от 05.10.2026" dates the document at its head; lower down "от" dates the papers its text cites: a test report's
  // "Протокола испытаний № 7807/31 от 17.08.2026" is not the declaration's date)
  const date = (transfer ? labeled(rows, /^(value date|date of value)$/, false, (x) => !!dateIn(x)) : undefined) ?? labeled(rows, LABEL.date!, false, (x) => !!dateIn(x))
    ?? labeled(rows.slice(0, 8), /^от$/, false, (x) => !!dateIn(x));
  const d = date && dateIn(date.s);
  if (d) put("date", d.s, date!.way, Math.min(d.conf, date!.conf));
  else {
    // a certificate of origin is dated where it is certified: its certification box's date
    const certified = kind === "origin" ? certification(rows)?.date : undefined;
    // "Facture n° 562044387 du 02 Juillet 2015": the first date at the head of the first page, for the sender to check
    // (not the line a validity is read from: "Valid until 30.11.2031" is the term, never the day the document was made)
    const top = certified ? undefined : rows.slice(0, 12).filter((x) => !/\b(?:valid(?: for [^.;:\n]{1,40}?)? (?:until|to|through|thru)|expires|expiry|valid thru)\b|действител|срок действия|действует (?:до|по)/i.test(x.text)).map((x) => dateIn(x.text)).find(Boolean);
    // else the place and day it was signed, alone on a line under its signature ("Russia, 16 Nov 2026"): a delivery
    // order or a letter dated nowhere else (manual run 5, M71)
    const signed = certified || top ? undefined : [...rows].reverse().map((x) => x.text.trim())
      .filter((t) => t.length <= 48 && /^\p{Lu}[\p{L} .'()-]{1,30},\s*\S/u.test(t)).map((t) => dateIn(t)).find(Boolean);
    if (certified) put("date", certified.s, "place", Math.min(0.85, certified.conf));
    else if (top) put("date", top.s, "place", Math.min(0.7, top.conf));
    else if (signed) put("date", signed.s, "place", Math.min(0.7, signed.conf));
  }

  const asked = (k: Scalar) => FIELDS[kind].includes(k) || extra.includes(k);
  if (asked("currency")) {
    const c = labeled(rows, LABEL.currency!);
    // a code that is one is sure, unless the OCR wasn't sure it read it
    if (c && CURRENCIES.has(c.s.trim().toUpperCase())) put("currency", c.s.trim().toUpperCase(), c.way, c.conf >= 0.92 ? 1 : c.conf);
    else if (c && currencyNamed(c.s)) put("currency", currencyNamed(c.s)!, c.way, Math.min(0.95, c.conf));
    else {
      // the code the amounts are in, by how often it is printed
      const seen = [...text.matchAll(/\b([A-Z]{3})\b/g)].map((m) => m[1]).filter((x) => CURRENCIES.has(x) && !/^(THE|AND|FOR|ALL)$/.test(x));
      const top = [...new Set(seen)].sort((a, b) => seen.filter((x) => x === b).length - seen.filter((x) => x === a).length)[0];
      if (top) put("currency", top, "prose", 0.85);
      else {
        // by the sign printed with the amounts: "$" alone could be any dollar, so it is for the sender to check
        const SIGNS: [RegExp, string, number][] = [[/₽|(?<!\p{L})руб\./gu, "RUB", 0.95], [/€/g, "EUR", 0.95], [/£/g, "GBP", 0.9], [/₹|\bRs\.?(?=\s?\d)/g, "INR", 0.85], [/\bK\.?D\.?(?=\s?\d)|د\.ك/g, "KWD", 0.85],
          [/\bDhs?\.?(?=\s?\d)|د\.إ/g, "AED", 0.8], [/\bSR(?=\s?\d)|ر\.س/g, "SAR", 0.8], [/\$/g, "USD", 0.6]];
        const sign = SIGNS.map(([re, code, conf]) => ({ code, conf, n: (text.match(re) ?? []).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)[0];
        // or by its name beside the amounts ("المبلغ (ريال سعودي)"), the one printed most
        const named = CURRENCY_NAMES.map(([re, code]) => ({ code, n: (text.match(new RegExp(re.source, "giu")) ?? []).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)[0];
        if (sign) put("currency", sign.code, "prose", sign.conf);
        else if (named) put("currency", named.code, "prose", 0.85);
      }
    }
  }
  if (asked("incoterm")) {
    // (a rule read without its place, which Incoterms 2020 names with it, is for the sender to complete)
    const lab = labeled(rows, LABEL.incoterm!, true), m = lab && INCOTERMS.exec(lab.s);
    // (a place its box broke before its bracket, "DAP Pogranichny rail crossing" over "(Grodekovo)", takes it; the rules'
    // edition in brackets, "(Incoterms 2020)", is no part of it: simulated runs, 29 November)
    let place = m ? placeOf(m[2]) : "";
    if (m && place && !place.includes("(")) {
      const i = rows.findIndex((x) => x.cells.some((c) => c.s.includes(lab!.s.trim()))), c = rows[i]?.cells.find((x) => x.s.includes(lab!.s.trim())), nx = rows[i + 1];
      const tail = c && nx && nx.page === rows[i].page && Math.abs(rows[i].y - nx.y) < 1.8 * rows[i].h
        ? nx.cells.find((x) => x.x0 >= c.x0 - 4 && x.x0 < c.x1 && /^\([^()]{2,40}\)$/.test(x.s.trim()) && !/incoterms|инкотермс/iu.test(x.s)) : undefined;
      if (tail) place = `${place} ${tail.s.trim()}`;
    }
    if (m) put("incoterm", `${m[1]}${place ? ` ${place}` : ""}`, lab!.way, Math.min(place ? 0.95 : 0.8, lab!.conf));
    else { const any = INCOTERMS.exec(text); if (any) put("incoterm", `${any[1]}${placeOf(any[2]) ? ` ${placeOf(any[2])}` : ""}`, "prose", 0.75); }
  }
  for (const k of ["validUntil", "latestShipment", "creditBy", "freeUntil", "produced", "eta", "effective", "inspectedAt"] as const) if (asked(k)) {
    // (the value that reads as a date: beside its label or under it, whichever a form's boxes put it)
    const f = labeled(rows, LABEL[k]!, false, (x) => !!dateIn(x)), v = f && dateIn(f.s);
    if (v) put(k, v.s, f!.way, Math.min(v.conf, f!.conf));
  }
  // a validity stated in the document's text ("Valid until 19 December 2026."), where no box labels it
  if (asked("validUntil") && !r.validUntil) {
    // ("Valid for one shipment until 6 February 2027.": what it is valid for, then until when)
    const m = /\b(?:valid(?: for [^.;:\n]{1,40}?)? (?:until|to|through|thru)|expires(?: on)?|expiry date)[:\s]+([^.;\n]{6,30})/i.exec(text.replace(/\s+/g, " ")), v = m && dateIn(m[1]);
    if (v) put("validUntil", v.s, "prose", Math.min(0.8, v.conf));
  }
  // the free time a delivery order states in its text ("Free storage until 12 November 2026."), where no box labels it
  if (asked("freeUntil") && !r.freeUntil) {
    const m = /\b(?:free (?:time|storage|days?)(?: ends| expires)?(?: on)? (?:until|till|up to|to|on)|last free day|demurrage (?:starts|from))[:\s]+([^.;\n]{6,30})/i.exec(text.replace(/\s+/g, " ")), v = m && dateIn(m[1]);
    if (v) put("freeUntil", v.s, "prose", Math.min(0.8, v.conf));
  }
  // a bank's BIC: four letters for the bank, two for its country, two for its place, three more for a branch
  for (const k of ["bic", "payBic"] as const) if (asked(k)) {
    const BIC = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
    const f = labeled(rows, LABEL.bic!, false, (x) => BIC.test(x.trim().toUpperCase()));
    // a code its label names and its letters prove (a bank's four, a real country's two: "SWIFT RJHISARI") is sure, as
    // an IBAN its check digits prove is; only the text's own doubt stays (manual run 6, M82)
    const v = f?.s.trim().toUpperCase();
    if (f && v) put(k, v, COUNTRY[v.slice(4, 6)] ? "checked" : f.way, COUNTRY[v.slice(4, 6)] ? Math.max(f.conf, Math.min(0.95, f.read ?? f.conf)) : f.conf);
  }
  // the seller's bank its bank details name, and the account there: an IBAN, or an account number of digits
  // (each as it runs on in its box: a bank's name and branch, or an IBAN printed in groups, often take two lines)
  if (asked("payBank")) {
    // (nor a way of paying a payment term wrapped onto its own line, "by" over "bank transfer": "transfer" is no bank)
    const banks = [...everyLabeled(rows, LABEL.payBank!, true, (x) => /[a-z\u0600-\u06ff]{3}/i.test(x) && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(x.trim())
      && !/^(transfers?|wire|wire transfer|t\/t|tt|draft|charges|guarantee|account|payment)\b/i.test(x.trim()))]
      // (a label's words in a line of words with no colon or box to mark them, "Our bank details never change by
      // e-mail", are a bank only when what follows names one: manual run 9, M131)
      .filter((x) => !x.inRun || BANK_WORD.test(x.s));
    // a heading of its own ("Bank details") before the word "bank" inside a line of words: "bank transfer before" over
    // "shipment" is a payment term wrapped, and "shipment" no bank
    let f = banks.find((x) => !x.inRun) ?? banks[0];
    // a name its box wrapped before its last word ("Guangzhou Merchants" over "Bank"): alone, "Bank" reads as a label
    if (f) {
      const at = f.s.trim(), end = (x: Cell) => x.s.trim().length > 3 && at.endsWith(x.s.trim());
      const r = rows.findIndex((x) => x.cells.some(end)), c = rows[r]?.cells.find(end);
      const on = c && rows[r + 1]?.cells.find((x) => (overlap(x, c) > 0 || Math.abs(x.x0 - c.x0) < 12) && /^bank(\s+(ltd\.?|limited|plc|corporation|co\.?,?\s*ltd\.?))?$/i.test(x.s.trim()));
      if (on) f = { ...f, s: `${at} ${on.s.trim()}`, conf: Math.min(f.conf, on.c), way: "runOn" };
    }
    // (the box's next lines, its SWIFT code and account, are their own fields)
    // (a line under the heading that names no bank may be the account's holder: the sender checks it; one that names a
    // bank, "Al Rajhi Bank, Buraydah", is as sure as its text: manual run 6, M82)
    const name = f?.s.replace(/\s+(swift|bic|iban|a\/c|account)\b.*$/i, "").replace(/[\s,;:]+$/, "").trim();
    if (f && name) put("payBank", name, wayOf(f, name), BANK_WORD.test(name) ? f.conf : Math.min(0.85, f.conf));
    // no label names it, the bank's name alone on its line in the box of its SWIFT code, "Türkiye Emlak Katılım Bankası
    // A.S." over "Bank address: …" and "SWIFT: …": the nearest line above the code that names a bank and nothing else,
    // for the sender to confirm (the real shipments' run, 1 January 2027)
    if (!f) {
      const at = rows.findIndex((x) => x.cells.some((c) => /^(swift|bic)(\s*code)?\s*:/i.test(c.s.trim())));
      for (let i = at - 1; at > 0 && i >= Math.max(0, at - 5); i--) {
        const c = rows[i].cells.find((x) => BANK_WORD.test(x.s) && !x.s.includes(":") && /^\p{L}/u.test(x.s.trim()) && x.s.trim().length <= 80);
        if (c) { put("payBank", c.s.trim(), "place", Math.min(0.85, c.c)); break; }
      }
    }
    // its SWIFT code and account on the bank's own line, "…, Giresun Branch, SWIFT TCZBTR2A, account TR48 0001 …": each
    // its own field, the code proved by its country's letters and an IBAN by its check digits (manual runs 05 and 11, F64)
    const own = f?.s ?? "";
    const sw = /\b(?:swift|bic)(?:\s*code)?[:\s]+([A-Z]{4}[A-Z]{2}[A-Z0-9]{2}(?:[A-Z0-9]{3})?)(?![A-Za-z0-9])/i.exec(own);
    if (f && sw && COUNTRY[sw[1].toUpperCase().slice(4, 6)] && asked("payBic")) put("payBic", sw[1].toUpperCase(), "checked", Math.min(0.95, f.conf));
    // (an IBAN only, whole and proved: an account number of digits may wrap onto the line under it, the account rule's to join)
    const ac = /\b(?:iban|account|a\/c)(?:\s*(?:no\.?|number))?[:\s]+([A-Z]{2}\d{2}(?:\s?[A-Z0-9]{1,4}){2,8})(?![A-Za-z0-9])/i.exec(own);
    if (f && ac && asked("payAccount") && validIban(ac[1])) put("payAccount", ac[1].trim(), "checked", Math.min(0.95, f.conf));
    // an account number of digits ending the bank's own line, "…, SWIFT BKCHCNBJ92A, account 3578 5812 0461 9902": read
    // where the line under it doesn't run on with more figures (no check digits prove it, so as sure as the line's text;
    // the live run read none and the sender typed it, demo-3 run, 1 December)
    else if (f && asked("payAccount")) {
      const dg = /\b(?:account|a\/c|acc\.?)(?:\s*(?:no\.?|number))?[:\s]+(\d[\d ]{5,32}\d)\s*$/i.exec(own);
      const r = dg ? rows.findIndex((x) => x.cells.some((c) => c.s.includes(dg[1]))) : -1;
      const runsOn = r >= 0 && /^\d[\d ]*$/.test(rows[r + 1]?.cells[0]?.s.trim() ?? "");
      if (dg && !runsOn) put("payAccount", dg[1].trim(), wayOf(f, dg[1]), Math.min(0.85, f.conf));
    }
  }
  if (asked("payAccount")) {
    // an IBAN, or its head where the box wraps it after the bank code ("RO49 BDOB"), or an account number of digits
    // (a scan's speck between an IBAN's characters, "6789 0123.456", is none of them: its check digits prove the rest)
    const specks = (x: string) => /^[A-Z]{2}\d{2}/i.test(x.trim()) ? x.trim().replace(/(?<=[A-Z0-9])[.,'’·](?=[A-Z0-9])/gi, "") : x.trim();
    // one account per currency, "IBAN TL: …", "IBAN USD: …", "IBAN RUB: …": the buyer pays the document's currency into
    // the account in it, proved by its check digits; none in that currency, none read, for the sender to type (a
    // Turkish exporter's invoice lists its lira, dollar, euro and rouble accounts: the real shipments' run, 1 January 2027)
    const perCurrency = [...text.matchAll(/\b(?:iban|account|a\/c|hesap)\s*(?:no\.?\s*)?\(?([A-Z]{2,3})\)?\s*:\s*([A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]{1,4}){3,8})(?![A-Za-z0-9])/gi)]
      .map((m) => ({ cur: ({ TL: "TRY", YTL: "TRY", RUR: "RUB" } as Record<string, string>)[m[1].toUpperCase()] ?? (CURRENCIES.has(m[1].toUpperCase()) ? m[1].toUpperCase() : ""), iban: m[2].trim() }))
      .filter((x) => x.cur && validIban(x.iban));
    const perCurrencies = new Set(perCurrency.map((x) => x.cur)).size > 1;
    if (perCurrencies) {
      const doc = r.currency?.value as string | undefined, mine = doc && perCurrency.find((x) => x.cur === doc);
      if (mine) put("payAccount", mine.iban, "checked", 0.95);
    }
    let f = "payAccount" in r || perCurrencies ? undefined : labeled(rows, LABEL.payAccount!, true, (x) => /^[A-Z]{2}\d{2}( ?[A-Z0-9]{2,})+$/i.test(specks(x)) || /^\d[\d -]{5,30}\d$/.test(x.trim()));
    if (f) f = { ...f, s: specks(f.s) };
    // an IBAN carries its own check digits (ISO 13616): one that fails them was misread, and the sender confirms it
    // an IBAN printed in groups that runs on to the line under it: the groups there complete it
    if (f && /^[A-Z]{2}\d{2}/i.test(f.s.trim()) && !validIban(f.s)) {
      const at = f.s.trim(), head = at.slice(0, 4), r = rows.findIndex((x) => x.cells.some((c) => specks(c.s).includes(at) || c.s.includes(head))), c = rows[r]?.cells.find((x) => specks(x.s).includes(at) || x.s.includes(head));
      const tail = (x: Cell) => x.s.trim().replace(/(?<=[A-Z0-9])[.,'’·](?=[A-Z0-9])/gi, "");
      const on = c && rows[r + 1]?.cells.find((x) => (overlap(x, c) > 0 || Math.abs(x.x0 - c.x0) < 12) && /^[A-Z0-9 ]{2,34}$/i.test(tail(x)));
      const joined = on && `${at} ${tail(on)}`;
      if (joined && validIban(joined)) f = { ...f, s: joined, conf: Math.min(f.conf, on.c) };
      // a head too short to be an IBAN at all runs on under it even where the whole fails its check digits: read whole,
      // for the sender to confirm, never the line under it alone
      else if (joined && at.replace(/\s/g, "").length < 15 && joined.replace(/\s/g, "").length <= 34) f = { ...f, s: joined, conf: Math.min(0.5, f.conf, on.c) };
    }
    // an account number in groups ("7559 1234 5678") whose last groups wrapped under it ("0012", "5678 9012"): no
    // check digits to prove the join, so the sender confirms it
    else if (f && /^\d[\d ]+\d$/.test(f.s.trim())) {
      const at = f.s.trim(), r = rows.findIndex((x) => x.cells.some((c) => c.s.includes(at))), c = rows[r]?.cells.find((x) => x.s.includes(at));
      // (its last group as short as what was left: "6222 0210 0019" over "4471 9")
      const on = c && rows[r + 1]?.cells.find((x) => Math.abs(x.x0 - c.x0) < 12 && /^\d{2,6}( \d{1,6}){0,3}$/.test(x.s.trim()));
      if (on && `${at}${on.s}`.replace(/\D/g, "").length <= 30) f = { ...f, s: `${at} ${on.s.trim()}`, conf: Math.min(0.6, f.conf, on.c) };
    }
    // an IBAN printed inside a party's box after its name, "Riyadh Office Systems n3116, IBAN SA55 8000" over "0311 6004
    // 2000 1234", where a transfer's form prints its beneficiary: by its own word "IBAN", whole across the break where its
    // check digits hold (manual run M5 F50)
    if (!f && !perCurrencies && extra.includes("payAccount")) {
      const m = /\bIBAN[: \t]+([A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]{1,4}){3,8})(?![A-Za-z0-9])/.exec(text.replace(/\n(?=[A-Z0-9]{4}(\s|$))/g, " "));
      if (m && validIban(m[1])) f = { s: m[1].trim(), conf: 0.95, way: "checked" };
    }
    // (one whose check digits hold is confirmed by them, wherever the box printed it)
    const iban = f && /^[A-Z]{2}\d{2}/i.test(f.s.trim());
    if (f) put("payAccount", f.s.trim(), iban && validIban(f.s) ? "checked" : f.way, iban ? (validIban(f.s) ? Math.max(0.95, f.conf) : Math.min(0.5, f.conf)) : f.conf);
  }
  // a bill's carrier as it signs, "Signed for the Carrier BALTIC OCEAN LINE LTD. as Carrier": the carrier, whatever its
  // head says around it
  if (asked("issuingBody") && kind === "transport") {
    const m = /signed\s+(?:for|on behalf of)\s+(?:the\s+)?carrier[:,]?\s+(\p{Lu}[\p{L}\d .,&'()-]{2,60}?)\s*,?\s+as\s+(?:the\s+)?carrier\b/iu.exec(text.replace(/\s+/g, " "));
    if (m) put("issuingBody", m[1].trim(), "prose", 0.9);
  }
  // the authority an EAEU form names on the line its caption explains, "(уполномоченный орган государства - члена
  // Евразийского экономического союза)" under "Федеральная служба по надзору в сфере защиты прав потребителей…"
  // (Решение Комиссии ТС № 299, its form of a state registration certificate)
  if (asked("issuingBody")) {
    const at = rows.findIndex((x, n) => n > 0 && /^\((?:уполномоченный орган|наименование (?:уполномоченного )?органа|орган,? выдавший)/i.test(x.text.trim()));
    const above = at > 0 ? rows[at - 1] : undefined;
    if (above && above.page === rows[at].page && above.cells.length === 1 && !known(above.cells[0].s) && /\p{L}{4}/u.test(above.cells[0].s)) put("issuingBody", above.cells[0].s.replace(/_+/g, "").trim(), "box", Math.min(0.9, above.cells[0].c));
  }
  for (const k of ["vessel", "voyage", "flight", "plate", "seal", "verifyRef", "issuingBody", "buyerName", "customsOffice"] as const) if (asked(k)) {
    // (a truck's plate has figures: "Truck Terminal, Exit 18" in an address is no plate; so has a voyage's number: "Port
    // of loading" under its label is none; a vehicle box that wraps runs on under it, the trailer's plate after the
    // truck's: "Truck DMM 7319 · trailer" over "DMM 7320", run L9, D459)
    // (a vehicle box naming the truck and then its trailer, "Truck 4512 RSD, trailer" over "7731 RSD", is read whole, never
    // the trailer's plate alone: manual run M5 F54)
    // (its trailer named by its kind, "Truck 4721 RSB, reefer trailer 2290 KDS", too: manual run 6, M91)
    // (who issued it is a name, never a sentence: a registry extract's "Business" box wrapping onto "carrier" took the
    // statement under it, "This certifies that the matters above are recorded…", for its issuer: manual run M6 F67; nor
    // the agent that issued it for the carrier, "Issued by agent: Emilia Air Cargo Srl", the airline at its head being the
    // carrier: manual run M7 F73)
    const okK = k === "plate" ? (x: string) => /\d/.test(x) && (!/,/.test(x) || /^truck\b[^,]*\d[^,]*,\s*(?:[\w-]+\s+){0,2}(?:semi-)?trailer\b/i.test(x.trim())) : k === "voyage" || k === "seal" ? (x: string) => /\d/.test(x)
      // (nor what a document was issued on: "СВИДЕТЕЛЬСТВО ВЫДАНО НА ОСНОВАНИИ экспертного заключения" names no issuer)
      // (and a name has letters: a speck or a quote mark a photo reads beside "Issued by" names no one)
      : k === "issuingBody" ? (x: string) => /\p{L}{2}/u.test(x) && !SENTENCE.test(x.trim()) && !/^(as\s+)?agents?\b/i.test(x.trim()) && !/^(на|on|в|in)(\s|$)/i.test(x.trim()) : undefined;
    let f = labeled(rows, LABEL[k]!, k === "plate", okK, k === "issuingBody" || k === "buyerName" || k === "customsOffice");
    if (!f) continue;
    // (a name the box broke after its comma runs on under it: "King Abdulaziz Port," over "Dammam", manual run M5 F53)
    if (k !== "plate" && /,$/.test(f.s.trim())) { const g = labeled(rows, LABEL[k]!, true, okK); if (g && g.s.startsWith(f.s.trim())) f = g; }
    // (a vessel's box that names its voyage in words: "MV SEA HARMONY, voyage SH-2611", "PEARL CANTON V.046W"; manual
    // run 7, M104 left the voyage empty and the vessel holding both)
    const inWords = k === "vessel" ? VOYAGE_IN.exec(f.s.trim()) : null;
    if (inWords && /\d/.test(inWords[2])) { put("vessel", inWords[1].trim(), f.way, f.conf); put("voyage", inWords[2], f.way, f.conf); }
    else if (k === "vessel" && /voy/i.test(f.label ?? "") && /^\S*\d\S*$/.test(f.s.trim()) && f.s.trim().length <= 8) {
      // "Vessel voy no. 52W": the figure is the voyage; the vessel's name is printed under the label
      put("voyage", f.s.trim(), f.way, f.conf);
      const name = labeled(rows, LABEL.vessel!, false, (x) => !/^\S*\d\S*$/.test(x.trim()) && /\p{L}{2}/u.test(x));
      if (name) put("vessel", name.s, name.way, Math.min(0.85, name.conf));
    } else if (k === "vessel" && !/voy|الرحلة/i.test(f.label ?? "") && /^(.*\p{L}.*?)\s+\/\s+([A-Z0-9-]*\d[A-Z0-9-]*)$/u.test(f.s.trim()) && f.s.trim().split("/").pop()!.trim().length <= 8) {
      // (a vessel's box giving its voyage after a slash under a label that names the vessel alone, "Vessel / Судно" over
      // "PEARL MERIDIAN / 2655N", an agent's delivery order: live run of 14 December read both as the vessel)
      const m = /^(.*\p{L}.*?)\s+\/\s+([A-Z0-9-]*\d[A-Z0-9-]*)$/u.exec(f.s.trim())!;
      put("vessel", m[1].trim(), f.way, f.conf); put("voyage", m[2], f.way, f.conf);
    } else if (k === "vessel" && /voy|الرحلة/i.test(f.label ?? "")) {
      // "Vessel / voyage: BGCL ANATOLIA 0442E": the voyage is the last word when it has a figure in it; "BALTIC STAR /
      // 932W" under "Ocean Vessel / Voy. No.", after the slash
      const slash = /^(.*\p{L}.*?)\s*\/\s*(\S*\d\S*)$/u.exec(f.s.trim());
      const words = slash ? [slash[1], slash[2]] : f.s.split(/\s+/), last = words[words.length - 1];
      if (words.length > 1 && /\d/.test(last) && last.length <= 8) { put("vessel", words.slice(0, -1).join(" "), f.way, f.conf); put("voyage", last, f.way, f.conf); }
      else {
        put("vessel", f.s, "box", 0.85);
        // a narrow box prints the voyage under the vessel's name ("HAPAG BERLIN EXPRESS" over "024E")
        const at = f.s.trim(), i = rows.findIndex((x) => x.cells.some((c) => c.s.includes(at))), c = rows[i]?.cells.find((x) => x.s.includes(at));
        const under = c && rows[i + 1]?.cells.find((x) => (overlap(x, c) > 0 || Math.abs(x.x0 - c.x0) < 12) && /^\S*\d\S*$/.test(x.s.trim()) && x.s.trim().length <= 8);
        if (under) put("voyage", under.s.trim(), "runOn", Math.min(0.8, under.c));
      }
    } else if (k === "flight") { const all = flightsIn(f.s); if (all !== f.s.trim()) put("flight", all, f.way, f.conf); }
    else if (k === "buyerName") {
      // a name the column broke over two lines: its legal form under it is the name's own ("Khimki General Trading"
      // over "Company LLC"); a short line under it that is no address may be the name's too ("Khimki Test Imports"
      // over "p102923"), so the sender confirms it
      // (its tax numbers after it are no part of its name: "Gorizont Trade LLC, INN 7714052367", simulated runs, 29 November)
      const cell = f.s.trim(), at = cell.replace(/,?\s*(?<![\p{L}])(?:INN|ИНН|KPP|КПП|OGRN|ОГРН)(?![\p{L}]).*$/iu, "").trim() || cell;
      const i = rows.findIndex((x) => x.cells.some((c) => c.s.trim() === cell)), c = rows[i]?.cells.find((x) => x.s.trim() === cell);
      const below = c && rows[i + 1]?.page === rows[i].page && Math.abs(rows[i + 1].y - rows[i].y) <= 2.2 * rows[i].h
        ? rows[i + 1].cells.find((x) => overlap(x, c) > 0 || Math.abs(x.x0 - c.x0) < 12) : undefined;
      const s = below?.s.trim() ?? "";
      // (a box whose label stands over its right edge, "BUYER :" over the end of "357823, Russia, Stavropol region, …": what
      // lies under the label is the address, and the name the line above it in the same column, opening or ending on its
      // legal form, "LLC "VOLGATEKS""; the real shipments' run, 1 January 2027)
      const address = /^\d/.test(at) || ADDRESS.test(at) || /\b(region|oblast|province|street|st\.)|област|край|ул\./iu.test(at);
      const up = c && address ? rows.slice(Math.max(0, i - 3), i).reverse().map((x) => x.cells.find((y) => Math.abs(y.x0 - c.x0) < 12)).find(Boolean) : undefined;
      const upName = up?.s.trim() ?? "";
      if (up && !labelish(upName) && (RU_FORM.test(upName) || endsInForm(upName) || isLegalForm(upName.split(/\s+/)[0]))) { put(k, RU_FORM.test(upName) ? companyNameOf(upName) : upName, "place", Math.min(0.85, up.c)); continue; }
      // (a Russian company's name with its numbers and its town after it, "ООО «Горизонт Трейд», ИНН 7802345673,
      // Санкт-Петербург": the name)
      if (RU_FORM.test(at)) put(k, companyNameOf(at), f.way, f.conf);
      else if (below && /^(company|co\.|corp\.?|corporation|inc\.?|ltd\.?|limited|llc|l\.l\.c\.?|w\.?l\.?l\.?|k\.?s\.?c\.?[cp]?\.?|gmbh|est\.|establishment|trading|group|holding)(\s|$)/i.test(s)) put(k, `${at} ${s}`, "runOn", Math.min(0.85, f.conf, below.c));
      else put(k, at, f.way, below && s && !labelish(s) && s.split(/\s+/).length <= 3 && !/[,:]|\b(p\.?\s?o\.?|box|street|st\.|road|rd\.|avenue|block|building|bldg|floor|tower|area|district|city|tel|fax|phone|cr|reg|licen[cs]e)\b/i.test(s) ? Math.min(0.6, f.conf) : f.conf);
    }
    // ("Issued by Nord Air Freight, as agent for the carrier": the capacity it signs in is no part of its name, and an
    // agent's name for the carrier's is for the sender to confirm)
    else if (k === "issuingBody") {
      // (a carrier's or a body's name that doesn't end in its legal form, a short line of words under it in its box: the
      // name may run on there, a scan having set its last words apart, "Anadolu Uluslararasi Nakliyat" over "ve"; the
      // sender checks it)
      const at = rows.findIndex((x) => x.cells.some((c) => c.s.includes(f!.s.trim()))), c = rows[at]?.cells.find((x) => x.s.includes(f!.s.trim()));
      const under = c && rows[at + 1] && rows[at + 1].page === rows[at].page && Math.abs(rows[at].y - rows[at + 1].y) < 1.8 * rows[at].h ? rows[at + 1].cells.find((x) => overlap(x, c) > 0) : undefined;
      // (or its legal form left in the next cell on its line, a word between read onto another: "Anadolu Uluslararasi
      // Nakliyat" beside "Lojistik A.S.")
      const next = c && rows[at].cells.find((x) => x.x0 > c.x1 && x.x0 - c.x1 < 4 * rows[at].h);
      if ((under && !endsInForm(f.s) && !/\d/.test(under.s) && under.s.trim().split(/\s+/).length <= 3 && !labelish(under.s) && /\p{L}/u.test(under.s) && !/^\p{Lu}[\p{L}-]+,/u.test(under.s.trim()))
        || (next && !endsInForm(f.s) && /(?:^|\s)([aа]\.?\s?[sşѕ$]\.?|ltd\.?|llc|gmbh|co\.|inc\.?|corp\.?|s\.?a\.?|ооо|ао)\s*$/iu.test(next.s.trim()) && !labelish(next.s))) f = { ...f, conf: Math.min(f.conf, 0.85) };
      const agent = /,?\s+(?:as\s+)?agents?\s+(?:for|of|on behalf of)\s+(?:the\s+)?(?:carrier|airline|master|shipper|owners?)\b.*$/i; const named = LEGAL_FORM.test(f.s.trim()) ? companyNameOf(f.s) : f.s; put(k, named.replace(agent, "").replace(ACCREDITATION, "").replace(/[,;]\s*$/, "").trim(), f.way, agent.test(f.s) ? Math.min(0.7, f.conf) : f.conf); }
    // (a vehicle box's plates, not its words about them: the trailer's kind and the country it is registered in, "Truck
    // 4721 RSB, reefer trailer 2290 KDS (Saudi Arabia)", ran past what the plate field holds; manual run 6, M91)
    // (a province in its brackets is the plate's own: "21 E 44817 (Erbil)")
    else if (k === "plate") put(k, f.s.replace(/([,·]\s*)(?:[A-Za-z-]+\s+){1,2}((?:semi-)?trailer\b)/i, "$1$2")
      .replace(/\s*\(([^()\d]+)\)\s*$/, (all, c: string) => (Object.values(COUNTRY).some((x) => x.en.toLowerCase() === c.trim().toLowerCase()) ? "" : all)).trim()
      .split(/(\s*[,/;]\s*)/).map((x) => ruPlate(x) ?? x).join(""), f.way, f.conf);
    else put(k, f.s, f.way, f.conf);
  }
  // the buyer a supplier's invoice addresses at its head, "TO: GORIZONT TRADE LLC" (or "Messrs"): a company's name, its
  // legal form with it ("to" alone labels a voyage's end as well, so only a name in the head of the page: simulated runs,
  // 29 November, left the buyer empty on every such invoice)
  if (asked("buyerName") && !r.buyerName) {
    const head = rows.slice(0, 14).flatMap((x) => x.cells.map((c, i) => ({ c, next: x.cells[i + 1] })));
    for (const { c, next } of head) {
      const m = /^(?:to|messrs\.?)\s*[:：]\s*(.*)$/i.exec(c.s.trim()), v = m ? (m[1] || next?.s || "").trim() : "";
      const name = RU_FORM.test(v) ? companyNameOf(v) : v.replace(/,\s*(?:inn|инн)\b.*$/i, "").trim();
      if (m && name && (endsInForm(name) || RU_FORM.test(name)) && !known(name)) { put("buyerName", name, "box", Math.min(0.9, c.c)); break; }
    }
  }
  // a certificate's code to check it with its issuer, in its text: "Verify with code TRACES-IT-26-118204"
  // the customs office a declaration was made at, where no box names it: its letterhead's line naming a port, airport or
  // border and its customs ("King Abdulaziz Port customs, Dammam" under the authority's own name; manual run M11 F109)
  if (asked("customsOffice") && !r.customsOffice) {
    const c = rows.slice(0, 4).flatMap((x) => x.cells).find((x) => /\b(port|airport|border|post|customs house|centre|center)\b/i.test(x.s) && /\bcustoms\b/i.test(x.s) && !/\bauthority\b/i.test(x.s) && !/[:：]/.test(x.s));
    if (c) put("customsOffice", c.s.trim(), "place", Math.min(0.85, c.c));
  }
  // the technical regulations a certificate is issued to, each as it is printed after its "ТР ТС" or "ТР ЕАЭС" (a figure over a year alone is no regulation: a certificate's own number has one)
  if (asked("regs")) {
    const named = [...text.matchAll(/(ТР\s*(ТС|ЕАЭС)|TR\s*(CU|TC|EAEU))\s*(?:N|№)?\s*((?:\d{3}\/20\d{2}(?:\s*(?:,|;|и|and|&)\s*)?)+)/giu)]
      .flatMap((m) => (m[4].match(/\d{3}\/20\d{2}/g) ?? []).map((n) => `${/^(ТС|CU|TC)$/i.test(m[2] ?? m[3]) ? "ТР ТС" : "ТР ЕАЭС"} ${n}`));
    if (named.length) put("regs", [...new Set(named)].join(", "), "prose", 0.85);
  }
  if (asked("verifyRef") && !("verifyRef" in r)) {
    // (a code the line broke at one of its hyphens is joined again: "SFDA-" over "81402-VK")
    const flat = text.replace(/([A-Z0-9])-\n(?=[A-Z0-9])/gi, "$1-").replace(/\s+/g, " ");
    // (or the reference straight after "Verify", as a certificate prints it beside its signature: "Verify MEWA-QSM-VHC-
    // 26-08812"; manual run 6, M88)
    const m = /\bverif(?:y|ication)\b[^.\n]{0,40}?\b(?:code|reference|ref\.?|no\.?|number)\s*[:#]?\s*([A-Z0-9][A-Z0-9/.-]{4,}[A-Z0-9])/i.exec(flat)
      ?? /\bverify\s*[:#]?\s*([A-Z0-9][A-Z0-9/.-]{4,}[A-Z0-9])(?![\w/.-])/i.exec(flat);
    if (m && /\d/.test(m[1])) put("verifyRef", m[1], "prose", 0.85);
  }
  // (an insurance document words the voyage it covers "from" and "to", in two boxes or in one)
  const voyage = kind === "charges" ? labeled(rows, VOYAGE_ONE, true, (x) => !!voyageSplit(x)) : undefined, both = voyage && voyageSplit(voyage.s);
  // (a road document that names the customs post of destination by its code, "customs post Tsentralny code 10000000" in a
  // CMR's sender's instructions: that post, as the classifier names it; to confirm, the code being read off
  // a box of prose. The real shipments' run: a file opened at another post went unnoticed while the form kept the file's)
  if (kind === "transport" && asked("pod")) {
    const at = Object.values(POSTS).find((p) => p.mode === "land" && p.inland && !!p.code && new RegExp(`(code|код|т/п|t/p|customs|таможн)[^\\n]{0,80}?\\b${p.code}\\b`, "i").test(text));
    if (at) put("pod", at.name.en, "prose", 0.85);
  }
  for (const k of ["pol", "pod"] as const) if (asked(k)) {
    // (a bill that prints both a place of receipt and a port of loading loads at the port: the place of receipt is where
    // the carrier took the goods in, a CMR's "taking over" its only place; B2, 8 Nov: "Ningbo CFS" was read for the port)
    // (a place has a name: a speck a scan reads under the label, ".", names none: simulated runs, 29 November)
    const named = (x: string) => /\p{L}{2}/u.test(x);
    const port = k === "pol" && kind !== "charges" ? labeled(rows, POL_PORT, true, named) : k === "pod" && delivery ? labeled(rows, POD_DELIVERY, true, named) : undefined;
    // ("to the order of the buyer", an assured's or a consignee's words, is no voyage's "to": manual run M11 F107)
    const f = port ?? labeled(rows, kind === "charges" ? VOYAGE[k] : LABEL[k]!, true, kind === "charges" ? (x) => named(x) && !/^(the\s+)?order\b/i.test(x) : named);
    // (a CMR's "Place and date of taking over" holds the date after the place: the place alone, manual run M5 F54)
    // (and one printed with its translation, "Стамбул, Турция / Istanbul, Türkiye", its Russian half, as the file holds it)
    if (f) put(k, bilingualPlace(f.s.replace(/,?\s*(\d{1,2}\s+[A-Za-z]{3,9}\.?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{2,4})\s*$/, "").trim() || f.s), f.way, f.conf);
    else if (both) put(k, both[k], voyage!.way, Math.min(0.85, voyage!.conf));
    // (in a sentence: never the next label the line prints after it, "Port of loading Port of discharge")
    else { const m = new RegExp(`${k === "pol" ? "port of loading" : "port of discharge"}[:\\s]+([^.;\\n\\t]{3,60})`, "i").exec(text); if (m && named(m[1]) && !known(m[1].trim()) && !labelish(m[1].trim().split(/\\s{2,}/)[0])) put(k, m[1].trim(), "prose", 0.8); }
  }
  if (asked("consigneeName")) {
    // (a name never opens with a bracket: the box label's explanation the line broke, "(наименование, адрес, страна)",
    // garbled off a photo, is no consignee: simulated runs, 29 November)
    let f = labeled(rows, LABEL.consigneeName!, false, (x) => !/^\s*\(/.test(x));
    // a bill to a bank's order whose name the box wrapped ("To the order of Sila Test" over "Bank") runs on to the
    // words under it ("Bank" reads as a label on its own, so the box's run-on stops short of it); the next box's own
    // label of more than one word ("Port of loading" under "To the order of the shipper") is no part of the name
    if (f && /^to (the )?order of /i.test(f.s) && !/[.,;]$/.test(f.s.trim())) {
      const at = f.s, r = rows.findIndex((x) => x.cells.some((c) => c.s.trim() === at)), c = rows[r]?.cells.find((x) => x.s.trim() === at);
      const on = c && rows[r + 1]?.cells.find((x) => Math.abs(x.x0 - c.x0) < 12 && /^[\p{L}&.' -]{2,40}$/u.test(x.s.trim()) && x.s.trim().split(/\s+/).length <= 4 && !(known(x.s.trim()) && /\s/.test(x.s.trim())));
      if (on) f = { ...f, s: `${at} ${on.s.trim()}` };
    }
    // (as sure as the reading of the box; the words "to order" the OCR garbled, "To r der", are filled for the sender to
    // confirm: a bill to order is negotiable, one to a named consignee is not)
    if (f) f = { ...f, s: bracketRunOn(rows, f.s) };
    if (f) put("consigneeName", /^to (the )?order\b/i.test(f.s) && !/ of /i.test(f.s) ? "TO ORDER" : nearOrder(f.s) ? "TO ORDER" : RU_FORM.test(f.s) || QUOTED_NAME.test(f.s.trim()) ? companyNameOf(f.s) : f.s.replace(/[,;:\s]+$/, ""), f.way,
      nearOrder(f.s) ? Math.min(0.7, f.conf) : Math.min(0.9, f.conf));
  }
  if (asked("producerName")) {
    const f = labeled(rows, LABEL.producerName!);
    const name = f && formRunOn(rows, f.s);
    if (f && name) put("producerName", name, name !== f.s ? "runOn" : f.way, Math.min(0.9, f.conf));
  }
  if (asked("issuedIn")) {
    const f = labeled(rows, LABEL.issuedIn!), c = f && countryIn(f.s);
    const inline = !c ? /\b(?:issued in|country of issue)[:\s]+([^.;\n\t]{2,40})/i.exec(text) : null, ci = inline && countryIn(inline[1]);
    if (c) put("issuedIn", c, f!.way, f!.conf);
    else if (ci) put("issuedIn", ci, "prose", Math.min(0.9, sureOf(rows, inline![0])));
    else { const head = rows.slice(0, 4).map((x) => x.text).join(" "), at = countryIn(head); if (at) put("issuedIn", at, "place", 0.75); }
  }
  // a certificate of origin's form, as its title names it: a free trade agreement's own (СТ-1, СТ-2, СТ-3, EAV, EAE, EAM),
  // form A, a declaration of origin, else the general certificate (manual run 07: never read, the form kept "general" and
  // an agreement's СТ-2 read as a general certificate)
  if (asked("form")) {
    const head = rows.slice(0, 10).map((x) => x.text).join(" ");
    const v = /(?:form|форм[аы]?)\s*[«"“]?\s*(?:СТ|CT|ST)[-\s]?[1-3](?![\p{L}\d])|(?<![\p{L}\d])(?:СТ|CT)-[1-3](?![\p{L}\d])|(?<![\p{L}\d])EA[VEMI](?![\p{L}\d])/iu.test(head) ? "agreement"
      : /(?:form|форм[аы]?)\s*[«"“]?[AА][»"”]?(?![\p{L}\d])/iu.test(head) ? "a"
      : /declaration of origin|декларация о происхождении/iu.test(head) ? "declaration"
      : /certificate of origin|сертификат о происхождении/iu.test(head) ? "general" : undefined;
    if (v) put("form", v, "place", v === "general" || v === "declaration" ? 0.75 : 0.9);
  }
  // who issued it, when no label says: the name at the head of the first page, for the sender to check
  if (asked("issuingBody") && !r.issuingBody && kind === "transport") {
    const by = rows.flatMap((x) => x.cells).map((c) => ({ c, m: /^(?:for|signed for|on behalf of)\s+(?:and on behalf of\s+)?(.+?)(?:,?\s+as(?:\s+.*)?)?$/i.exec(c.s) }))// ("For the carrier, as agent" names a role, not the company: the letterhead says who; the capacity after "as", the
      // carrier's, the agent's, a multimodal transport operator's, wrapped or not, is no part of the name)
      .find((x) => x.m && /\p{L}{3}/u.test(x.m[1]) && !titleCell(x.c.s) && !/^(the\s+)?(carrier|master|shipper|agents?|consignor|delivery|release|cargo|goods)\b/i.test(x.m[1].trim()));
    if (by) put("issuingBody", by.m![1].trim(), "place", Math.min(0.8, by.c.c));
    // or the carrier whose letterhead it is: its first line, where it names a line, an airline or a forwarder, never the
    // address printed under it ("the Big Port of Saint Petersburg, Administration Building 2" was read for "Arabian Sea Container Line",
    // 7 November)
    // (a charter party bill's master, "Master of MV Gulf Pioneer", is its carrier; the line under it saying who signed for
    // him, "Signed by the agents …, for the Master", names no carrier: manual run M10 F106 read it as the issuer)
    const head = !by ? rows.slice(0, 2).flatMap((x) => x.cells).find((c) => (CARRIER.test(c.s) || /^master of (the )?(mv|m\/v|mt|m\/t|ss)\b/i.test(c.s)) && !/^(signed|for|on behalf|as agents?)\b/i.test(c.s.trim())
      && !addressLine(c.s) && !/[:：]/.test(c.s) && !known(c.s)) : undefined;
    if (head) put("issuingBody", head.s.replace(/^\p{Lu}{1,4}\s+(?=\p{Lu}\p{Ll})/u, "").trim(), "place", Math.min(0.85, head.c));
  }
  // a credit's issuer is the bank whose letterhead it is: never its applicant's or beneficiary's name
  if (asked("issuingBody") && !r.issuingBody && kind === "credit") {
    const bank = rows.slice(0, 4).flatMap((x) => x.cells).find((c) => /\bbank\b|\bbanque\b|\bbanco\b|بنك|مصرف/i.test(c.s) && !/[:：]/.test(c.s) && !known(c.s));
    if (bank) put("issuingBody", bank.s, "place", Math.min(0.9, bank.c));
  }
  // a government office or chamber in the letterhead ("Ministry of Industry and Trade", "Chamber of Commerce and Industry of the
  // and" over "Industry"): the issuer of a licence or a certificate, its name run on where the line broke it
  if (asked("issuingBody") && !r.issuingBody) {
    // a name, not a line saying what it was issued under: most of its words start with a capital ("Russia Chamber of
    // Commerce and"), where "Issued under the international convention on customs formalities" doesn't
    const nameLike = (s: string) => {
      const w = s.split(/\s+/).filter((x) => /^\p{L}{3,}/u.test(x));
      return w.length > 0 && w.filter((x) => /^\p{Lu}/u.test(x)).length / w.length >= 0.6 && !/^(issued|certified|under|in accordance|pursuant)\b/i.test(s);
    };
    // (a letterhead's first lines are a name whatever their case: "RO veterinary authority")
    const short = (s: string) => s.trim().split(/\s+/).length <= 6 && !/^(issued|certified|under|in accordance|pursuant)\b/i.test(s);
    // (never an address: "Administration Building 2" names a building, not the body)
    // (a district court keeping a registry, "Suwon District Court, Registry Office", is a body whatever "district" says)
    const issuer = (c: { s: string }, i = 9) => (AUTHORITY.test(c.s) || CERTIFIER.test(c.s)) && (!addressLine(c.s) || /\b(district|regional|municipal|provincial)\s+court\b/i.test(c.s)) && (nameLike(c.s) || (i < 2 && short(c.s))) && !/[:：]/.test(c.s) && !known(c.s);
    const top = rows.slice(0, 6);
    const at = top.findIndex((x, i) => x.cells.some((c) => issuer(c, i)));
    // a department printed under the letterhead's name ("Mutual Marine Assurance" over "Marine Cargo Department") is
    // part of that company: the name above it is the issuer
    const dept = (x: { s: string }) => /\b(department|division|section|unit|desk)$/i.test(x.s.trim());
    const head = at > 0 && top[at].cells.some((x) => issuer(x, at) && dept(x)) ? top[0].cells.find((x) => nameLike(x.s) && !/[:：]/.test(x.s) && !known(x.s) && !dept(x)) : undefined;
    if (head) put("issuingBody", head.s.trim(), "place", Math.min(0.85, head.c));
    else if (at >= 0) {
      const c = top[at].cells.find((x) => issuer(x, at))!;
      // (or broken at a hyphen: "Guangdong Sub-" over "Council", the one word on the line right under it, a mark
      // printed before that line aside)
      const hyphen = /\p{L}-$/u.test(c.s);
      // (the issuer's mark in a cell of its own before the line's start, "ME" beside "Qassim", is no part of the name:
      // "Veterinary Services, Al-" over it read "Al-ME"; manual run 6, M87)
      const under = (rs: typeof top) => rs.flatMap((r) => r.cells).map((x) => ({ s: x.x0 < c.x0 - 4 && x.x1 > c.x0 ? x.s.replace(/^\p{Lu}{1,4}\s+/u, "") : x.s, x0: x.x0, x1: x.x1 }))
        .filter((x) => !(x.x1 <= c.x0 + 2 && /^\p{Lu}{1,4}$/u.test(x.s.trim())));
      const on = hyphen ? under(top.slice(at + 1, at + 2)).find((x) => (Math.abs(x.x0 - c.x0) < 4 || x.x0 < c.x0) && /^\p{L}+$/u.test(x.s.trim()))
        // (or a line under it goes on with "and …", "of …": "Federal Service for Veterinary" over "and Phytosanitary
        // Surveillance", the issuer's mark and its Russian name on a row between; manual run 7, M108)
        : under(top.slice(at + 1, at + 3)).find((x) => (Math.abs(x.x0 - c.x0) < 4 || x.x0 < c.x0) && /^(and|&|of|for)\s+\p{Lu}/u.test(x.s.trim()) && nameLike(x.s) && !/[:：]/.test(x.s))
        ?? (/\b(and|of|for|&|the)$/i.test(c.s) ? top.slice(at + 1, at + 3).flatMap((x) => x.cells).find((x) => Math.abs(x.x0 - c.x0) < 4 && /^\p{L}/u.test(x.s))
        // (or too long for its line, broken after a whole word: "…, Plant Protection" over "Department", the line right
        // under it at its left edge and in its own type size, where an address or a department under a letterhead is set
        // smaller; the issuer's mark printed beside that line aside. Manual run 3, 15 November: a phytosanitary
        // certificate, a health certificate and a EAEU certificate of origin each lost their name's second line)
        : (() => {
          const size = (i: number) => Math.max(0, ...(lines[i]?.words ?? []).filter((w) => w.x >= c.x0 - 4 && w.x <= c.x1).map((w) => w.h));
          const nx = (top[at + 1]?.cells ?? []).find((x) => Math.abs(x.x0 - c.x0) < 4);
          return nx && nameLike(nx.s) && !/[:：]/.test(nx.s) && size(at) > 0 && Math.abs(size(at + 1) - size(at)) < 0.6 && top[at].y - top[at + 1].y < size(at) * 1.8 ? nx : undefined;
        })());
      // the issuer's mark printed before its name ("KW", "the Ministry of Industry and Trade") isn't part of it
      // (a chamber's own initials, "IHK", "CCI", are its name)
      const name = AUTHORITY.test(c.s.split(/\s+/)[0]) ? c.s : c.s.replace(/^\p{Lu}{1,4}\s+(?=\p{Lu}\p{Ll})/u, "");
      // the letterhead's own first line naming an authority is its issuer: sure; lower down, for the sender to check
      put("issuingBody", on ? `${name}${hyphen ? "" : " "}${on.s}` : name, "place", Math.min(at === 0 ? 0.95 : 0.85, c.c));
    }
  }
  // a certificate of origin with no chamber in its letterhead: the one in its certification box, never the exporter
  if (asked("issuingBody") && !r.issuingBody && kind === "origin") { const by = certification(rows)?.by; if (by) put("issuingBody", by.s.trim(), "place", Math.min(0.85, by.c)); }
  // a company's mark printed before its name, its own initials ("MA Mytishchi Air Logistics Co."), isn't part of the name
  const unmark = (x: string) => {
    const m = /^(\p{Lu}{2,4})\s+(\p{Lu}.*)$/u.exec(x.trim());
    return m && m[2].split(/\s+/).filter((w) => /^\p{Lu}/u.test(w)).map((w) => w[0]).join("").startsWith(m[1]) ? m[2] : x;
  };
  const PARTY = /^(applicant|beneficiary|consignee|buyer|buyer \/ consignee|notify|notify party|sold to|bill to|ship to|importer|for account of|получатель|грузополучатель|покупатель|импортер|плательщик|заявитель|бенефициар|уведомляемая сторона)$/;
  const party = (c: Cell) => rows.some((row, i) => row.cells.includes(c) && rows.slice(Math.max(0, i - 2), i).some((up) => up.cells.some((u) => overlap(u, c) > 0 && fits(PARTY, u.s))));
  // a name starts with a capital or a digit and isn't a sentence of the document's text ("feed pellets ..., for export to X Co.")
  // (nor the document's own title: "Marine Cargo Insurance Certificate" names what it is, not who issued it)
  const nameCell = (c: Cell) => /^(?!\p{Ll})[\p{L}\d]/u.test(c.s.trim()) && c.s.length <= 90 && !titleCell(c.s);
  if (asked("issuingBody") && !r.issuingBody) {
    // (an insurer's letterhead names it by its trade, "Property & Casualty", "Assurance": else a subtitle under it saying
    // what the document covers, "Marine cargo · ORIGINAL", was taken for its name; review after batch AC, D317)
    const COMPANY = /\b(co\.?|company|ltd\.?|limited|llc|l\.l\.c\.?|inc\.?|corp\.?|gmbh|ag|s\.a\.?|a\.s\.?|fze|fzco|w\.l\.l\.?|plc|line|lines|shipping|logistics|chamber|cargo|freight|forwarding|transport|airlines|airways|insurance|assurance|casualty|underwriters|takaful)\b/i;
    // (an insurance's cover, "Institute Cargo Clauses (A)", names terms, not its insurer: manual run 11)
    const CLAUSES = /\bclauses?\b/i;
    const SIDE = /^(shipper|sender|consignor|exporter|seller|consignee|notify|notify party|applicant|beneficiary|buyer|importer|отправитель|грузоотправитель|продавец|экспортер|поставщик|получатель|грузополучатель|покупатель|импортер|заявитель|бенефициар)$/;
    const beside = (c: Cell) => rows.some((row) => row.cells.includes(c) && row.cells.some((u) => u.x1 <= c.x0 + 2 && fits(SIDE, u.s)));
    // a heading that only says "Company" is a label, not a name
    // (a mark printed before the name, "AG" of "AG  Allianz Global Corporate and Specialty SE", is no name even where it
    // spells a legal form: manual run M11 F107; nor is a European company's form after its name missed, "SE", "NV")
    const mark = (c: Cell) => /^\p{Lu}{1,4}$/u.test(c.s.trim());
    // (nor a code with a trade's word in it, a freight invoice's number "FREIGHT-7": simulated runs, 29 November)
    const named = rows.slice(0, 6).flatMap((x) => x.cells).find((c) => (COMPANY.test(c.s) || (/\s/.test(c.s.trim()) && endsInForm(c.s))) && !CLAUSES.test(c.s) && !mark(c) && nameCell(c) && !CODE.test(c.s.trim()) && !/^(the )?(company|co\.?)$/i.test(c.s.trim()) && !/[:：]/.test(c.s) && !known(c.s) && !party(c) && !beside(c));
    if (named) put("issuingBody", unmark(named.s), "place", Math.min(0.7, named.c));
  }
  if (asked("issuingBody") && !r.issuingBody) {
    // (a code is no name: the document's number printed beside its title, "BRK-CMR-26-1407"; nor is a value read for
    // another field, its registration number, or a party named under its label, the consignee)
    const read = new Set(Object.values(r).map((v) => String((v as ReadValue | undefined)?.value ?? "")));
    const head = rows.slice(0, 4).flatMap((x) => x.cells).find((c) => c.s.length >= 6 && nameCell(c) && /\p{L}{3}/u.test(c.s) && !/@|^(page|www\.)/i.test(c.s) && !/[:：]/.test(c.s) && !known(c.s)
      && !CODE.test(c.s.trim()) && !read.has(c.s.trim()) && !party(c));
    if (head) put("issuingBody", unmark(head.s), "place", Math.min(0.7, head.c));
  }
  if (asked("container")) {
    // the document's own number can look like one (a carrier's B/L "MAEU2065353"): not a container
    const own = String(r.number?.value ?? "").replace(/\s/g, "");
    const found = [...new Set([...text.matchAll(/\b([A-Z]{3}[UJZ])\s?(\d{6})[\s-]?(\d)\b/g)].map((m) => `${m[1]}${m[2]}${m[3]}`))].filter((x) => x !== own);
    // a number that fails its check digit is read as printed and marked for the sender to check
    if (found.length) put("container", found.join(", "), found.every(containerOk) ? "checked" : "prose", found.every(containerOk) ? 1 : 0.6);
    else { const f = labeled(rows, /^(container|container no\.?|container number|container nos?\.?|cntr no\.?|ctnr no\.?|контейнер|номер контейнера)$/, false, (x) => /^[A-Z]{4}\s?\d{6,7}$/.test(x.trim())); if (f) put("container", f.s.replace(/\s/g, ""), f.way, 0.6); }
    // (a rail consignment note's wagons, by their box, each number checked: "Вагон 95012341")
    if (!r.container) {
      const f = labeled(rows, /^(вагон|номер вагона|номера вагонов|вагон no|wagon|wagon no\.?|wagon number|wagons?)$/, false, (x) => /\b\d{8}\b/.test(x));
      const wagons = f ? [...new Set([...f.s.matchAll(/\b(\d{8})\b/g)].map((m) => m[1]))] : [];
      if (wagons.length) put("container", wagons.join(", "), wagons.every(wagonOk) ? "checked" : f!.way, wagons.every(wagonOk) ? 1 : 0.6);
    }
  }
  // a transport document's number: an air waybill's by its check digit, found by its shape (three digits, a dash,
  // eight digits whose last checks the seven before) where no heading names it
  if (kind === "transport" && !r.number && asked("number")) {
    const m = [...text.matchAll(/\b(\d{3})-(\d{4})\s?(\d{4})\b/g)].find((x) => awbOk(x[2] + x[3]));
    if (m) put("number", `${m[1]}-${m[2]}${m[3]}`, "checked", 0.9);
  }
  if (kind === "transport" && r.number) {
    const m = /^(\d{3})[-\s]?(\d{4})\s?(\d{4})$/.exec(String(r.number.value).trim());
    if (m) r.number = rv(`${m[1]}-${m[2]}${m[3]}`, awbOk(m[2] + m[3]) ? 1 : 0.8);
  }

  // amounts: the credit's or the charges' amount, the premium
  if (asked("total") && kind !== "invoice") {
    // (a bank's own form states its one amount under "Amount": a transfer's, the field 32A of its message, "USD 9,000.00";
    // a request for payment's, the collection's or the drawing's, "USD 35,000.00" under "Amount" beside its reference)
    const bankForm = extra.includes("total");
    // (the total's value is an amount, never the line of prose under its label: "Total freight" over "Freight as per
    // charter party, payable within 5 banking days" read 5; manual run 7, M111)
    const isAmount = (x: string) => amountIn(x) !== undefined && /^\s*(?:[A-Z]{3}\s*)?[\d][\d,.\s']*(?:\s*[A-Z]{3})?\s*$/.test(x);
    // (a request that labels the amount it asks, "To pay against release of the documents USD 45,585", the collection's
    // amount and the charges for the drawee's account it adds, states that over the collection's "Amount" in its head:
    // manual run E6, F4)
    const toPay = bankForm ? labeled(rows, /^(to pay|to pay against (the )?release of (the )?documents|to pay against (the )?documents|amount to pay|amount payable against (the )?documents|المبلغ المطلوب)$/, false, isAmount) : undefined;
    const f = toPay ?? labeled(rows, LABEL.total!, false, isAmount) ?? (bankForm ? labeled(rows, /^(amount|transfer amount|amount transferred|instructed amount|amount sent|collection amount|amount of (the )?collection|bill amount|amount claimed|المبلغ|مبلغ التحصيل)$/, false, (x) => amountIn(x) !== undefined) : undefined), n = f && amountIn(f.s);
    if (n !== undefined) put("total", n, f!.way, f!.conf);
    const cur = f && /\b([A-Z]{3})\b/.exec(f.s)?.[1];
    if (cur && CURRENCIES.has(cur)) { delete r.currency; put("currency", cur, "checked", 1); }
    // a charges document's own box headed "Total" over its amount, beside the charges it adds up ("Ocean freight ... USD
    // 950.00", "Origin charges ... USD 180.00", "Total USD 1,130.00"): manual run M4 F43 read a charge for the total
    if (!r.total && kind === "charges") {
      // (the box's own label, alone in its cell, the amount starting right under it: never "Total EUR 1,225.00" in prose,
      // read below as that, for the sender to confirm)
      const t = rows.flatMap((row, i) => row.cells.filter((c) => /^total(\s*\([A-Z]{3}\))?$/i.test(c.s.trim())).map((c) => ({ c, b: under(rows, i, c, false) })))
        .map(({ c, b }) => b && Math.abs(b.x0 - c.x0) < 12 && /^([A-Z]{3}\s*)?\d[\d,.\s]*(\s*[A-Z]{3})?$/.test(b.s.trim()) && amountIn(b.s) !== undefined ? b : undefined).find(Boolean);
      const m = t && amountIn(t.s);
      if (m !== undefined) {
        put("total", m, "box", Math.min(0.9, t!.c));
        const tc = /\b([A-Z]{3})\b/.exec(t!.s)?.[1];
        if (tc && CURRENCIES.has(tc)) { delete r.currency; put("currency", tc, "checked", 1); }
      }
    }
    // no heading names it: a charges table's last "Total" row ("Total", "Total (EUR)") and its amount
    if (!r.total) {
      const row = [...rows].reverse().find((x) => x.cells.length >= 2 && /^total(\s*\(?[A-Z]{3}\)?)?:?$/i.test(x.cells[0].s.trim()) && amountIn(x.cells[x.cells.length - 1].s) !== undefined);
      if (row) put("total", amountIn(row.cells[row.cells.length - 1].s)!, "box", Math.min(0.9, row.cells[row.cells.length - 1].c));
    }
  }
  if (asked("premium")) { const f = labeled(rows, LABEL.premium!), n = f && amountIn(f.s); if (n !== undefined) put("premium", n, f!.way, f!.conf); }

  // the goods table, and its totals checked against its lines
  // the country the document states for all its goods: under its own label (one that names a country: a goods table's
  // "Origin" heading over a wrapped cell names none), or a certificate's attestation ("... originate in China.")
  const origin = (() => {
    const f = labeled(rows, ORIGIN_LABEL, false, (x) => countryIn(x) !== undefined);
    if (f) return countryIn(f.s);
    for (const row of rows) { const m = /\boriginat(?:e|es|ing) in (?:the )?([^.;]{3,60})/i.exec(row.cells.map((c) => c.s).join(" ")); const c = m ? countryIn(m[1]) : undefined; if (c) return c; }
    return undefined;
  })();
  const tb = table(rows);
  if (tb && (kind === "invoice" || kind === "packing" || kind === "origin")) {
    const lines = goodsLines(tb, origin);
    // (a cell merged down the lines, the consignment's weights and packages printed once across them in the middle of the
    // table: a row with no description, no code and no count, holding the only weights the lines have, is those totals,
    // never a goods line; a Turkish exporter's packing list, the real shipments' run, 1 January 2027)
    const spanning = (l: ReadLine) => !l.desc?.value && !l.hs?.value && !l.qty?.value && !!(l.netKg || l.grossKg || l.packages);
    const spans = lines.filter(spanning), spanned = spans.length === 1 && lines.length > 2 && lines.every((l) => spanning(l) || (!l.netKg && !l.grossKg && !l.packages)) ? spans[0] : undefined;
    if (spanned) lines.splice(lines.indexOf(spanned), 1);
    // (a goods row whose description is missing or barely read may hold another row's figures, a photo's rows run
    // together: its figures are the sender's to check)
    for (const l of lines) if (!l.desc?.value || l.desc.confidence < 0.5) for (const k of ["qty", "unitPrice", "value", "packages", "netKg", "grossKg"] as const) if (l[k]) l[k]!.confidence = Math.min(l[k]!.confidence, 0.85);
    if (lines.length) r.lines = lines.map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => LINE[kind].includes(k as keyof ReadLine))) as ReadLine);
    const totalOf = (k: keyof ReadLine) => {
      const cells = tb.total?.cells.filter((c) => colOf(tb.cols, c)?.k === k) ?? [];
      const n = cells.length ? (k === "packages" ? countIn : k === "netKg" || k === "grossKg" ? kgIn : amountIn)(cells[cells.length - 1].s) : undefined;
      const sum = lines.reduce((t, l) => t + Number(l[k]?.value ?? 0), 0);
      return n === undefined ? undefined : { n, conf: Math.abs(n - sum) < 0.01 * Math.max(1, n) ? 1 : 0.85 };
    };
    if (kind === "invoice") {
      // the total row's last amount (a total printed without a column under it, too: net, tax, then the total), not the
      // packages and weights the row may go on to ("192,000.00  3,000  15,000  16,200")
      const sum = lines.reduce((t, l) => t + Number(l.value?.value ?? 0), 0);
      const at = tb.total?.cells.filter((c) => amountIn(c.s) !== undefined && !["qty", "packages", "netKg", "grossKg"].includes(colOf(tb.cols, c)?.k ?? "")).pop();
      const n = at && amountIn(at.s);
      if (n !== undefined) put("total", n, Math.abs(n - sum) < 0.01 ? "checked" : "box", Math.min(Math.abs(n - sum) < 0.01 ? 1 : 0.85, at!.c));
      // (lines that don't add up to the total the document prints: one of their amounts is read wrong, or the total is,
      // and a line's own sum can't tell within its price's rounding: every amount is the sender's to check)
      if (n !== undefined && Math.abs(n - sum) >= 0.01) for (const l of lines) if (l.value) l.value.confidence = Math.min(l.value.confidence, 0.85);
    }
    if (kind === "packing") {
      for (const k of ["packages", "netKg", "grossKg"] as const) {
        const x = totalOf(k);
        if (x) put(k, x.n, "box", x.conf);
        else if (spanned?.[k]) put(k, Number(spanned[k]!.value), "box", Math.min(0.85, spanned[k]!.confidence));
        // (the same for a packing list's packages and weights against its total row)
        if (x && x.conf < 1) for (const l of lines) if (l[k]) l[k]!.confidence = Math.min(l[k]!.confidence, 0.85);
      }
      // (a line's gross weight below its net one, or many times it, is read wrong: "133.00" read as "13300")
      for (const l of lines) if (l.netKg && l.grossKg && (Number(l.grossKg.value) < Number(l.netKg.value) || Number(l.grossKg.value) > 3 * Number(l.netKg.value) + 50))
        for (const v of [l.netKg, l.grossKg]) v.confidence = Math.min(v.confidence, 0.6);
    }
  }
  if ((kind === "packing" || kind === "invoice") && asked("marks") && !r.marks) {
    // the marks printed under or beside their label (a block's, or a "Marks & Nos." heading over the goods), over the
    // lines the block runs on
    const f = labeled(rows, LABEL.marks!, true, (x) => /[\p{L}\d]{2}/u.test(x));
    if (f) put("marks", f.s, f.way, Math.min(0.9, f.conf));
    // (or said in a sentence of the packages' block, "2,400 packages, net 20,280 kg. Marks: GORIZONT / SPB / 1-2400": what
    // follows the word to the line's end; live run of 14 December read none off the supplier's invoice)
    else for (const x of rows) {
      const m = /(?:^|[.;,]\s+)(?:shipping marks|marks|маркировка)\s*[:：]\s*(\S.*)$/iu.exec(x.text.trim());
      if (m && /[\p{L}\d]{2}/u.test(m[1])) { put("marks", m[1].trim(), "box", Math.min(0.85, Math.min(...x.cells.map((c) => c.c)))); break; }
    }
  }
  // lines that don't say what their packages are, where the document's total does ("Total: 900 CARTONS")
  if (kind === "packing" && r.lines?.length && r.lines.every((l) => !l.kind)) {
    const total = tb?.total?.cells.find((c) => tb && colOf(tb.cols, c)?.k === "packages")?.s;
    // (the table's own "Packages" heading is a label too: every one is looked at)
    const k = [total, ...[...everyLabeled(rows, LABEL.packages!)].flatMap((f) => [f.s, f.label])].map(kindIn).find(Boolean);
    if (k) for (const l of r.lines) if (l.packages) l.kind = rv(k, 0.85);
  }
  // an invoice's total printed with its label below the goods ("Invoice total amount: 3,443.85", "Total due"): the
  // last one on the document, as freight, insurance and tax come before it; sure when it is the lines' sum
  if (kind === "invoice" && asked("total") && !r.total) {
    const money = (x: string) => amountIn(x.replace(/^[^\d-]*/, ""));
    const all = [...everyLabeled(rows, LABEL.total!, false, (x) => money(x) !== undefined)];
    // "Total facture  24.99  5.00  29.99": the line's last amount (net, tax, then the total)
    const f = all[all.length - 1], n = f && [f.s, ...(f.rest ?? [])].map(money).filter((x) => x !== undefined).pop();
    if (n !== undefined) {
      const sum = (r.lines ?? []).reduce((t, l) => t + Number(l.value?.value ?? 0), 0);
      put("total", n, Math.abs(n - sum) < 0.01 ? "checked" : f!.way, Math.min(Math.abs(n - sum) < 0.01 ? 1 : 0.85, f!.conf));
      const cur = /\b([A-Z]{3})\b/.exec(f!.s)?.[1];
      if (cur && CURRENCIES.has(cur) && !r.currency) put("currency", cur, "checked", f!.conf);
    }
  }
  // a declaration of one line whose table prints no value states it once for all ("Value: SAR 69,000.00 (USD 18,400.00)"):
  // the line's value and the total, in the currency it names first (manual run M5 F58)
  if (kind === "invoice" && r.lines?.length === 1 && !r.lines[0].value) {
    const v = labeled(rows, /^(value|declared value|customs value|fob value|statistical value|invoice value)$/, false, (x) => amountIn(x.replace(/^[^\d-]*/, "")) !== undefined);
    const n = v && amountIn(v.s.replace(/^[^\d-]*/, ""));
    if (n !== undefined && n !== null) {
      r.lines[0].value = rv(n, Math.min(0.85, v!.conf));
      if (asked("total") && !r.total) put("total", n, v!.way, Math.min(0.85, v!.conf));
      const cur = /\b([A-Z]{3})\b/.exec(v!.s)?.[1];
      if (cur && CURRENCIES.has(cur) && !r.currency) put("currency", cur, "checked", 0.85);
    }
  }
  // a delivery order listing its containers a row each under "Packages": the packages are the rows' sum, for its sender
  // to confirm (live run of 14 December read the first container's 1,200 of 2,400 as sure)
  if (kind !== "transport" && extra.includes("packages") && extra.includes("container")) {
    for (let i = 0; i < rows.length; i++) {
      const h = rows[i].cells.find((c) => fits(LABEL.packages!, c.s));
      if (!h) continue;
      const each: number[] = [];
      for (let j = i + 1; j < rows.length && rows[j].page === rows[i].page; j++) {
        const c = rows[j].cells.find((x) => overlap(x, h) > 0 || Math.abs(x.x0 - h.x0) < 12);
        const n = c && /^[\d\s.,]+$/.test(c.s.trim()) ? countIn(c.s) : undefined;
        if (n === undefined) break;
        each.push(n);
      }
      if (each.length > 1) { delete r.packages; put("packages", each.reduce((a, n) => a + n, 0), "added", 0.8); }
      break;
    }
  }
  if (kind === "transport" && tb) {
    for (const k of ["packages", "grossKg"] as const) {
      // the table's total, where it prints one; else the first figure in the column: a weight in kilograms, not the
      // volume printed in the same column ("10.33 M3"). A note listing several goods, each on its row with its own
      // figure and no total under them, states their sum: read as that, for the sender to confirm.
      const figure = k === "grossKg" ? kgIn : amountIn;
      const total = tb.total?.cells.filter((x) => colOf(tb.cols, x)?.k === k).pop(), t = total && figure(total.s);
      if (t !== undefined) { put(k, t, "box", Math.min(0.9, total!.c)); continue; }
      const cells = tb.body.flatMap((row) => row.cells.filter((x) => colOf(tb.cols, x)?.k === k)).filter((x) => k !== "grossKg" || !/m3|cbm|m³/i.test(x.s));
      // the goods rows: those holding a figure under the packages or the weight (a description's wrapped line, or a line
      // of prose under the table, holds none)
      const at = (row: Row, c: "packages" | "grossKg") => row.cells.find((x) => colOf(tb.cols, x)?.k === c && FIGURE.test(x.s.trim()) && (c !== "grossKg" || !/m3|cbm|m³/i.test(x.s)));
      // the packages printed in one run with the description, across both headings ("5,400 cartons Frozen whole…")
      const runIn = (row: Row) => k === "packages" ? row.cells.map((x) => ({ x, m: COUNTED.exec(x.s.trim()) })).find((y) => y.m && colOf(tb.cols, y.x)?.k === "desc") : undefined;
      // each row's own, under its heading or in that run (a waybill of four containers, "200 pallets Vitreous china…" over
      // "26 pallets Glazed ceramic…" on each: manual run M8 F88 read the first row's 200 for all 278)
      const of = (row: Row) => { const x = at(row, k); if (x) return figure(x.s); const y = runIn(row); return y ? countIn(y.m![1]) : undefined; };
      const each = tb.body.filter((row) => at(row, "packages") || at(row, "grossKg") || runIn(row)).map(of);
      if (each.length > 1 && each.every((n) => n !== undefined)) { put(k, each.reduce((a, n) => a! + n!, 0)!, "added", 0.8); continue; }
      const c = (k === "grossKg" ? cells.find((x) => /kg/i.test(x.s)) : undefined) ?? cells[0], n = c && figure(c.s);
      if (n !== undefined) { put(k, n, "box", Math.min(0.9, c!.c)); continue; }
      const run = tb.body.map(runIn).find(Boolean);
      if (run) put(k, countIn(run.m![1])!, "runOn", Math.min(0.9, run.x.c));
    }
  } else if (kind === "transport") {
    for (const k of ["packages", "grossKg"] as const) { const f = labeled(rows, LABEL[k]!, false, figureFirst), n = f && (k === "packages" ? countIn : kgIn)(f.s); if (n !== undefined) put(k, n, f!.way, Math.min(0.9, f!.conf)); }
  }
  if (kind === "transport" && (!r.grossKg || !r.packages)) {
    // a CMR blank's goods boxes (6 to 11): their headings on one line, the boxes' numbers and their headings in the
    // blank's other language on the lines under it, then the goods' own line, its packages counted in words ("48 KAP -
    // FOR DETAILS SEE INVOICE…") and its weight under "Вес брутто, кг"; the real shipments' run, 1 January 2027
    const hr = rows.findIndex((x) => x.cells.some((c) => fits(LABEL.grossKg!, c.s.trim())));
    const head = hr < 0 ? undefined : rows[hr].cells.find((c) => fits(LABEL.grossKg!, c.s.trim()));
    const goods = head && rows.slice(hr + 1, hr + 9).find((x) => x.page === rows[hr].page && x.cells.some((c) => overlap(c, head) > 0 && FIGURE.test(c.s.trim()) && kgIn(c.s) !== undefined));
    if (goods && !r.grossKg) { const c = goods.cells.find((x) => overlap(x, head!) > 0 && FIGURE.test(x.s.trim()))!; put("grossKg", kgIn(c.s)!, "box", Math.min(0.85, c.c)); }
    const counted = goods?.cells.map((c) => ({ c, m: COUNTED.exec(c.s.trim()) })).find((y) => y.m);
    if (counted && !r.packages) put("packages", countIn(counted.m![1])!, "box", Math.min(0.85, counted.c.c));
  }
  // a CMR's box 4, the place and date of taking over the goods, gives the date under or after its place ("Место / Ort
  // İZMİR", "Страна / Land TÜRKİYE", "Дата / Datum 14.05.2026"), and box 5 the documents attached ("Invoice : EX-118…
  // Date : 14.05.2026"): each read within its box, which ends at the next box's number left of its label (Convention on
  // the CMR, Art. 6 § 1(b) and (e)); the real shipments' run, 1 January 2027
  if (kind === "transport" && (asked("onBoard") || asked("attached"))) {
    const boxOf = (re: RegExp, date: boolean) => {
      const at = rows.findIndex((x) => x.cells.some((c) => fits(re, c.s.trim()) && (!date || /date|дата|\btag\b|datum|tarih/i.test(c.s))));
      if (at < 0) return [];
      // (the box's column ends where the blank's other column's labels start: box 18's "Оговорки и замечания перевозчика")
      const h = rows[at].cells.find((c) => fits(re, c.s.trim()))!, out: Row[] = [];
      // (a label with its value, "DATE: 14.03.2026", is the box's own line, not the other column's heading)
      const right = Math.min(Infinity, ...rows.slice(Math.max(0, at - 8), at + 11).filter((x) => x.page === rows[at].page).flatMap((x) => x.cells).filter((c) => c.x0 > h.x1 + 2 * rows[at].h && labelish(c.s.trim()) && !/:\s*$/.test(c.s) && !/\d/.test(c.s.trim().replace(/^\d{1,2}\s*[.)]?\s*/, ""))).map((c) => c.x0));
      for (let r = at + 1; r < Math.min(rows.length, at + 11) && rows[r].page === rows[at].page; r++) {
        if (r > at + 2 && rows[r].cells.some((c) => /^\d{1,2}$/.test(c.s.trim()) && c.x1 <= h.x0)) break;
        // (or where the next box's number and heading start the row in the box's column, "6. Marks No 7 Adedi …")
        if (rows[r].cells.some((c) => c.x0 <= h.x0 + 2 * rows[at].h && /^\d{1,2}\s*[.)]\s*\p{L}/u.test(c.s.trim()))) break;
        // (box 4's place and date end at the next field's label; box 5 lists documents by their own words, "Invoice :")
        if (date && rows[r].cells.some((c) => c.x0 < right && ALL.some((x) => x !== re && x !== LABEL.date && fits(x!, c.s.trim())))) break;
        out.push({ ...rows[r], cells: rows[r].cells.filter((c) => c.x0 < right) });
      }
      return out;
    };
    if (asked("onBoard")) {
      const c = boxOf(LABEL.pol!, true).flatMap((x) => x.cells).find((x) => dateIn(x.s)), d = c && dateIn(c.s);
      if (d) put("onBoard", d.s, "box", Math.min(0.85, d.conf, c!.c));
    }
    if (asked("attached")) {
      // (a label with its value on the cell, "DATE: 14.03.2026", is the document's: only a heading without a figure goes)
      const lines = boxOf(LABEL.attached!, false).map((x) => x.cells.filter((c) => !labelish(c.s.trim()) || /:\s*$/.test(c.s) || /\d/.test(c.s)).map((c) => c.s.trim()).join(" ").trim()).filter((x) => /\p{L}/u.test(x) && /\d/.test(x));
      if (lines.length) put("attached", lines.slice(0, 3).join("; "), "box", Math.min(0.85, ...boxOf(LABEL.attached!, false).flatMap((x) => x.cells.map((c) => c.c))));
    }
  }
  // a gross weight stated in the goods' own words, "115 cartons, HTI-DSK-1/115, 5,060 kg gross", where no box or column
  // heads it (manual run M5 F54)
  if (kind === "transport" && asked("grossKg") && !r.grossKg) {
    const m = /(\d[\d,.]*)\s*kgs?\s+gross\b/i.exec(text.replace(/\s+/g, " ")) ?? /\bgross(?: weight)?\s*[:\s]\s*(\d[\d,.]*)\s*kgs?\b/i.exec(text.replace(/\s+/g, " "));
    const n = m && kgIn(`${m[1]} kg`);
    if (n !== undefined && n !== null) put("grossKg", n, "prose", 0.85);
  }
  // the credit an invoice is drawn under: its label, else "documentary credit STB-ILC-26-001027" in the payment terms
  if (asked("creditRef")) {
    const REF = /^[A-Z0-9][A-Z0-9/.-]{4,}$/i;
    const f = labeled(rows, LABEL.creditRef!, false, (x) => REF.test(x.trim().split(/\s+/)[0]) && /\d/.test(x));
    // (a cell the line broke at a hyphen runs on in the cell under it: "Documentary credit STB-" over "ILC-26-0748, …")
    const runOn = rows.flatMap((row, i) => row.cells.filter((c) => /-$/.test(c.s.trim())).map((c) => {
      const under = rows[i + 1]?.cells.find((x) => Math.abs(x.x0 - c.x0) < 12 || overlap(x, c) > 0);
      return under ? `${c.s.trim()}${under.s.trim()}` : "";
    })).filter(Boolean);
    const flat = [text.replace(/-\n/g, "-"), ...runOn].join("\n").replace(/\s+/g, " ");
    // (or the payment term naming the credit once and its number after: "documentary credit at sight, …, credit
    // STB-ILC-26-1161")
    const m = /(?:documentary credit|letter of credit|\bl\/c|\blc|\bcredit)\s*(?:no\.?|number|ref\.?|#)?\s*[:.]?\s*([A-Z0-9][A-Z0-9/.-]{4,}\d[A-Z0-9/.-]*)/i.exec(flat);
    if (f) put("creditRef", f.s.trim().split(/\s+/)[0].replace(/[.,;]$/, ""), f.way, f.conf);
    else if (m) put("creditRef", m[1].replace(/[.,;]$/, ""), "prose", 0.85);
  }
  // a credit's amount ("Amount  USD 20,000.00", MT700's "Currency code, amount"), and its currency with it. An
  // amendment's is its new amount (MT707 field 34B), never the increase or decrease it states (fields 32B, 33B), whose
  // label can break before its last word ("Increase of documentary credit" over "amount"): unread where it prints none
  if (kind === "credit" && asked("total") && !r.total) {
    const changed = rows.some((x) => /\b(increase|decrease) of (the )?(documentary )?credit\b/i.test(x.text));
    const f = labeled(rows, /^((34b:?\s*)?new (documentary )?credit amount( after amendment)?|new amount)$/)
      ?? (changed ? undefined : labeled(rows, /^(amount|credit amount|amount of credit|currency code,? amount|maximum (credit )?amount|32b)$/)), n = f && amountIn(f.s);
    if (n !== undefined) {
      put("total", n, f!.way, f!.conf);
      const code = /\b([A-Z]{3})\b/.exec(f!.s)?.[1];
      if (code && CURRENCIES.has(code)) { delete (r as Record<string, unknown>).currency; put("currency", code, f!.way, f!.conf); }
    }
  }
  // the documents a credit calls for: the lines of its documents-required clause (MT700 field 46A)
  if (asked("calls")) {
    const at = rows.findIndex((x) => /^(46a:?\s*)?(documents required|required documents|documents called for|documents to be presented)\b/i.test(x.text.trim()));
    if (at >= 0) {
      // (the clause may start on its label's own line: "Documents required: signed commercial invoice; …")
      const head = rows[at].text.trim().replace(/^(46a:?\s*)?(documents required|required documents|documents called for|documents to be presented)\s*[:.]?\s*/i, "");
      const got: string[] = head ? [head] : [];
      // (as sure as the least sure word of its lines)
      let sure = head ? Math.min(...rows[at].cells.map((c) => c.c)) : 1;
      for (let i = at + 1; i < rows.length && rows[i].page === rows[at].page && got.length < 20; i++) {
        if (rows[i - 1].y - rows[i].y > 4 * Math.max(rows[i].h, rows[i - 1].h)) break;
        if (/^(47a|additional conditions|charges|period for presentation|this credit is subject)\b/i.test(rows[i].text.trim())) break;
        // a line the clause wrapped mid-phrase ("… health" over "certificate; CMR …") runs on; any other is its own item
        const t = rows[i].text;
        sure = Math.min(sure, ...rows[i].cells.map((c) => c.c));
        if (got.length && /^\p{Ll}/u.test(t.trim()) && !/[;.:]\s*$/.test(got[got.length - 1])) got[got.length - 1] += ` ${t.trim()}`;
        else got.push(t);
      }
      if (got.length) put("calls", got.join("; "), "box", Math.min(0.9, sure));
    }
  }
  // the insurance cover a credit calls for ("insurance certificate for 110 % of the CIF value")
  if (asked("cover")) {
    // ("110 %", or as a SWIFT message writes it, "110 PCT")
    const m = /insurance[^;\n]{0,80}?\b(1\d\d)\s*(?:%|pct\b|per ?cent\b)/i.exec(text) ?? /\b(1\d\d)\s*(?:%|pct\b|per ?cent\b)\s*(?:of\s+(?:the\s+)?)?(?:cif|cip|invoice)/i.exec(text);
    if (m) put("cover", Number(m[1]), "prose", 0.85);
  }
  // the bank a credit is available with ("Available with: Any bank, by negotiation"; MT700 field 41a)
  if (asked("availableWith")) {
    // (the bank by its whole name, "Bank of Ningbo, Trade Finance", up to how the credit is available; never what an OCR
    // leaves of the label, "... By": simulated runs, 29 November)
    const bankIn = (x: string) => x.split(/\bby (?:negotiation|payment|acceptance|def(?:erred)? payment|mixed p(?:ay)?me?nt)\b/i)[0].replace(/^(?:[\s.…,]*(?:with|by)\b)+/i, "").replace(/^[\s.…,]+|[\s.…,]+$/g, "").trim();
    const f = labeled(rows, /^((41a:?\s*)?available with( by)?|available with \.\.\. by \.\.\.|credit available with)$/, false, (x) => /\p{L}{3}/u.test(bankIn(x)));
    const bank = f && bankIn(f.s);
    if (bank) put("availableWith", /^any bank\b/i.test(bank) ? "Any bank" : bank, f!.way, f!.conf);
  }
  // a credit as amended: the amendment's number (MT707 field 26E, "Number of amendment")
  if (asked("amendment")) {
    const f = labeled(rows, /^((26E:?\s*)?number of amendment|amendment (no\.?|number))$/), n = f && /^\d{1,3}\b/.exec(f.s.trim());
    if (n) put("amendment", n[0], f!.way, f!.conf);
  }
  // the rules a credit is subject to (MT700 field 40E: "UCP LATEST VERSION", "EUCP LATEST VERSION")
  if (asked("rules")) {
    // (a credit that names eUCP's latest version beside UCP's is under eUCP, whichever it names first: RA-129)
    const m = /\bEUCP(?:URR)?\s+LATEST\s+VERSION\b/i.exec(text) ?? /\b(EUCP|UCP)(?:URR)?\s+LATEST\s+VERSION\b/i.exec(text);
    if (m) put("rules", `${/^EUCP/i.test(m[0]) ? "EUCP" : "UCP"} LATEST VERSION`, "prose", Math.min(0.9, sureOf(rows, m[0])));
    else if (/\beUCP\b/i.test(text)) put("rules", "EUCP LATEST VERSION", "prose", 0.6);
  }
  // an insurance certificate's sum insured, and its currency with it
  if (kind === "charges" && asked("total") && !r.total) {
    const f = labeled(rows, /^(sum insured|amount insured|insured amount|insured value|total sum insured)$/), n = f && amountIn(f.s);
    if (n !== undefined) {
      put("total", n, f!.way, f!.conf);
      const code = /\b([A-Z]{3})\b/.exec(f!.s)?.[1];
      if (code && CURRENCIES.has(code)) { delete (r as Record<string, unknown>).currency; put("currency", code, f!.way, f!.conf); }
    }
  }
  // a bank's advice or a bill in prose ("... bill of exchange for USD 206,700.00 at 90 days ..."): the first amount with
  // its currency code, read with low confidence for the sender to confirm
  // (a collection's draft in its own cell, broken over its lines, is the amount: "FWZ-BOE-26-0930, USD" over
  // "59,000.00, 60 days after sight"; the bank's charges its text names never are)
  if (extra.includes("total") && asked("total") && !r.total) {
    const d = labeled(rows, /^(draft|bill of exchange|draft amount|amount of the draft)$/, true);
    const m = d && /\b([A-Z]{3})\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+\.\d{2})\b/.exec(d.s.replace(/\s+/g, " "));
    if (m && CURRENCIES.has(m[1])) { put("total", Number(m[2].replace(/,/g, "")), "prose", 0.6); if (!r.currency) put("currency", m[1], "prose", 0.6); }
  }
  if ((kind === "charges" || extra.includes("total")) && asked("total") && !r.total) {
    const flat = text.replace(/\s+/g, " ");
    // (the amount the prose calls the total, where it does: "Total EUR 1,225.00"; else the first, never a rate: "EUR 3.10
    // per kg")
    const AMOUNT = /\b([A-Z]{3})\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+\.\d{2})\b/g;
    const all = [...flat.matchAll(AMOUNT)].filter((m) => CURRENCIES.has(m[1]) && !/^\s*(per|\/)\s/i.test(flat.slice(m.index! + m[0].length, m.index! + m[0].length + 6))
      && !(kind !== "charges" && /\b(charges?|commission|fees?)( of)?\s*$/i.test(flat.slice(Math.max(0, m.index! - 20), m.index))));
    const m = all.find((x) => /\btotal( amount| due| payable)?:?\s*$/i.test(flat.slice(Math.max(0, x.index! - 20), x.index))) ?? all[0];
    if (m) {
      put("total", Number(m[2].replace(/,/g, "")), "prose", 0.6);
      if (!r.currency) put("currency", m[1], "prose", 0.6);
    }
  }
  // a certificate's coverage: the batches, packages and net weight it names
  if (kind === "certificate") {
    const cov: NonNullable<Reading["covers"]> = {};
    const b = labeled(rows, /^(batch(es)?|batch no\.?|batch numbers?|lots?|lot no\.?|lot numbers?)$/);
    // a goods table with a batch column names a batch on every line, not only the first
    const bl = tb ? goodsLines(tb, origin).filter((l) => l.batch) : [];
    if (bl.length > 1) cov.batches = rv([...new Set(bl.map((l) => String(l.batch!.value)))].join(", "), Math.min(0.85, ...bl.map((l) => l.batch!.confidence)));
    else if (b) { const bt = batchOf(b.s, b.conf); if (bt) cov.batches = bt; }
    // the models it covers: labelled ("Models: HX-AC-18R32"), else its goods table's model column
    const m = labeled(rows, /^(models?|model no\.?|model numbers?|types?|type no\.?|type numbers?)$/);
    const tm = tb ? goodsLines(tb, origin).map((l) => l.model?.value).filter(Boolean) as string[] : [];
    // else as running text names them ("approves the following model: SM-A155F, SM-A155F/DS"), for the sender to check
    // (a model number has letters and digits: "SM-A155F", not a year or a count)
    const code = (x: string) => /[A-Za-z]/.test(x) && /\d/.test(x);
    const said = /\bmodels?(?:\s+(?:no\.?|numbers?))?\s*[:-]?\s*((?:[A-Za-z0-9][\w\-/.]*)(?:\s*(?:,|;|\band\b|&)\s*[A-Za-z0-9][\w\-/.]*)*)/i.exec(text.replace(/\s+/g, " "));
    const named = said ? said[1].split(/\s*(?:,|;|\band\b|&)\s*/i).map((x) => x.replace(/[.]+$/, "")).filter(code) : [];
    // (the table's model column over the one value under its heading read as a label: every row's model, M51)
    if (tm.length) cov.models = rv([...new Set(tm)].join(", "), 0.85);
    else if (m && /\d/.test(m.s)) cov.models = rv(m.s.trim(), Math.min(0.9, m.conf));
    else if (named.length) cov.models = rv([...new Set(named)].join(", "), 0.7);
    // the count with its thousands separators ("3,200 cases, 40,000 kg net" is 3,200 packages), however the kind is named
    // (a quantity stated as a weight, "27,000 kg" on an import permit, is the weight it covers, not a count of packages:
    // net, most likely, for the sender to confirm)
    const p = labeled(rows, either(/^(packages|number of packages|quantity|no\.? of packages|number and kind of packages)$/, KIND_LABEL));
    // ("40 TNE", the tonne by its trade code, is a weight too: manual run M9 F100 read it as 40 packages)
    const mass = p && /^\s*([\d][\d,.]*)\s*(kg|kgs|kgm|kilograms?|tonnes?|tne|t|mt|metric tons?)\b/i.exec(p.s);
    const pn = p && !mass ? countIn(p.s) : undefined;
    // (a goods table of several lines with their packages: all of them, never the first line's under the heading: C1 by
    // hand on Test, 8 November, a health certificate read as 1,350 cartons of 2,350)
    const lines = tb ? goodsLines(tb, origin) : [];
    const tp = lines.length > 1 && lines.every((l) => l.packages) ? lines.reduce((t, l) => t + Number(l.packages!.value), 0) : undefined;
    if (tp !== undefined) cov.packages = rv(tp, 0.85);
    else if (pn !== undefined) cov.packages = rv(pn, Math.min(0.9, p!.conf));
    // the latest production date it covers: the latest of its lines', never the first line's under the heading
    const made = lines.map((l) => l.produced?.value).filter((x): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}/.test(x)).sort();
    // (in place of the date read under the heading)
    if (asked("produced") && made.length > 1) (r as Record<string, ReadValue>).produced = rv(made[made.length - 1], 0.85);
    const net = /([\d][\d,.]*)\s*kg\s*net\b|net(?: weight)?[:\s]+([\d][\d,.]*)\s*kg/i.exec(text.replace(/\s+/g, " "));
    // (else a table of the goods it covers: the sum of its lines' net weights)
    //  (a line's quantity in kilograms is its weight: "18,000 kg" under Quantity)
    const kg = (l: ReturnType<typeof goodsLines>[number]) => l.netKg ? Number(l.netKg.value) : l.qty && /^(kg|kgs|kgm|kilograms?)$/i.test(String(l.unit?.value ?? "")) ? Number(l.qty.value) : undefined;
    const tl = tb ? goodsLines(tb, origin) : [], tn = tl.length && tl.every((l) => kg(l) !== undefined) ? tl.reduce((t, l) => t + kg(l)!, 0) : undefined;
    if (net) cov.netKg = rv(Number((net[1] ?? net[2]).replace(/,/g, "")), 0.85);
    else if (tn && tl.length > 1) cov.netKg = rv(tn, 0.85);
    else if (tn) cov.netKg = rv(tn, 0.85);
    else if (mass) cov.netKg = rv(Number(mass[1].replace(/,/g, "")) * (/^(kg|kgs|kilogram)/i.test(mass[2]) ? 1 : 1000), 0.6);
    if (Object.keys(cov).length) r.covers = cov;
  }
  // a certificate of origin stamped by its issuer, where it says so
  if (asked("legalised") && /\blegali[sz](ed|ation)\b/i.test(text)) put("legalised", true, "prose", 0.8);
  // the weight a surveyor's certificate states in its text ("cargo loaded, 5,000.000 metric tonnes net"), where no box
  // or table gives it: net or gross as it says, for the sender to confirm
  if (kind === "packing" && !r.netKg && !r.grossKg) {
    const flat = text.replace(/\s+/g, " ");
    for (const m of flat.matchAll(/(\d[\d,. ]*\d|\d)\s*(kgs?|kilograms?|mt|metric (?:tonnes?|tons?)|tonnes?|tons?)\s+(net|gross)\b/gi)) {
      const k = /^net/i.test(m[3]) ? "netKg" : "grossKg", n = kgIn(`${m[1]} ${m[2]}`);
      if (n !== undefined && asked(k) && !(k in r)) put(k, n, "prose", 0.7);
    }
  }
  // the charter party a charter party bill is subject to, by its date ("Freight payable as per charter party dated 2 Nov
  // 2026"; UCP 600 Art. 22 asks it of a bill under a credit): manual run M10 F106 left it empty
  if (asked("charterParty")) {
    const said = /\bcharter[- ]?party\s+dated\s+(.{6,24}?\d{4})\b/i.exec(text.replace(/\s+/g, " "));
    const d = said ? dateIn(said[1]) : undefined;
    if (d) put("charterParty", d.s, "prose", Math.min(0.85, d.conf, sureOf(rows, "charter")));
  }
  // a bill's freight, prepaid or payable at destination, under its box ("Freight" over "Prepaid", "FREIGHT PREPAID" in
  // its words): live run of 14 December left it to be picked
  if (asked("freight")) {
    // ("payable as per charter party", CONGENBILL's box: a charter's, said before "payable" reads as collect; audit Obs-9b)
    const how = (x: string) => (/as per charter[- ]?party|согласно чартер|по чартеру/i.test(x) ? "charter" : /\b(prepaid|pre-paid)\b|предоплач|оплачен/i.test(x) ? "prepaid" : /\b(collect|payable at destination)\b|к оплате в порту|оплата в порту/i.test(x) ? "collect" : undefined);
    const f = labeled(rows, /^(freight|freight (payable|terms|charges|payment)|фрахт|оплата фрахта|условия оплаты фрахта)$/, false, (x) => how(x) !== undefined);
    const said = f ? undefined : rows.find((x) => /\bfreight (prepaid|collect)\b|фрахт (оплачен|к оплате)/i.test(x.text));
    if (f) put("freight", how(f.s), f.way, Math.min(0.9, f.conf));
    else if (said) put("freight", how(said.text), "prose", Math.min(0.85, ...said.cells.map((c) => c.c)));
  }
  // a paper bill's originals issued, the full set its own box states ("3 (three)", "THREE (3)", "3/3")
  if (asked("originals")) {
    const f = labeled(rows, LABEL.originals!, false, (x) => originalsIn(x) !== undefined), n = f && originalsIn(f.s);
    if (n) put("originals", n, f!.way, Math.min(0.95, f!.conf));
  }
  for (const k of ["packages", "grossKg", "netKg"] as const) if (asked(k) && !(k in r)) { const f = labeled(rows, LABEL[k]!, false, figureFirst), n = f && (k === "packages" ? countIn : kgIn)(f.s); if (n !== undefined) put(k, n, f!.way, Math.min(0.9, f!.conf)); }
  // an invoice of one line whose header states the shipment's packages and weights ("Packages: 240 cartons", "Gross / net
  // weight: 8,160 kg / 7,200 kg"): that line's, for the sender to confirm (manual run M2 F30 left them to be typed, and the
  // packing list asked for until they were)
  if (kind === "invoice" && r.lines?.length === 1) {
    const l = r.lines[0];
    if (!l.packages) {
      const f = labeled(rows, LABEL.packages!, false, figureFirst), n = f && countIn(f.s);
      if (n) { l.packages = rv(n, Math.min(0.85, f!.conf)); const k = kindIn(f!.s) ?? kindIn(f!.label); if (k && !l.kind) l.kind = rv(k, 0.85); }
    }
    const both = labeled(rows, /^(gross\s*\/\s*net weight|gross and net weight|gross\s*\/\s*net weight \(kgs?\)|g\.?\s?w\.?\s*\/\s*n\.?\s?w\.?)$/, false, (x) => /^\d[^/]*\/\s*\d/.test(x.trim()));
    const [g, n] = both ? both.s.split("/").map((x) => kgIn(/\d\s*(kgs?|t|mt|tonnes?)\b/i.test(x) ? x : `${x.trim()} kg`)) : [];
    if (!l.grossKg && g) l.grossKg = rv(g, Math.min(0.85, both!.conf));
    if (!l.netKg && n) l.netKg = rv(n, Math.min(0.85, both!.conf));
    for (const k of ["grossKg", "netKg"] as const) if (!l[k]) { const f = labeled(rows, LABEL[k]!, false, figureFirst), w = f && kgIn(f.s); if (w) l[k] = rv(w, Math.min(0.85, f!.conf)); }
    // or in its own words, "150 packages, net 3,300 kg, gross 3,750 kg" ("нетто 3 300 кг, брутто 3 750 кг"): read as
    // stating no weight, the invoice went back beside the waybill that had the weight wrong (demo-3 run, 1 December)
    const flat = text.replace(/\s+/g, " ");
    for (const [k, word] of [["grossKg", "gross|брутто"], ["netKg", "net|нетто"]] as const) if (!l[k]) {
      const m = new RegExp(`(?:^|[^\\p{L}])(?:${word})(?: weight)?:? (\\d[\\d,.  ]*\\d|\\d) ?(?:kgs?|кг)(?!\\p{L})`, "iu").exec(flat);
      const w = m ? kgIn(`${m[1]} kg`) : undefined;
      if (w) l[k] = rv(w, 0.85);
    }
  }
  // a packing list that gives its packages and weights only in total, its lines carrying none and its table no total row
  // ("TOTAL GROSS WEIGHT, KGS : 2.180,00" under lines of codes and counts): its totals as labelled, which stand for its
  // lines' (entry-rules.ts totalsOnly, RD-09)
  if (kind === "packing" && r.lines?.length && r.lines.every((l) => !l.packages && !l.grossKg && !l.netKg))
    for (const k of ["packages", "grossKg", "netKg"] as const) if (!r[k]) {
      const f = labeled(rows, LABEL[k]!, false, figureFirst), n = f && (k === "packages" ? countIn : kgIn)(f.s);
      if (n) put(k, n, f!.way, Math.min(0.85, f!.conf));
    }
  return Object.fromEntries(Object.entries(r).filter(([k]) => k === "lines" || k === "covers" || asked(k as Scalar))) as Reading;
}

/** The number of originals a bill's box states, one to nine: as a figure ("3", "3 (three)", "3/3") or a word ("THREE"). */
const ORIGINAL_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, "واحد": 1, "اثنان": 2, "ثلاثة": 3, "ثلاث": 3, "أربعة": 4 };
export function originalsIn(s: string): number | undefined {
  const t = s.trim().toLowerCase();
  const d = /^0?([1-9])(?:\s*\/\s*\1)?(?!\d)/.exec(t) ?? /^[^\d(]{0,12}\(\s*0?([1-9])\s*\)/.exec(t);
  if (d) return Number(d[1]);
  const w = /^\(?\s*([a-z]+|[\u0600-\u06ff]+)/.exec(t);
  return w ? ORIGINAL_WORDS[w[1]] : undefined;
}

/** The fields each kind of form asks, and the goods lines' fields: reader/fields.ts's, one list for both readers (manual run
 * 5, M61: the invoice's batches and dates were added to one copy and dropped by the other). */
const FIELDS = SCALARS, LINE = LINE_FIELDS;

// ---------------------------------------------------------------- a customs declaration's printout

/** The labels a declaration's registration number is printed under (the customs system's printout, the release decision). */
const DECL_NO = /^((регистрационный )?(номер|№) (дт|декларации( на товары)?|таможенной декларации)|дт( №| no)?|декларация на товары( №| no)?|(customs |goods )?declaration (no|nr|number|#)\.?|(dt |declaration )?registration (no|number)\.?|dec\.? ?no\.?)$/u;
/** A goods declaration's registration number as customs gives it (box A): the customs office's code, the day of
 * registration (DDMMYY) and its number that day, "10228020/231126/3012345" (Решение Комиссии ТС № 257, графа А). */
const DT_NO = /(?<![\d/])\d{8}\/\d{6}\/\d{7}(?![\d/])/;

/**
 * The declaration number on a printout of a filed declaration (the customs system's page, saved or photographed): read by the
 * same fixed rules as any document, for the broker to check before it is recorded. Nothing found reads as nothing.
 */
export async function readDeclarationNo(bytes: Buffer, ocr?: OcrConfig, fetcher?: typeof fetch): Promise<{ number?: string; conf?: number }> {
  const t = await pdfText(bytes).catch(() => null);
  let lines = t?.lines ?? [];
  if (ocr && !hasText({ pages: 0, lines, text: lines.map((l) => l.text).join("\n") })) {
    const o = await ("local" in ocr ? engineText(bytes, undefined, t?.raw && t.sizes ? { raw: t.raw, sizes: t.sizes } : undefined) : ocrText(ocr, bytes, undefined, fetcher)).catch(() => null);
    if (o) lines = o.lines;
  }
  const rows: Row[] = lines.map((l) => ({ page: l.page, y: l.y, h: Math.max(...l.words.map((w) => w.h)), cells: cellsOf(l), text: l.text }));
  const no = labeled(rows, DECL_NO, false, reference) ?? labeled(rows, DECL_NO, true, reference);
  const n = no?.s.split(/\s+/)[0].replace(/^[#:№]+/, "").trim();
  if (n && declarationNoOk(n)) return { number: n, conf: no!.conf };
  // (no label: the number in box A, by its own shape)
  const row = rows.find((r) => DT_NO.test(r.text) && declarationNoOk(DT_NO.exec(r.text)![0]));
  return row ? { number: DT_NO.exec(row.text)![0], conf: Math.min(0.9, ...row.cells.map((c) => c.c)) } : {};
}

