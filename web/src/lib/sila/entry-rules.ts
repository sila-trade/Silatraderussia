// The document form's rules, apart from its screen (components/sila/entry.tsx): where a form starts, what it asks and
// refuses, and what it sends. In the core, so the rules are tested where they are kept.
import { countOf, msg, renderBi } from "./msg";
import { homeAt, homeDay } from "../format";
import type { Entered } from "./actions";
import { DOC_GROUPS, incotermOf, isBill, POSTS, TRANSPORT_ITEMS } from "./catalog";
import { amendmentsWaiting, asksBank, creditDoc, docOf, fileCodeAt, isOpen } from "./engine";
import { fromQuestion, rowDoc, rowDocId } from "./rows";
import { clock } from "./env";
import { validIban } from "./parties";
import { type Bi, lowerFirst, ruOf } from "../i18n";
import { docFields, STATES_AMOUNT, stillNeeded, valueAt } from "./doc-fields";
import { overLimit } from "./limits";
import { ENTERED_MAX, LINE_MAX, type ChecklistItem, type Doc, type DocType, type Line, type Payment, type Shipment, type State } from "./types";
import { amendmentOf, amendmentState } from "./money";

export const { commercial: COMMERCIAL, packing: PACKING, sea: SEA, air: AIR, road: ROAD, certificate: CERTIFICATE, paper: PAPER, coversGoods: COVERS_GOODS, charges: CHARGES } = DOC_GROUPS as Record<string, DocType[]>;
/** What a certificate's form asks of what it covers (entry.tsx): the goods' packages, net weight and batches; a
 * certificate of analysis' batches; a conformity document's models. Autofill fills only these: the reader may find
 * more in a document ("model CA-18W" in an approval's text), which no box of that form shows. */
export const coversOn = (t: DocType): ("packages" | "netKg" | "batches" | "models")[] => [
  ...(COVERS_GOODS.includes(t) ? ["packages", "netKg", "batches"] as const : t === "COA" ? ["batches"] as const : []),
  ...(["DOCONF", "TYPE"].includes(t) ? ["models"] as const : []),
];
export const TRANSPORT = [...SEA, ...AIR, ...ROAD];

/**
 * Where Autofill matches a document's places to Sila's lists, and from which country the goods leave: a transport
 * document's place of loading and discharge, and the voyage an insurance certificate or policy covers (its signature
 * waits on both places picked from the list, so a voyage read but left unmatched held a supplier on Test, W3).
 */
export function voyagePlaces(type: DocType, s?: Pick<Shipment, "origin" | "mode">): { from: string; air: boolean } | undefined {
  const insured = type === "INSCERT" || type === "INSPOL";
  if (!s || !(TRANSPORT_ITEMS.includes(type) || insured)) return undefined;
  return { from: s.origin.from ?? s.origin.country, air: (DOC_GROUPS.air as DocType[]).includes(type) || (insured && s.mode === "air") };
}

export type Kind = "invoice" | "packing" | "origin";
/** A weight certificate weighs goods in bulk (catalog.ts B-WEIGHT): each line's weight, no packages, kind or marks (D217,
 * D245). */
export const weighsOnly = (t: DocType) => t === "WEIGHT";
export const kindOf = (t: DocType): Kind | undefined => (COMMERCIAL.includes(t) || t === "EXPORTDECL" ? "invoice" : PACKING.includes(t) ? "packing" : t === "COO" ? "origin" : undefined);
/** A proforma's line asks what the offer is: the goods, how many, at what price; their code and origin are the commercial invoice's. */
export const bareLine = (type: DocType) => type === "PROFORMA";
/**
 * Whether a document's form asks a line's code: where the file gives that line none, where the sender's differs from the
 * file's in its first six digits, and on every line once the document lists more lines than the file has codes, the
 * file's codes then going by place and each line being its sender's to name (manual run M8 F80: line 1 hid its code
 * where line 2, of the same code, showed it).
 */
export const asksLineCode = (type: DocType, codes: string[], lines: { hs: string }[], i: number) =>
  !bareLine(type) && (!codes[i] || lines.length > codes.length || (!!lines[i]?.hs && lines[i].hs.slice(0, 6) !== codes[i].slice(0, 6)));
export const blank = (origin: string): Line => ({ desc: { en: "", ru: "" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin });
export const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The form's starting point: empty, but for who the uploader is where the document names them (its own company on its
 * papers, the bank issuing a credit; by air, Russia's one airport). The file's goods, parties, ports and dates, and other
 * documents' figures, stay out: the sender types or confirms what this document says.
 */
export function startEntry(type: DocType, s: Shipment, st: Pick<State, "docs" | "orgs">, org?: string, rule?: string): Entered {
  const e: Entered = { number: "" };
  const k = kindOf(type);
  if (k) Object.assign(e, { lines: [blank("")] });
  if (k === "invoice") Object.assign(e, { currency: "", incoterm: "" });
  // a proforma asks only what is done on it before shipment (asksBank): the rest is the commercial invoice's, and the
  // payment terms are the sale's own, as the document words them (the owner, 31 October and 1 November)
  // the importer's transfer: how much, in which currency, to which account (checked against the proforma)
  if (type === "SETTLE") Object.assign(e, { currency: "", payAccount: "" });
  // a certificate of analysis names the batches it reports on
  if (type === "COA") Object.assign(e, { covers: { batches: [] } });
  // a delivery order states the carrier's free time: the declaration's documents are due by its last day
  if (type === "DO") Object.assign(e, { freeUntil: "", issuingBody: "", against: "", container: "" });
  if (type === "DO1") Object.assign(e, { storedOn: "", warehouse: "", svhNo: "", controlPost: "", against: "" });
  if (k === "packing") Object.assign(e, { marks: "" });
  // a document of origin in the form the file asks for it (a certificate on form A), which its sender can change
  if (k === "origin") Object.assign(e, { issuedIn: "", issuingBody: "", ...(rule === "O-COO-A" ? { form: "a" } : {}) });
  // the transit declaration the goods came on from where they entered the Union: where, and which customs office
  if (type === "ENTRYDECL") Object.assign(e, { issuedIn: "", issuingBody: "", entryPost: "" });
  // (by air the destination is Russia's one airport, whatever the waybill's sender would pick: it is filled in)
  const airport = AIR.includes(type) ? Object.values(POSTS).filter((p) => p.mode === "air") : [];
  // (by road the border post the file arrives at: a CMR names where the goods are delivered, rarely the post they enter
  // by, so the form starts from the file's own; manual runs 07 and 10)
  const post = ROAD.includes(type) && s.post && POSTS[s.post]?.mode === "land" ? POSTS[s.post] : undefined;
  if (TRANSPORT.includes(type)) Object.assign(e, {
    container: "", pol: "", pod: "", ...(airport.length === 1 ? { pod: airport[0].name.en, podCode: airport[0].locode } : {}),
    ...(post ? { pod: post.name.en, ...(post.locode ? { podCode: post.locode } : {}) } : {}),
    ...(SEA.includes(type) ? { vessel: "", voyage: "" } : {}), ...(AIR.includes(type) ? { flight: "" } : {}), ...(ROAD.includes(type) ? { plate: "", trailer: "" } : {}),
  });
  if (CERTIFICATE.includes(type)) Object.assign(e, { issuingBody: "", validUntil: "" });
  // the freight and the insurance premium, in the currency their own invoice or policy states
  if (CHARGES.includes(type)) Object.assign(e, { issuingBody: "", currency: "" });
  if (COVERS_GOODS.includes(type)) Object.assign(e, { covers: {} });
  if (type === "HEALTH" || type === "VET") Object.assign(e, { verifyRef: "", produced: "" });
  // a type approval covers every unit of the types it names
  if (type === "TYPE") Object.assign(e, { covers: { models: [] } });
  // a declaration of conformity: what it rests on (Decision No. 44 of the EEC Council: its schemes), the report or certificate behind it
  if (type === "DOCONF") Object.assign(e, { body: "", ter: { number: "", tested: "" }, covers: { models: [] } });
  if (PAPER.includes(type) && org) Object.assign(e, { holder: org, issuingBody: "", validUntil: "" });
  // a letter of credit states its own terms, its issuing bank among them
  if (type === "LC") Object.assign(e, { issuingBody: "", currency: "", latestShipment: "", validUntil: "", availableWith: "", calls: [] });
  // the bank's advice states what it asks and by when
  if (type === "BANKADV") Object.assign(e, { currency: "", validUntil: "" });
  if (STATES_AMOUNT[type]) e.currency ??= "";
  return e;
}

/** The documents whose form asks the amount they state, and its currency: the table's (doc-fields.ts). */
export { STATES_AMOUNT };

/**
 * The version a new upload of a row starts its form from. An amendment of a credit starts from the credit in force (from
 * the last amendment still waiting for the beneficiary, while some wait), as the bank's own form does (D438, QA CF-04); a
 * document customs or an agency asked for again, from the one on the file. A correction, or a new version of a document
 * sent, starts from nothing but what Sila reads from the new file: a value it doesn't read starts empty, never the old
 * version's, which the sender would send again unseen (the owner, 21 December 2026, RA-105).
 */
export function uploadStartsFrom(st: Pick<State, "docs">, s: Shipment, it: ChecklistItem): Doc | undefined {
  if (it.type === "LC" && !isOpen(it) && rowDocId(it)) return amendmentsWaiting(st, s).at(-1) ?? creditDoc(st, s) ?? rowDoc(st, it);
  return fromQuestion(it) && it.type !== "OTHER" ? docOf(st, s, it.type) : undefined;
}

/** A start from a version on the file (uploadStartsFrom), as its sender stated it. */
export function fromPrevious(e: Entered, prev: Doc): Entered {
  const out: Record<string, unknown> = { ...e };
  const was = prev as unknown as Record<string, unknown>;
  // what the form adds up from the goods lines (an invoice's total, a packing list's weights) is added up again from the
  // corrected lines, never carried over from the version it replaces
  const summed = kindOf(prev.type) === "invoice" || kindOf(prev.type) === "packing" ? ["total", "packages", "grossKg", "netKg"] : [];
  for (const k of ["number", "currency", "incoterm", "total", "packages", "grossKg", "netKg", "vessel", "voyage", "flight", "plate", "trailer", "attached", "container", "seal", "shipper", "notify", "freight", "against", "warehouse", "svhNo", "controlPost", "entryPost", "issuedIn", "form", "lines",
    "consignee", "covers", "legalised", "retro", "holder", "producer", "producerName", "verifyRef", "body", "calls", "polCode", "podCode", "creditRef", "premium", "cover", "availableWith", "availableBy", "tenorDays", "tenorFrom", "transferable", "rules", "presentationDays", "tolerance", "partials", "transship", "transshipAt", "shutOut", "shutOutBill", "consigneeAsked", "charterParty", "marks", "payBank", "payBic", "payAccount", "transitNo", "procedure", "unk", "applicant", "species", "appendix", "regs", "establishment", "establishments",
    "driver", "held", "orderedBy", "carriedBy", "grantee", "itemCode", "decisionNo", "itemName", "holderInn", "declPost"]) {
    if (summed.includes(k)) continue;
    const v = was[k];
    if (v !== undefined && v !== null && v !== "" && !(k === "lines" && !(v as unknown[]).length)) out[k] = JSON.parse(JSON.stringify(v));
  }
  for (const k of ["date", "onBoard", "validUntil", "produced", "inspectedAt", "latestShipment", "creditBy", "freeUntil", "storedOn"]) if (typeof was[k] === "string" && was[k]) out[k] = homeDay(was[k] as string);
  if (prev.ter) out.ter = { number: prev.ter.number, tested: homeDay(prev.ter.tested) };
  for (const k of ["issuingBody", "pol", "pod"] as const) if (prev[k]?.en) out[k] = prev[k]!.en;
  // a new version of a credit says whether it amends it (the bank's amendment number) or corrects the upload; an
  // amendment that waits for the beneficiary is corrected by sending it again, under its own number (D438)
  if (prev.type === "LC") out.amendment = amendmentState(prev) === "pending" ? amendmentOf(prev)!.no : "";
  return out as Entered;
}

/** What has to be there before the sender can sign: the number, and for goods documents, goods lines that hold up. */
/** The fields as the form names them, for one longer than Sila takes (ENTERED_MAX, LINE_MAX). */
export const FIELD_NAMES: Record<keyof typeof ENTERED_MAX | keyof typeof LINE_MAX, [string, string]> = {
  number: ["The number", "Номер"], incoterm: ["The Incoterm", "Условия поставки (Инкотермс)"], vessel: ["The vessel", "Судно"], voyage: ["The voyage", "Рейс судна"],
  flight: ["The flight", "Авиарейс"], plate: ["The plate", "Госномер"], trailer: ["The trailer", "Прицеп"], attached: ["The documents attached", "Приложенные документы"], container: ["The containers", "Контейнеры"], seal: ["The seals", "Пломбы"], shipper: ["The shipper", "Отправитель"], against: ["The bill it is issued against", "Документ, по которому выдан"], warehouse: ["The warehouse", "Склад"], svhNo: ["The number of the warehouse's register document", "Номер документа о включении склада в реестр"], controlPost: ["The post of actual control", "Пост фактического контроля"], entryPost: ["The customs office the goods entered the Union by (its code)", "Таможенный орган, через который товары въехали в Союз (его код)"], notify: ["The notify party", "Уведомляемое лицо"], issuingBody: ["The issuing body", "Выдавший орган"],
  producerName: ["The producer", "Производитель"], verifyRef: ["The verification code", "Код проверки"], body: ["The body", "Орган"],
  pol: ["The place of loading", "Место погрузки"], pod: ["The place of discharge", "Место выгрузки"], creditRef: ["The credit's reference", "Номер аккредитива"],
  buyerName: ["The buyer", "Покупатель"], availableWith: ["Available with", "Исполняющий банк"], rules: ["The rules", "Правила"], amendment: ["The amendment", "Изменение"],
  marks: ["The shipping marks", "Маркировка"], payBank: ["The bank", "Банк"], payAccount: ["The account", "Счет"], transitNo: ["The transit declaration's number", "Номер транзитной декларации"], procedure: ["The customs procedure", "Таможенная процедура"], transshipAt: ["The port of transshipment", "Порт перегрузки"], shutOutBill: ["The bill for the rest", "Коносамент на остаток"], unk: ["The unique contract number", "УНК"], applicant: ["The applicant", "Заявитель"], regs: ["The technical regulations", "Технические регламенты"], establishment: ["The establishment", "Предприятие"], establishments: ["The establishments", "Предприятия"], species: ["The species", "Виды"],
  driver: ["The driver", "Водитель"], orderedBy: ["Who orders the carriage", "Заказчик перевозки"], carriedBy: ["The carrier", "Перевозчик"], grantee: ["Who it is given to", "Кому выдана"], itemCode: ["The item's code", "Код изделия"], decisionNo: ["The decision's number", "Номер решения"], itemName: ["The item's name", "Наименование изделия"], holderInn: ["The holder's INN", "ИНН лица, которому выдано решение"], declPost: ["The customs office of declaration", "Таможенный орган декларирования"],
  desc: ["The description", "Описание"], unit: ["The unit", "Единица"], batch: ["The batch", "Партия"], model: ["The model", "Модель"], maker: ["The maker", "Производитель"], brand: ["The trademark", "Товарный знак"], specs: ["The characteristics", "Характеристики"],
};
/** The first field longer than Sila takes, with its line where it is a line's. */
export function tooLong(e: Entered): { key: keyof typeof FIELD_NAMES; max: number; line?: number } | undefined {
  for (const [k, max] of Object.entries(ENTERED_MAX) as [keyof typeof ENTERED_MAX, number][]) {
    const v = (e as Record<string, unknown>)[k];
    if (typeof v === "string" && v.length > max) return { key: k, max };
  }
  for (const [i, l] of (e.lines ?? []).entries()) for (const [k, max] of Object.entries(LINE_MAX) as [keyof typeof LINE_MAX, number][]) {
    const v = k === "desc" ? l.desc.en : (l as Record<string, unknown>)[k];
    if (typeof v === "string" && v.length > max) return { key: k, max, line: i };
  }
}

export function entryProblem(type: DocType, e: Entered, tx: (en: string, ru?: string) => string, codes: string[] = [], seller = false, payment?: Payment): string | null {
  // as the server holds them: a field that ran on (a reading of a whole routing as its flight) is shortened before signing
  const long = tooLong(e);
  if (long) {
    const [en, ru] = FIELD_NAMES[long.key];
    return tx(`${long.line !== undefined ? `Line ${long.line + 1}: ` : ""}${long.line !== undefined ? lowerFirst(en) : en} is longer than Sila takes (${countOf("character", long.max).en}): shorten it.`,
      `${long.line !== undefined ? `Строка ${long.line + 1}: ` : ""}поле «${ru}» длиннее, чем принимает Sila (${ruOf(countOf("character", long.max))}): сократите его.`);
  }
  const over = overLimit(e, tx);
  if (over) return over;
  // what signing needs and is empty, field by field, as the document's table has it (doc-fields.ts): its number first
  const needs = stillNeeded({ type, value: e, payment, seller });
  const said = (x?: { say: Bi }) => (x ? tx(x.say.en, x.say.ru) : null);
  if (needs[0]?.key === "number") return said(needs[0]);
  // as the server holds them: an amount, a weight or a count is never below nought (registry.ts money), whatever the box lets be typed
  const below = docFields(type).find((r) => r.widget === "number" && Number(valueAt(e, r.key)) < 0);
  if (below) { const l = below.label({ type, value: e, payment, seller }); const m = renderBi(msg("entry.negative", { field: { text: l } })); return tx(m.en, ruOf(m)); }
  // as the server holds it: a document isn't dated after today (a day's grace for an issuer ahead of Moscow)
  if (e.date && e.date.slice(0, 10) > homeDay(new Date(clock() + 864e5).toISOString())) return tx("The document is dated after today: correct the date to sign it.", "Документ датирован будущим числом: исправьте дату, чтобы подписать его.");
  const k = kindOf(type);
  if (k) {
    const lines = e.lines ?? [];
    if (!lines.length) return tx("Add the goods lines the document lists.", "Добавьте товарные строки, указанные в документе.");
    // a line of the file's goods has the file's code (picked from the ТН ВЭД): one is checked only where the
    // document gives it, and asked only for a line the file doesn't have
    const negative = lines.findIndex((l) => [l.qty, l.unitPrice, l.value, l.netKg, l.grossKg, l.packages].some((x) => x < 0));
    if (negative >= 0) { const m = renderBi(msg("entry.negativeLine", { n: { code: `${negative + 1}` } })); return tx(m.en, ruOf(m)); }
    const bad = lines.findIndex((l, i) => !l.desc.en.trim() || (!bareLine(type) && badCode(k, l.hs, fileCodeAt(codes, codes, i, l.hs))));
    if (bad >= 0) return bareLine(type) ? tx(`Line ${bad + 1}: a description.`, `Строка ${bad + 1}: описание.`) : fileCodeAt(codes, codes, bad, lines[bad].hs) || k === "packing"
      ? tx(`Line ${bad + 1}: a description, and the HS code (6 to 10 digits) where the document gives one.`, `Строка ${bad + 1}: описание и код ТН ВЭД (от 6 до 10 цифр), если он указан в документе.`)
      : tx(`Line ${bad + 1}: a description and an HS code of 6 to 10 digits.`, `Строка ${bad + 1}: описание и код ТН ВЭД от 6 до 10 цифр.`);
    // a certificate of origin states where each line's goods come from; the commercial invoice does unless a certificate
    // of origin states it (ТК ЕАЭС ст. 108: one is then asked of its sender, engine.ts reorigin); a proforma
    // isn't asked it
    const noOrigin = k === "packing" || type === "INV" || bareLine(type) ? -1 : lines.findIndex((l) => !l.origin);
    if (noOrigin >= 0) return tx(`Line ${noOrigin + 1}: pick the country of origin.`, `Строка ${noOrigin + 1}: выберите страну происхождения.`);
    if (k === "invoice" && lines.some((l) => !(l.qty > 0) || !(l.value > 0))) return tx("Each line needs its quantity and value.", "В каждой строке нужны количество и стоимость.");
    // (a weight certificate weighs goods in bulk, which come in no packages: its weight, net as a draft survey gives it or gross)
    if (weighsOnly(type) && lines.some((l) => !(l.grossKg > 0) && !(l.netKg > 0))) return tx("Each line needs its weight.", "В каждой строке нужен вес.");
    if (k === "packing" && !weighsOnly(type) && !totalsOnly(e) && lines.some((l) => !(l.packages > 0) || !(l.grossKg > 0))) return tx("Each line needs its packages and gross weight, or state the packages and gross weight in total for the document.", "В каждой строке нужны места и вес брутто, или укажите места и вес брутто всего по документу.");
    // the gross weight is the goods and their packing: never less than the net (manual run E1 again: a packing list read
    // as printed, 13,976 kg gross against 14,400 net on one line, was signed into the file)
    const light = lines.findIndex((l) => l.grossKg > 0 && l.netKg > 0 && l.grossKg < l.netKg);
    if (light >= 0) { const m = renderBi(msg("entry.grossBelowNet", { n: { code: `${light + 1}` } })); return tx(m.en, ruOf(m)); }
  }
  if (e.incoterm?.trim() && !incotermOf(e.incoterm).rule) return tx("Pick the Incoterm the document names.", "Выберите условия поставки Инкотермс, указанные в документе.");
  if (needs.length) return said(needs[0]);
  if (TRANSPORT.includes(type) && e.pol?.trim() && !e.polCode) return tx("Pick the place it was loaded at from the list.", "Выберите место погрузки из списка.");
  if ((type === "INSCERT" || type === "INSPOL") && ((e.pol?.trim() && !e.polCode) || (e.pod?.trim() && !e.podCode && !homePost(e.pod)))) return tx("Pick the places of the voyage from the list.", "Выберите пункты рейса из списка.");
  // an IBAN carries its own check digits: one that fails them has a mistyped character
  if (e.payAccount?.trim() && /^[A-Z]{2}\d{2}/i.test(e.payAccount.trim()) && !validIban(e.payAccount)) return tx("The IBAN's check digits don't match: check each character.", "Контрольные цифры IBAN не совпадают: проверьте каждый знак.");
  if (e.payBic?.trim() && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(e.payBic.trim().toUpperCase())) return tx("A SWIFT code is 8 or 11 letters and digits: bank, country, place, and an optional branch.", "Код SWIFT состоит из 8 или 11 букв и цифр: банк, страна, город и необязательный филиал.");
  if ((type === "INSCERT" || type === "INSPOL") && (e.total !== undefined || e.premium !== undefined) && !e.currency) return tx("Enter the currency of the amounts.", "Укажите валюту сумм.");
  if ((type === "INSCERT" || type === "INSPOL") && e.premium !== undefined && !(Number(e.premium) >= 0)) return tx("Enter the premium's amount.", "Укажите сумму страховой премии.");
  if (type === "LC" && e.latestShipment && e.latestShipment > e.validUntil!) return tx("The latest shipment date is after the expiry.", "Последняя дата отгрузки позже даты истечения срока аккредитива.");
  if (type === "LC" && e.cover !== undefined && !(Number(e.cover) >= 100 && Number(e.cover) <= 200)) return tx("The insurance cover is a percentage from 100 to 200.", "Страховое покрытие — процент от 100 до 200.");
  return null;
}
/** A packing list that states its packages and gross weight in total: its lines needn't each (many give them only in
 * total, or by code; the broker splits them for the declaration: RD-09). */
const totalsOnly = (e: Entered) => (e.packages ?? 0) > 0 && (e.grossKg ?? 0) > 0;
/** A goods line's code is wrong when given and not 6 to 10 digits, or missing where neither the file nor a packing list has one. */
export const badCode = (k: Kind, hs: string, file?: string) => (hs ? !/^\d{6,10}$/.test(hs) : k !== "packing" && !file);
/** The codes of the file's goods, line by line: a document's line at the same place is that line. */
export const fileCodes = (s?: Pick<Shipment, "lines">) => s?.lines.map((l) => l.hs) ?? [];

/** The fields the sender still has to fill before signing, as `entryProblem` asks them (a goods line's as
 * `lines.<i>.<field>`): marked red on the form until they're filled. */
export function entryMissing(type: DocType, e: Entered, codes: string[] = [], payment?: Payment): string[] {
  // (the goods lines first, each field of each line; then every field the document's table needs and is empty)
  const out: string[] = [];
  const k = kindOf(type);
  if (k) (e.lines ?? []).forEach((l, i) => {
    if (!l.desc.en.trim()) out.push(`lines.${i}.desc`);
    if (!bareLine(type) && badCode(k, l.hs, fileCodeAt(codes, codes, i, l.hs))) out.push(`lines.${i}.hs`);
    if (k !== "packing" && type !== "INV" && !bareLine(type) && !l.origin) out.push(`lines.${i}.origin`);
    if (k === "invoice") { if (!(l.qty > 0)) out.push(`lines.${i}.qty`); if (!(l.value > 0)) out.push(`lines.${i}.value`); }
    if (weighsOnly(type)) { if (!(l.grossKg > 0) && !(l.netKg > 0)) out.push(`lines.${i}.netKg`); }
    else if (k === "packing" && !totalsOnly(e)) { if (!(l.packages > 0)) out.push(`lines.${i}.packages`); if (!(l.grossKg > 0)) out.push(`lines.${i}.grossKg`); }
  });
  return [...stillNeeded({ type, value: e, payment }).map((x) => x.key), ...out];
}

/** The stated fields as the server takes them: dates in full, empty fields left out, lines with their sums; and only what
 * the form asks of the document (`type`, on a file paid by `payment`), never a reading it has no field for. */
export function entryOut(e: Entered, type?: DocType, payment?: Payment): Entered {
  // (the transfer confirmation names the account the money went to, which Sila holds against the proforma's: its own
  // field, kept)
  if (type && !asksBank(type, payment)) e = { ...e, payBank: undefined, payBic: undefined, ...(type === "SETTLE" ? {} : { payAccount: undefined }) };
  if (type === "PROFORMA") e = { ...e, validUntil: undefined, creditBy: undefined, lines: e.lines?.map((l) => ({ ...l, hs: "", origin: "", packages: 0, netKg: 0, grossKg: 0 })) };
  const out: Entered = {};
  const iso = (v: string) => homeAt(v.slice(0, 10), "09:00");
  // (a field whose blank is an answer stays: the consignee "someone else", a party not in Sila, is stated as "" and was
  // dropped here, so the bill was signed and then refused for want of a consignee; manual run 04)
  const blankSays = new Set(type ? docFields(type).filter((r) => r.empty && !r.empty("")).map((r) => r.key) : []);
  for (const [k, v] of Object.entries(e)) {
    if (v === undefined || (v === "" && !blankSays.has(k)) || (typeof v === "number" && Number.isNaN(v))) continue;
    if (k === "date" || k === "validUntil" || k === "produced" || k === "inspectedAt" || k === "latestShipment" || k === "creditBy" || k === "freeUntil" || k === "storedOn") (out as Record<string, unknown>)[k] = iso(String(v));
    else if (k === "calls") { if ((v as string[]).length) out.calls = v as Entered["calls"]; }
    else if (k === "lines") out.lines = (v as Line[]).map((l) => ({
      ...l, desc: { en: l.desc.en.trim(), ru: ruOf(l.desc).trim() }, hs: l.hs.replace(/\D/g, ""),
      ...(l.produced ? { produced: iso(l.produced) } : {}), ...(l.expires ? { expires: iso(l.expires) } : {}),
      ...(l.batch ? {} : { batch: undefined }), ...(l.model ? {} : { model: undefined }), ...(l.kind ? {} : { kind: undefined }), ...(l.year ? {} : { year: undefined }),
      ...(l.abv ? {} : { abv: undefined }), ...(l.hp ? {} : { hp: undefined }), ...(l.excise ? {} : { excise: undefined }),
    }));
    else if (k === "ter") { const t = v as { number: string; tested: string }; if (t.number?.trim() && t.tested) out.ter = { number: t.number.trim(), tested: iso(t.tested) }; }
    else if (k === "covers") {
      const c = v as NonNullable<Entered["covers"]>;
      const covers = Object.fromEntries(Object.entries(c).filter(([, x]) => x !== undefined && !(typeof x === "number" && Number.isNaN(x)) && !(Array.isArray(x) && !x.length)));
      if (Object.keys(covers).length) out.covers = covers;
    }
    else (out as Record<string, unknown>)[k] = v;
  }
  return JSON.parse(JSON.stringify(out));
}

/** One of Russia's own posts by its name (the land borders have no UN/LOCODE): where a voyage by land ends, picked from
 *  the posts as the transport document's place of delivery is (manual run M11, 13 November: an insurance certificate to
 *  Pogranichny could name only "Russia" or a seaport). */
export const homePost = (name?: string) => !!name?.trim() && Object.values(POSTS).some((p) => p.name.en === name.trim());

/** Whether a transport document's consignee can be the shipper's order: a bill of title, never a sea waybill, which
 *  names its consignee and isn't negotiable (manual run M8, 13 November: "To order of the shipper" offered on one). */
export const toOrderOffered = (type: DocType, s?: Pick<Shipment, "billKind"> | null) => isBill(type) && s?.billKind !== "swb";

/** The parts of a form held field by field, as the reader's marks and the form's fields name them (`covers.batches`,
 * `ter.number`); a goods line's fields are `lines.<i>.<field>`. */
const PARTS = ["covers", "ter"] as const;
const isPart = (k: string): k is (typeof PARTS)[number] => (PARTS as readonly string[]).includes(k);

/** A form without the fields named (`lines.<i>.<field>`, `covers.<field>`): what the reader read there is dropped. */
export function withoutFields(e: Entered, keys: string[]): Entered {
  const out = JSON.parse(JSON.stringify(e)) as Record<string, unknown> & Entered;
  for (const k of keys) {
    const [a, b, c] = k.split(".");
    // (a line's field goes back to the blank line's, never off the line: a code read unsure on a line whose code the form
    // doesn't ask, the file's, left the line without one, and signing it failed; the real shipments' run)
    if (a === "lines" && c && out.lines?.[Number(b)]) {
      const line = out.lines[Number(b)] as Record<string, unknown>, was = (blank("") as Record<string, unknown>)[c];
      if (was === undefined) delete line[c]; else line[c] = JSON.parse(JSON.stringify(was));
    }
    else if (isPart(a) && b && out[a]) delete (out[a] as Record<string, unknown>)[b];
    else if (!b) delete out[a];
  }
  return out;
}

/** The fields that differ between two versions of a form, named as the form's fields are (`lines.<i>.<field>`,
 * `covers.<field>`): what the sender changed, or what Autofill filled. */
export function changedFields(a: Entered, b: Entered): string[] {
  const out: string[] = [];
  const differ = (x: unknown, y: unknown) => JSON.stringify(x) !== JSON.stringify(y);
  const fieldsOf = (x?: object, y?: object) => new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})]);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k === "lines") {
      const la = a.lines ?? [], lb = b.lines ?? [];
      for (let i = 0; i < Math.max(la.length, lb.length); i++) for (const f of fieldsOf(la[i], lb[i]))
        if (differ((la[i] as Record<string, unknown> | undefined)?.[f], (lb[i] as Record<string, unknown> | undefined)?.[f])) out.push(`lines.${i}.${f}`);
    } else if (isPart(k)) {
      const pa = a[k] as Record<string, unknown> | undefined, pb = b[k] as Record<string, unknown> | undefined;
      for (const f of fieldsOf(pa, pb)) if (differ(pa?.[f], pb?.[f])) out.push(`${k}.${f}`);
    } else if (differ((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) out.push(k);
  }
  return out;
}

/**
 * What Autofill marks on a form: the fields it filled (each tinted until the sender changes it), and of those, the ones
 * read with low confidence for the sender to check. A value the form already held, the one the sender signed on an
 * earlier version or the file's own, is no reading of Sila's to confirm: a corrected invoice no longer marks the bank
 * its sender confirmed before (manual run 5, M66).
 */
export function autofillMarks(before: Entered, after: Entered, doubt: string[]): { filled: string[]; doubt: string[] } {
  const filled = changedFields(before, after);
  return { filled, doubt: doubt.filter((k) => filled.includes(k)) };
}
