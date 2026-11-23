import { nameWords } from "./legal-forms";
import type { Bi } from "../i18n";
import { HOME, isHome } from "./home";
import { type Cite, cite } from "./law";
import type { DocType, Ebl, Org, Shipment, State } from "./types";
import { brokerAwaited, turnedDownBy } from "./stage";
import { financingGranted, financingOf, holdingBank } from "./money";

// The parties to an electronic bill of lading and its payment (research/26, docs/adr/0026): who each is in law, what it
// does with the bill, the papers it gives Sila to be verified, and how title moves between them. Every rule here cites
// the provision it rests on.
//
// In Kuwait the bill of lading is the Maritime Commercial Law's (Decree-Law 28/1980): it evidences the contract of
// carriage (Art. 176), the shipper's original gives its lawful holder the right to the goods (Art. 177), it is issued to
// a named person, to order or to bearer and passes by endorsement or delivery (Art. 178), and the carrier delivers to
// its lawful holder (Art. 185). The Electronic Transactions Law gives electronic records the effect of paper (Law
// 20/2014, Art. 3), but leaves out negotiable bills and documents a special law regulates (Art. 2(c), (d)): an eBL on
// Sila holds between the parties because each of them agreed to deal electronically under Sila's eBL Rulebook (Art. 4–5; web/src/lib/legal-ebl.ts),
// with Sila keeping the one record of who holds it (Art. 9, 11). Banks act under the ICC rules their credit or
// collection incorporates (UCP 600 with eUCP; URC 522 with eURC). Between platforms, DCSA's standards carry it.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
// the Merchant Shipping Code's articles for the bill of lading (КТМ РФ: the contract, the bill's issue and contents, its
// transfer, delivery, the ship agent), by the articles the platform first cited the same rules under
const KTM: Record<string, string> = { "136": "115", "138": "115", "139": "142", "176": "142", "177": "144", "178": "146", "184": "236", "185": "160" };
const mar = (...a: string[]) => cite("ru-ktm", ...[...new Set(a.map((x) => KTM[x] ?? x))]);
// an electronic document signed with a qualified signature binds as one signed by hand (63-FZ, Art. 6)
const etl = (..._a: string[]) => cite("ru-fz-63-2011", "6");
const ucp = (...a: string[]) => cite("icc-ucp600", ...a);
const urc = (...a: string[]) => cite("icc-urc522", ...a);

// ------------------------------------------------------------------ the parties

export type PartyRole = "importer" | "broker" | "exporter" | "forwarder" | "line" | "nvocc" | "agent" | "bank";

/** A company's role, from what Sila holds about it. */
export function roleOf(o: Pick<Org, "kind" | "profile" | "country" | "carrier">): PartyRole | undefined {
  if (o.kind === "broker") return "broker";
  if (o.kind === "bank") return "bank";
  // a carrier with a code, or from abroad, carries; a Kuwaiti one without a code is a line's agent at the port
  if (o.kind === "carrier") return o.carrier?.provider === "NMFTA" ? "nvocc" : o.carrier || !isHome(o.country) ? "line" : "agent";
  if (o.kind === "trading") return o.profile === "importer" ? "importer" : o.profile === "forwarder" ? "forwarder" : "exporter";
  return undefined;
}

export type Party = {
  name: Bi;
  /** what it does with the bill of lading, and where that is written */
  does: Bi;
  cite: Cite[];
  /** registers only in Kuwait (a licence only Kuwait issues), or from anywhere */
  kuwaitOnly?: true;
};

export const PARTY: Record<PartyRole, Party> = {
  importer: { name: b("Importer", "مستورد", "Импортер"), kuwaitOnly: true,
    does: b("The buyer: the consignee or endorsee who takes title last and surrenders the eBL to take delivery.", "المشتري: المرسل إليه أو المظهَّر إليه الذي تنتقل إليه الملكية أخيراً ويسلّم سند الشحن لاستلام البضاعة.", "Покупатель: грузополучатель или индоссат, который последним получает право собственности и сдает электронный коносамент для получения груза."), cite: mar("178", "185") },
  broker: { name: b("Customs broker", "مخلّص جمركي", "Таможенный представитель"), kuwaitOnly: true,
    does: b("Files the declaration for the importer; holds no title.", "يقدّم البيان الجمركي عن المستورد، ولا يحمل الملكية.", "Подает декларацию за импортера; права собственности не имеет."), cite: [] },
  exporter: { name: b("Supplier", "مورد", "Поставщик"),
    does: b("The shipper: the carrier gives it the original bill, and it holds title until it endorses it on.", "الشاحن: يسلمه الناقل سند الشحن الأصلي، وتبقى الملكية لديه حتى يظهّره.", "Грузоотправитель: перевозчик выдает ему оригинал коносамента, и право собственности остается у него, пока он не индоссирует коносамент дальше."), cite: mar("176", "177", "178") },
  forwarder: { name: b("Freight forwarder", "وكيل شحن", "Экспедитор"),
    does: b("Books carriage for its client; where it issues its own house bill, it is the carrier on that bill.", "يحجز النقل لعميله؛ وإذا أصدر سند الشحن الخاص به فهو الناقل بموجبه.", "Бронирует перевозку для клиента; если выдает собственный домовой коносамент, является по нему перевозчиком."), cite: mar("176") },
  line: { name: b("Shipping line", "خط ملاحي", "Судоходная линия"),
    does: b("The carrier: issues and signs the bill of lading, and delivers the goods to its lawful holder.", "الناقل: يصدر سند الشحن ويوقّعه، ويسلّم البضاعة لحامله الشرعي.", "Перевозчик: выдает и подписывает коносамент и выдает груз его законному держателю."), cite: mar("176", "177", "185") },
  nvocc: { name: b("Carrier without its own ships (NVOCC)", "ناقل لا يملك سفناً (NVOCC)", "Перевозчик без собственных судов (NVOCC)"),
    does: b("Issues its own bills of lading as the carrier, and carries on a line's ship.", "يصدر سندات الشحن الخاصة به بوصفه الناقل، وينقل على سفينة خط ملاحي.", "Выдает собственные коносаменты как перевозчик и перевозит груз на судне линии."), cite: mar("176", "185") },
  agent: { name: b("Shipping agent", "وكيل ملاحي", "Морской агент"), kuwaitOnly: true,
    does: b("The carrier's agent at the port: takes the surrendered bill and delivers the goods, through its delivery order, for the carrier.", "وكيل الناقل في الميناء: يتسلم سند الشحن المسلَّم ويسلّم البضاعة بإذن التسليم نيابة عن الناقل.", "Агент перевозчика в порту: принимает сданный коносамент и выдает груз по деливери-ордеру от имени перевозчика."), cite: mar("136", "138", "139", "184", "185") },
  bank: { name: b("Bank", "بنك", "Банк"),
    does: b("Under a credit or a collection: holds the bill while it examines or presents the documents, and passes it on, or returns it, as it decides under its own reference.", "في الاعتماد أو التحصيل: يحمل سند الشحن أثناء فحص المستندات أو تقديمها، وينقله أو يعيده بقراره ومرجعه.", "При аккредитиве или инкассо: держит коносамент, пока проверяет или представляет документы, и передает его дальше или возвращает по своему решению, под своим номером."), cite: [...ucp("7", "14", "15", "16"), ...urc("3", "7")] },
};

// ------------------------------------------------------------------ the papers each gives

/**
 * The papers a company gives Sila to be verified, by its role and where it is. Every eBL record on Sila must show who
 * made it and who received it (Law 20/2014, Art. 9(c)) and binds the company only when its own people, or someone it
 * authorised, made it (Art. 11), signing as themselves (Art. 19): so each company shows who it is and who signs for it.
 * Then what its role needs: a customs representative's entry in the register, a carrier's terms of carriage, a ship
 * agent's appointment by the carrier, a bank's licence. A foreign supplier gives its registry
 * extract here, and its signatory and bank account on its supplier checklist (kyb.ts).
 */
export function partyPapers(role: PartyRole, country: string = HOME.country): DocType[] {
  const kw = isHome(country);
  // who it is and who signs for it: a Russian company's record in the state register (its ОГРН and ИНН) and the
  // authority of whoever signs for it (the decision appointing its head, or a power of attorney); a foreign company's
  // registry extract and the resolution or power of attorney naming its signatories. No licence to import is asked:
  // Russia has none for goods free of bans and restrictions; a customs representative is entered in the register
  // (ТК ЕАЭС ст. 402)
  const company: DocType[] = kw ? ["CR", "SIG"] : ["EXTRACT", "AUTH"];
  switch (role) {
    case "importer": return ["CR", "SIG"];
    case "broker": return ["CR", "CBL", "SIG"];
    case "exporter": case "forwarder": return kw ? company : ["EXTRACT"];
    case "line": case "nvocc": return [...company, "CARRIAGE"];
    case "agent": return ["CR", "SIG", "AGENTAPPT"];
    case "bank": return ["BANKLIC", "AUTH"];
  }
}

/**
 * Who signs for a company on its request links: the names its authority to sign gives (Law 20/2014, Art. 11, 19), and
 * the signatory a foreign supplier gave on its checklist. Empty: Sila holds no names yet, and the signer types theirs.
 */
/** Whether a name on a document (the shipper on a transport document, by its legal name) is this company's: its legal
 * or short name, case, spacing and punctuation aside. */
/**
 * A party a record names, in the reader's language: a company on Sila by its id; a name written by hand (the party a
 * seller has the goods delivered to), or an older record that kept a company's English name, as that company's name
 * where one on Sila bears it, else as written. Release run 302: a bank's Arabic card read "أُفرج عنها إلى Ningbo
 * Everbright Lighting", the release having kept the seller's English name.
 */
export function partyNamed(st: Pick<State, "orgs">, x: string): Bi {
  const o = st.orgs[x] ?? Object.values(st.orgs).find((y) => namedAs(y, x));
  return o ? o.short : { en: x, ar: x };
}
export const namedAs = (o: Pick<Org, "name" | "short"> | undefined, name?: string) => {
  const plain = (x?: string) => (x ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return !!o && !!plain(name) && [o.name.en, o.short.en, o.name.ar, o.short.ar].some((x) => plain(x) === plain(name));
};
/** The same company, its legal form aside too ("Gorizont Trade LLC" for Gorizont Trade): how a bank
 * reads a party's name on a document (ISBP: a name need not mirror the credit, nor conflict with it). */
export const sameCompany = (o: Pick<Org, "name" | "short"> | undefined, name?: string) => {
  const core = (x?: string) => nameWords(x ?? "").filter((w) => w !== "the").join(" ");
  return !!o && !!core(name) && [o.name.en, o.short.en, o.name.ar, o.short.ar].some((x) => core(x) === core(name));
};
export const signatoriesOf = (o?: Pick<Org, "signatories" | "kyb">) =>
  [...new Set([...(o?.signatories ?? []), ...(o?.kyb?.given?.signatory ? [o.kyb.given.signatory] : [])].map((n) => n.trim().replace(/\s+/g, " ")).filter(Boolean))];
/** The papers that name who signs for a company. */
export const NAMES_SIGNERS: DocType[] = ["AUTH", "SIG"];

/** Why Sila asks for each paper: the provision it rests on. */
export const PAPER_BASIS: Partial<Record<DocType, Cite[]>> = {
  // a Russian company's record in the state register, and who acts for it without a power of attorney (ФЗ № 129-ФЗ,
  // ст. 5, 6); a document signed electronically binds as one signed by hand (ФЗ № 63-ФЗ, ст. 6)
  CR: cite("ru-fz-129-2001", "5", "6"), EXTRACT: cite("ru-fz-63-2011", "6"),
  SIG: [...cite("ru-fz-129-2001", "5"), ...cite("ru-fz-63-2011", "6")], AUTH: cite("ru-fz-63-2011", "6"),
  // a customs representative acts once in the register (ТК ЕАЭС ст. 401, 402)
  CBL: cite("eaeu-customs-code", "401", "402"),
  // banks are the Bank of Russia's to license, and deal with no shell bank (ФЗ № 86-ФЗ ст. 4; ФЗ № 115-ФЗ ст. 7)
  BANKLIC: [...cite("ru-fz-86-2002", "4"), ...cite("ru-fz-115-2001", "7")],
  // the ship agent acts for the shipowner at the port under their agency contract (КТМ РФ ст. 236, 237)
  AGENTAPPT: cite("ru-ktm", "236", "237"),
  // the bill is issued by the carrier once it has the goods, with what it states (КТМ РФ ст. 142, 144)
  CARRIAGE: [...cite("ru-ktm", "142", "144"), ...cite("hague-1924")],
};

// ------------------------------------------------------------------ the numbers each registers with

/** An identifier a company registers with, and how Sila checks its form (the register it is in checks the rest). */
export type IdField = "lei" | "bic" | "carrierCode";

/** A legal entity identifier: 18 characters and two check digits (ISO 17442, ISO 7064 mod 97-10). */
export function validLei(x: string): boolean {
  const s = x.trim().toUpperCase();
  if (!/^[A-Z0-9]{18}[0-9]{2}$/.test(s)) return false;
  const digits = [...s].map((c) => (/[0-9]/.test(c) ? c : String(c.charCodeAt(0) - 55))).join("");
  let r = 0;
  for (const d of digits) r = (r * 10 + Number(d)) % 97;
  return r === 1;
}
/** A bank's business identifier code: bank, country, location, and an optional branch (ISO 9362). */
export const validBic = (x: string) => /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(x.trim().toUpperCase());
/** An IBAN whose check digits hold (ISO 13616, mod 97): the country and check digits moved to the end, letters as numbers. */
export function validIban(x: string): boolean {
  const s = x.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  let r = 0;
  for (const ch of s.slice(4) + s.slice(0, 4)) for (const d of /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55)) r = (r * 10 + Number(d)) % 97;
  return r === 1;
}
/** A carrier's code: a line's SMDG code (2–4 letters), or an NVOCC's SCAC from NMFTA (2–4 letters). */
export const validCarrierCode = (x: string) => /^[A-Z]{2,4}$/.test(x.trim().toUpperCase());

// ------------------------------------------------------------------ title

/**
 * Who may take title next from its holder, and on what ground. A straight bill (to a named consignee, or marked not
 * negotiable) doesn't pass by endorsement (Maritime Law, Art. 178): its consignee surrenders it. A bill to the order of
 * a bank passes through that bank, which releases it to the importer once it decides (URC 522, Art. 10; UCP 600,
 * Art. 7). Otherwise it follows the payment: under a credit, from the shipper to the bank the credit nominates, to the
 * issuing bank, to the applicant (UCP 600, Art. 7, 12, 15); under a collection, from the shipper to its remitting bank,
 * to the collecting bank, to the drawee on payment or acceptance (URC 522, Art. 3, 7); otherwise from the shipper to
 * the buyer (Art. 178). A bank that refuses the documents under a credit returns the bill to whoever presented it
 * (UCP 600, Art. 16); under a collection it goes back when unpaid or unaccepted (URC 522, Art. 26).
 */
export type TitleStep = { to: string; kind: "endorse" | "return"; why: Bi; cite: Cite[]; ref: boolean; expected?: true };

/**
 * The holder passes an eBL on by hand, not by endorsement: a bill made out to the order of a named party goes
 * unendorsed until it reaches that party (the shipper, and a bank it presents through, hand a bill to a bank's order to
 * that bank), and from the named party on each holder endorses it. A straight bill is transferred, never endorsed.
 */
export const byHand = (e: { form: "to_order" | "straight"; steps: { to: string }[] }, consignee?: string) =>
  e.form !== "straight" && !!consignee && !e.steps.some((x) => x.to === consignee);

/**
 * The holder entitled to the goods, who alone surrenders an eBL for delivery: a straight bill's consignee (Maritime Law,
 * Art. 178), and a bill to a named party's order once it has reached that party. A shipper still holding a bill made out
 * to its buyer passes it on first.
 */
export const entitledHolder = (e: { form: "to_order" | "straight"; holder: string; steps: { to: string }[] }, consignee?: string) =>
  e.form === "straight" ? !consignee || e.holder === consignee : !byHand(e, consignee);

/**
 * How an eBL to order passes on this file, in a line, for the form that issues it: along the banks the file names. A
 * bill made out to a bank's order is handed over to that bank and endorsed on by it (the hand-over wording, 3 Nov); with
 * no seller's bank in Sila, the shipper presents to the issuing or collecting bank itself (UCP 600 Art. 6(d)(ii); a
 * direct collection, URC 522 Art. 3(a)), so no step "between the banks" is promised.
 */
export function eblOrderHint(s: Pick<Shipment, "payment" | "collection" | "sellerBank" | "bank"> & Partial<Pick<Shipment, "exporter">>, consignee?: string): Bi {
  const da = s.collection === "da";
  if (s.payment === "lc") {
    if (s.sellerBank) return b("Title passes by endorsement in Sila: the shipper to its bank with the credit's documents, between the banks, then the buyer's bank to the buyer.", "تنتقل الملكية بالتظهير في صلة: من الشاحن إلى بنكه مع مستندات الاعتماد، ثم بين البنكين، ثم من بنك المشتري إلى المشتري.", "Право собственности переходит индоссаментом в Sila: от грузоотправителя его банку с документами по аккредитиву, между банками, затем от банка покупателя покупателю.");
    return consignee && consignee === s.bank
      ? b("Made out to the order of the issuing bank: the shipper hands it over to the bank in Sila with the credit's documents, and the bank endorses it to the buyer when it releases the documents.", "صادر لأمر البنك المُصدِر: يسلّمه الشاحن إلى البنك في صلة مع مستندات الاعتماد، ويظهّره البنك إلى المشتري عند الإفراج عن المستندات.", "Выписан приказу банка-эмитента: грузоотправитель передает его банку в Sila с документами по аккредитиву, а банк индоссирует его покупателю при выдаче документов.")
      : b("Title passes by endorsement in Sila: the shipper to the issuing bank with the credit's documents, then the bank to the buyer when it releases the documents.", "تنتقل الملكية بالتظهير في صلة: من الشاحن إلى البنك المُصدِر مع مستندات الاعتماد، ثم من البنك إلى المشتري عند الإفراج عن المستندات.", "Право собственности переходит индоссаментом в Sila: от грузоотправителя банку-эмитенту с документами по аккредитиву, затем от банка покупателю при выдаче документов.");
  }
  if (s.payment === "cad") {
    if (s.sellerBank) return da
      ? b("Title passes by endorsement in Sila: the shipper to its bank for collection, then to the collecting bank, which endorses it to the buyer on acceptance of the draft.", "تنتقل الملكية بالتظهير في صلة: من الشاحن إلى بنكه للتحصيل، ثم إلى البنك المحصِّل الذي يظهّرها إلى المشتري عند قبول الكمبيالة.", "Право собственности переходит индоссаментом в Sila: от грузоотправителя его банку на инкассо, затем инкассирующему банку, который индоссирует его покупателю при акцепте тратты.")
      : b("Title passes by endorsement in Sila: the shipper to its bank for collection, then to the collecting bank, which endorses it to the buyer on payment.", "تنتقل الملكية بالتظهير في صلة: من الشاحن إلى بنكه للتحصيل، ثم إلى البنك المحصِّل الذي يظهّرها إلى المشتري عند الدفع.", "Право собственности переходит индоссаментом в Sila: от грузоотправителя его банку на инкассо, затем инкассирующему банку, который индоссирует его покупателю при оплате.");
    return consignee && consignee === s.bank
      ? da ? b("Made out to the order of the collecting bank: the shipper hands it over to the bank in Sila with the documents for collection, and the bank endorses it to the buyer on acceptance of the draft.", "صادر لأمر البنك المحصِّل: يسلّمه الشاحن إلى البنك في صلة مع مستندات التحصيل، ويظهّره البنك إلى المشتري عند قبول الكمبيالة.", "Выписан приказу инкассирующего банка: грузоотправитель передает его банку в Sila с документами на инкассо, а банк индоссирует его покупателю при акцепте тратты.")
        : b("Made out to the order of the collecting bank: the shipper hands it over to the bank in Sila with the documents for collection, and the bank endorses it to the buyer on payment.", "صادر لأمر البنك المحصِّل: يسلّمه الشاحن إلى البنك في صلة مع مستندات التحصيل، ويظهّره البنك إلى المشتري عند الدفع.", "Выписан приказу инкассирующего банка: грузоотправитель передает его банку в Sila с документами на инкассо, а банк индоссирует его покупателю при оплате.")
      : da ? b("Title passes by endorsement in Sila: the shipper to the collecting bank with the documents for collection, which endorses it to the buyer on acceptance of the draft.", "تنتقل الملكية بالتظهير في صلة: من الشاحن إلى البنك المحصِّل مع مستندات التحصيل، الذي يظهّرها إلى المشتري عند قبول الكمبيالة.", "Право собственности переходит индоссаментом в Sila: от грузоотправителя инкассирующему банку с документами на инкассо, который индоссирует его покупателю при акцепте тратты.")
        : b("Title passes by endorsement in Sila: the shipper to the collecting bank with the documents for collection, which endorses it to the buyer on payment.", "تنتقل الملكية بالتظهير في صلة: من الشاحن إلى البنك المحصِّل مع مستندات التحصيل، الذي يظهّرها إلى المشتري عند الدفع.", "Право собственности переходит индоссаментом в Sila: от грузоотправителя инкассирующему банку с документами на инкассо, который индоссирует его покупателю при оплате.");
  }
  // with no bank: as the shipper's step on the file says (plan.ts). Paid in advance, it passes the bill on; on open account
  // it passes it with its documents and is paid later; a bill to the buyer's order is handed over to the buyer, one to
  // the shipper's own order endorsed to it (the hand-over wording, 3 Nov). Y12, 8 Nov: the line read "the shipper holds
  // it until paid" on an open-account file.
  const own = !!consignee && consignee === s.exporter;
  if (s.payment === "advance") return own
    ? b("Made out to the shipper's order: paid in advance, the shipper endorses it to the buyer in Sila.", "صادر لأمر الشاحن: دُفع مقدّماً، فيظهّره الشاحن إلى المشتري في صلة.", "Выписан приказу грузоотправителя: при авансовом платеже грузоотправитель индоссирует его покупателю в Sila.")
    : b("Made out to the buyer's order: paid in advance, the shipper hands it over to the buyer in Sila.", "صادر لأمر المشتري: دُفع مقدّماً، فيسلّمه الشاحن إلى المشتري في صلة.", "Выписан приказу покупателя: при авансовом платеже грузоотправитель передает его покупателю в Sila.");
  if (s.payment === "open") return own
    ? b("Made out to the shipper's order: on open account, the shipper endorses it to the buyer in Sila with its documents, and is paid on the date agreed.", "صادر لأمر الشاحن: في الحساب المفتوح يظهّره الشاحن إلى المشتري في صلة مع مستنداته، ويُدفع له في الموعد المتفق عليه.", "Выписан приказу грузоотправителя: при открытом счете грузоотправитель индоссирует его покупателю в Sila вместе со своими документами и получает оплату в согласованную дату.")
    : b("Made out to the buyer's order: on open account, the shipper hands it over to the buyer in Sila with its documents, and is paid on the date agreed.", "صادر لأمر المشتري: في الحساب المفتوح يسلّمه الشاحن إلى المشتري في صلة مع مستنداته، ويُدفع له في الموعد المتفق عليه.", "Выписан приказу покупателя: при открытом счете грузоотправитель передает его покупателю в Sila вместе со своими документами и получает оплату в согласованную дату.");
  return own
    ? b("Made out to the shipper's order: the shipper endorses it to the buyer in Sila.", "صادر لأمر الشاحن: يظهّره الشاحن إلى المشتري في صلة.", "Выписан приказу грузоотправителя: грузоотправитель индоссирует его покупателю в Sila.")
    : b("Made out to the buyer's order: the shipper hands it over to the buyer in Sila.", "صادر لأمر المشتري: يسلّمه الشاحن إلى المشتري في صلة.", "Выписан приказу покупателя: грузоотправитель передает его покупателю в Sila.");
}

export function titleNext(st: Pick<State, "orgs">, s: Shipment, e: { form: "to_order" | "straight"; holder: string; steps: { kind: string; by: string; to: string }[] }, consignee?: string): TitleStep[] {
  const holder = e.holder;
  const bank = s.bank, seller = s.sellerBank;
  const isBank = st.orgs[holder]?.kind === "bank";
  const out: TitleStep[] = [];
  const add = (x: TitleStep) => { if (x.to && x.to !== holder && st.orgs[x.to] && !out.some((y) => y.to === x.to && y.kind === x.kind)) out.push(x); };
  // the path the payment takes, from the shipper
  const credit = s.payment === "lc", collection = s.payment === "cad";
  const path: { org?: string; why: Bi; cite: Cite[] }[] = credit
    ? [{ org: seller, why: b("The bank the credit nominates, to present the documents", "البنك الذي يسمّيه الاعتماد، لتقديم المستندات", "Банк, указанный в аккредитиве, — для представления документов"), cite: ucp("6", "12") },
      { org: bank, why: b("The issuing bank, to examine the documents and honour the credit", "البنك المُصدِر، لفحص المستندات والوفاء بالاعتماد", "Банк-эмитент — для проверки документов и исполнения аккредитива"), cite: ucp("7", "14", "15") },
      { org: s.importer, why: b("The applicant, once the issuing bank releases the documents", "طالب فتح الاعتماد، بعد أن يُفرج البنك المُصدِر عن المستندات", "Приказодатель — после выдачи документов банком-эмитентом"), cite: [...ucp("7"), ...mar("178")] }]
    : collection
      ? [{ org: seller, why: b("The remitting bank, to send the documents for collection", "البنك المرسِل، لإرسال المستندات للتحصيل", "Банк-ремитент — для направления документов на инкассо"), cite: urc("3") },
        { org: bank, why: b("The collecting bank, to present the documents to the buyer", "البنك المحصِّل، لتقديم المستندات إلى المشتري", "Инкассирующий банк — для представления документов покупателю"), cite: urc("3", "5") },
        { org: s.importer, why: b("The buyer, on payment or acceptance", "المشتري، عند الدفع أو القبول", "Покупатель — при оплате или акцепте"), cite: [...urc("7"), ...mar("178")] }]
      : [{ org: s.importer, why: b("The buyer", "المشتري", "Покупатель"), cite: mar("178") }];
  // a bill to the order of a bank: only that bank passes it to the buyer, so it is on the path before the buyer
  const held = holdingBank(s);
  if (held && !path.some((p) => p.org === held))
    path.splice(path.length - 1, 0, { org: held, why: b("The bank the goods are consigned to, which releases them to the buyer", "البنك المرسلة إليه البضاعة، الذي يفرج عنها للمشتري", "Банк, на имя которого отгружены товары и который выдает их покупателю"), cite: [...urc("10"), ...mar("178")] });
  let steps = path.filter((p) => !!p.org);
  // a straight bill passes by hand along the same path, from the shipper it is issued to, and stops at the consignee it
  // names: that one surrenders it, or (a bank) releases the goods (Maritime Commercial Law, Art. 177, 178(1), 185)
  if (e.form === "straight" && consignee) { const end = steps.findIndex((p) => p.org === consignee); if (end >= 0) steps = steps.slice(0, end + 1); }
  const at = steps.findIndex((p) => p.org === holder);
  // the next one on the path is the step expected; the holder may pass a later one (its title, its risk), never the
  // buyer ahead of a bank the goods are consigned to
  let first = true;
  for (const p of steps.slice(at + 1)) {
    if (held && holder !== held && p.org === s.importer) continue;
    // financed by the bank (asked, or granted): the bank buys the goods or holds them as security, so the shipper
    // never passes title to the buyer ahead of it
    if (financingOf(s) && financingGranted(s) !== false && (credit || collection) && !isBank && p.org === s.importer) continue;
    // the shipper passing it straight to the buyer when the payment runs through banks: title before payment or
    // acceptance, its own risk, never the step put forward (the banks it goes through come first, once named)
    const ahead = (credit || collection) && !isBank && p.org === s.importer;
    // a bank passes title on under its own decision: its reference goes with it
    add({ to: p.org!, kind: "endorse", why: ahead ? b("The buyer directly, ahead of the banks: it takes title before it pays or accepts", "المشتري مباشرة قبل البنوك: يتسلّم الملكية قبل أن يدفع أو يقبل", "Покупатель напрямую, минуя банки: он получает право собственности до оплаты или акцепта") : p.why,
      cite: p.cite, ref: isBank, ...(first && !ahead ? { expected: true as const } : {}) });
    first = false;
  }
  // a bank that refuses the documents returns the bill to whoever presented them to it (endorsed it to the bank)
  if (isBank) {
    const last = [...e.steps].reverse().find((x) => x.kind === "endorsed" && x.to === holder);
    // under a collection banks don't examine or refuse: the documents go back when unpaid or unaccepted (URC 522, Art. 26)
    if (last && last.by !== holder && st.orgs[last.by]) add(collection
      ? { to: last.by, kind: "return", why: b("Returned to the presenter: the collection is unpaid or unaccepted", "أُعيدت إلى مقدّمها: لم يُدفع التحصيل أو لم يُقبل", "Возвращено предъявителю: инкассо не оплачено или не акцептовано"), cite: urc("26"), ref: true }
      : { to: last.by, kind: "return", why: b("Returned to the presenter: the bank refused the documents", "أُعيدت إلى مقدّمها: رفض البنك المستندات", "Возвращено предъявителю: банк отказал в принятии документов"), cite: ucp("16"), ref: true });
  }
  return out;
}

/** The eBL Rulebook's version in force (web/src/lib/legal-ebl.ts): a company accepts it before its first act on an eBL. */
export const EBL_RULEBOOK_VERSION = "1.0";
/** The company accepted the Rulebook in force. */
export const rulebookAccepted = (o?: Pick<Org, "eblRulebook">) => o?.eblRulebook?.version === EBL_RULEBOOK_VERSION;
/** Accepted by the signature of the person taking the company's act on an eBL (eBL Rulebook, 2.2): recorded once a version. */
export function acceptRulebook(o: Org, person: string, at: string) {
  if (rulebookAccepted(o)) return;
  o.eblRulebook = { version: EBL_RULEBOOK_VERSION, by: person, at };
  o.eblTerms ??= at;
}

/** The eBL terms every issuer and holder accepts: dealing electronically is by agreement (Law 20/2014, Art. 4–5). */
export const EBL_TERMS_BASIS: Cite[] = [...etl(), ...mar("178"), ...cite("uncitral-mletr")];

/**
 * Who answers what an eBL's holder asks of the carrier side (as on CargoX, and in DCSA's surrender, the carrier answers):
 * a surrender for delivery, the line's agent at the port of discharge once it is on Sila (an eBL passes only between
 * companies on Sila), else the line that issued it, which has its agent release the goods; paper originals, the line.
 */
export function surrenderee(st: Pick<State, "orgs">, s: Pick<Shipment, "agent">, e: Pick<Ebl, "carrier">, why: "delivery" | "paper" = "delivery"): string | undefined {
  if (why === "delivery" && s.agent && st.orgs[s.agent]?.member) return s.agent;
  return st.orgs[e.carrier] ? e.carrier : undefined;
}

/**
 * A company as the subject of an Arabic sentence (docs/build/ARABIC-TERMS.md, Agreement): a verb before a company's name
 * can't know its gender ("شركة نور" or "المرقاب"), so the sentence names the part it plays on the file first, a masculine
 * noun the verb agrees with ("أرسل المورد Levant Pharma"), and its name beside it.
 */
export function partAr(s: Partial<Pick<Shipment, "mode" | "importer" | "exporter" | "broker" | "awaitingBroker" | "suppliers" | "forwarder" | "agent" | "line" | "bank" | "sellerBank">> | undefined, org: string | undefined, kind?: string): string {
  if (s && org) {
    if (org === s.importer) return "المستورد";
    if (org === s.exporter || s.suppliers?.includes(org)) return "المورد";
    if (org === s.broker || org === brokerAwaited(s)) return "المخلّص";
    if (org === s.forwarder) return "وكيل الشحن";
    // (a line acting as its own agent at the port of discharge is the line: run L10, D463)
    if (org === s.agent && org !== s.line) return s.mode === "air" ? "وكيل الشحن لشركة الطيران" : "الوكيل الملاحي";
    if (org === s.line) return s.mode === "air" ? "الناقل الجوي" : s.mode === "land" ? "الناقل" : "الخط الملاحي";
    if (org === s.bank || org === s.sellerBank) return "البنك";
  }
  return kind === "bank" ? "البنك" : kind === "broker" ? "المخلّص" : kind === "carrier" ? "الناقل" : "الطرف";
}

/** The lines a supplier may name for its transport document: carriers abroad that carry the file's way (a line named for
 *  one mode is offered on that mode's files only), none picked until it picks one, and not one that declined it on this
 *  file (it was offered again right after it declined, 9 November). */
export const linesFor = (st: Pick<State, "orgs">, s: Pick<Shipment, "mode" | "turnedDown">): Org[] =>
  Object.values(st.orgs).filter((o) => o.kind === "carrier" && !o.removed && !isHome(o.country) && (!o.modes || o.modes.includes(s.mode))
    && !turnedDownBy(s, o.id, "line"));
