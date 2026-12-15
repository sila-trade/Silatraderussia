import { z } from "zod";
import type { CommandName } from "@core/actions";
import { AGENCY_PATHS, BANK_ACTS, COO_FORMS, COLLECTIONS, DISPOSALS, DOC_TYPES, DUTY_BASES, ENTERED_LIMITS as L, ENTERED_MAX as M, FINANCING, GOODS_KINDS, LAYERS, LINE_MAX, MAX_OTHER_SUPPLIERS, MILESTONES, MODES, ORIGIN_GROUPS, OUTCOMES, PAYMENT_KINDS, PURPOSES, RULE_OWNERS, SHORTS, WORKSPACES, type Ws } from "@core/types";
import { HELD, HELD_LINE } from "@core/doc-fields";
import { FILED } from "./rows";
import type { Need } from "./slice";
import { OPERATOR } from "@core/gov";
import { TARIFF_DIGITS } from "@core/tariff";
import { isCountryCode, isCurrencyCode } from "@core/classifiers";
import { EXCISE_CHOICES, type ExciseChoice } from "@core/regulation/excise";
import { LINK_COMMANDS } from "@core/policy";

/** A full code of the home tariff (ТН ВЭД ЕАЭС: 10 digits). */
const TARIFF_CODE = new RegExp(`^\\d{${TARIFF_DIGITS}}$`);

// Every command the API accepts: its arguments (checked before the rules see them), what it reads from the database,
// and who may send it. The rules themselves check policy.ts as they run; this is the outer wall (docs/adr/0003).

const id = z.string().min(1).max(120);
const text = (max = 2000) => z.string().max(max);
// (Russian beside English: optional, read as English where missing)
const bi = z.object({ en: text(), ru: text().optional() });
/**
 * A day, or a moment on it, as ISO 8601 writes it (2026-10-01, 2026-10-01T09:00:00.000Z, with an offset or none): a day
 * the calendar has (29 February in a leap year only), in years a document can name. Date.parse took 30 February as
 * 2 March and "Feb 30 2027" too, and the database then refused the day with a server error (QA DR-02).
 */
export const isoDay = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(v);
  if (!m) return false;
  const [y, mo, d, h = "0", mi = "0", s = "0"] = m.slice(1);
  const day = new Date(Date.UTC(+y, +mo - 1, +d));
  return +y >= 1900 && +y <= 2100 && day.getUTCMonth() === +mo - 1 && day.getUTCDate() === +d && +h < 24 && +mi < 60 && +s < 60;
};
const iso = z.string().max(40).refine(isoDay, "a date as YYYY-MM-DD that the calendar has");
/** Text as it arrived with its NUL characters taken out: the database keeps no NUL in a text, and refused the whole save (QA DR-14). */
export const noNul = (v: unknown): unknown =>
  typeof v === "string" ? v.replace(/\0/g, "") : Array.isArray(v) ? v.map(noNul) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, noNul(x)])) : v;
const docType = z.enum(DOC_TYPES);
const email = z.string().email().max(254);
const money = z.number().finite().min(0).max(1e12);
/** what a file's sure reading of a field the checks compare is, as the command that keeps it takes it (doc-fields.ts HELD, HELD_LINE) */
const held = <T extends Record<string, string>>(t: T, wide: (k: string) => number) => Object.fromEntries(Object.entries(t).map(([k, how]) => [k, (how === "amount" ? money : text(wide(k))).optional()])) as unknown as { [K in keyof T]: z.ZodOptional<T[K] extends "amount" ? typeof money : z.ZodString> };
const FILE_READ = held(HELD, (k) => (k === "consigneeName" ? M.buyerName : 120));
const FILE_READ_LINE = held(HELD_LINE, () => 40);
/** an uploaded file, by the SHA-256 the upload returned */
const file = z.object({ name: text(255), size: z.number().int().min(0).max(50 * 1024 * 1024), sha256: z.string().regex(/^[0-9a-f]{64}$/).optional(), mime: text(100).optional() }).strict();
/** a country and a currency by their classifiers' codes, in capitals (Решение КТС № 378, прил. 22, 23; DR-05) */
const country = z.string().refine(isCountryCode, "a country code of the classifier");
const currency = z.string().refine(isCurrencyCode, "a currency code of the classifier");
const line = z.object({
  desc: z.object({ en: text(LINE_MAX.desc), ru: text(LINE_MAX.desc).optional() }), hs: z.string().regex(/^\d{4,12}$/), qty: money, unit: text(LINE_MAX.unit), unitPrice: money, value: money, netKg: money, grossKg: money, packages: z.number().int().min(0).max(1e9),
  origin: country, batch: text(LINE_MAX.batch).optional(), produced: iso.optional(), expires: iso.optional(), model: text(LINE_MAX.model).optional(), maker: text(LINE_MAX.maker).optional(), brand: text(LINE_MAX.brand).optional(), specs: text(LINE_MAX.specs).optional(), estimate: z.literal(true).optional(),
  // a vehicle's year of manufacture, as the invoice gives it (the invoice form asks it of a car's line: the vehicle rules)
  year: z.number().int().min(1900).max(2100).optional(),
  // excisable goods, as the invoice gives them (payments.ts exciseLine): strength, engine power, which kind of the code's
  abv: z.number().min(0).max(100).optional(),
  hp: z.number().min(0).max(5000).optional(),
  excise: z.enum(Object.keys(EXCISE_CHOICES) as [ExciseChoice, ...ExciseChoice[]]).optional(),
  // the kind of its packages, a UN/ECE Recommendation 21 code
  kind: z.string().regex(/^[A-Z]{2}$/).optional(),
}).strict();
/** a document's line: a packing list may give no code and no origin for a line, only what the document states */
const docLine = line.extend({ hs: z.string().regex(/^(\d{4,12})?$/), origin: country.or(z.literal("")) }).strict();

/** a UN/LOCODE: two letters for the country, three for the place */
const locode = z.string().regex(/^[A-Z]{2}[A-Z2-9]{3}$/);
const pdfMade = z.object({ sha256: z.string().regex(/^[0-9a-f]{64}$/), size: z.number().int().min(1), pages: z.number().int().min(1) }).strict();
const count = z.number().int().min(0);
const counts = z.record(z.string().max(20), count);
const briefFigures = z.object({
  files: count, reviewed: count, noticeDays: z.number().int(), problems: counts, caught: count, signals: counts, stake: money, staked: count,
  origins: z.array(z.tuple([z.string().max(3), count])).max(300), invoices: count, signedByVerified: count, onHold: z.array(id).max(1000), stages: counts,
}).strict();
/** what the sender states about a document, typed from it (docs/adr/0007); the real product takes none without its number */
const enteredFields = {
  date: iso.optional(), currency: currency.optional(), incoterm: text(M.incoterm).optional(), total: money.optional(),
  packages: z.number().int().min(0).max(1e9).optional(), grossKg: money.optional(), netKg: money.optional(), vessel: text(M.vessel).optional(), voyage: text(M.voyage).optional(),
  flight: text(M.flight).optional(), plate: text(M.plate).optional(), trailer: text(M.trailer).optional(), attached: text(M.attached).optional(), onBoard: iso.optional(), container: text(M.container).optional(), seal: text(M.seal).optional(), shipper: text(M.shipper).optional(), against: text(M.against).optional(), warehouse: text(M.warehouse).optional(), svhNo: text(M.svhNo).optional(), controlPost: text(M.controlPost).optional(), entryPost: text(M.entryPost).optional(), storedOn: iso.optional(), notify: text(M.notify).optional(), freight: z.enum(["prepaid", "collect"]).optional(), transitNo: text(M.transitNo).optional(), unk: text(M.unk).optional(), applicant: text(M.applicant).optional(), regs: text(M.regs).optional(), establishment: text(M.establishment).optional(), establishments: text(M.establishments).optional(), species: text(M.species).optional(), appendix: z.enum(["I", "II", "III"]).optional(), validUntil: iso.optional(), issuedIn: country.optional(),
  driver: text(M.driver).optional(), held: z.enum(["own", "lease", "poa"]).optional(), orderedBy: text(M.orderedBy).optional(), carriedBy: text(M.carriedBy).optional(), grantee: text(M.grantee).optional(), itemCode: text(M.itemCode).optional(), decisionNo: text(M.decisionNo).optional(), itemName: text(M.itemName).optional(), holderInn: z.string().regex(/^\d{10}(\d{2})?$/).optional(), declPost: z.string().regex(/^\d{8}$/).optional(),
  issuingBody: text(M.issuingBody).optional(), form: z.enum(COO_FORMS).optional(), lines: z.array(docLine).max(L.lines).optional(),
  // (a party of the file, or "" for someone else, a party not on Sila: the document's table takes the blank as an
  // answer, doc-fields.ts; manual run 04, a bill to the order of the remitting bank refused here)
  consignee: z.union([id, z.literal("")]).optional(),
  covers: z.object({ packages: z.number().int().min(0).max(1e9).optional(), netKg: money.optional(), batches: z.array(text(LINE_MAX.batch)).max(L.batches).optional(), models: z.array(text(LINE_MAX.model)).max(L.models).optional(), qty: money.optional() }).strict().optional(),
  legalised: z.boolean().optional(), retro: z.enum(["yes", "no"]).optional(), procedure: text(M.procedure).optional(), originCertified: z.boolean().optional(), partial: z.boolean().optional(), holder: id.optional(), producer: id.optional(), producerName: text(M.producerName).optional(), verifyRef: text(M.verifyRef).optional(), produced: iso.optional(), body: text(M.body).optional(),
  inspectedAt: iso.optional(), ter: z.object({ number: text(L.terNumber), tested: iso, cb: z.boolean().optional() }).strict().optional(), basis: z.enum(["lab", "own"]).optional(),
  pol: text(M.pol).optional(), pod: text(M.pod).optional(), polCode: locode.optional(), podCode: locode.optional(),
  latestShipment: iso.optional(), creditBy: iso.optional(), freeUntil: iso.optional(), calls: z.array(docType).max(L.calls).optional(), creditRef: text(M.creditRef).optional(), buyerName: text(M.buyerName).optional(), premium: money.optional(), effective: iso.optional(), cover: z.number().min(L.coverMin).max(L.coverMax).optional(), availableWith: text(M.availableWith).optional(), availableBy: z.enum(["payment", "deferred", "acceptance", "negotiation", "mixed"]).optional(), tenorDays: z.number().int().min(0).max(L.presentationMax).optional(), tenorFrom: z.enum(["sight", "bl", "invoice", "presentation"]).optional(), transferable: z.boolean().optional(), rules: text(M.rules).optional(), presentationDays: z.number().int().min(L.presentationMin).max(L.presentationMax).optional(), tolerance: z.number().min(0).max(L.toleranceMax).optional(), partials: z.enum(["allowed", "not allowed"]).optional(), transship: z.enum(["allowed", "not allowed"]).optional(), transshipAt: text(M.transshipAt).optional(), shutOutBill: text(M.shutOutBill).optional(), shutOut: z.number().int().min(0).max(1e9).optional(), consigneeAsked: z.enum(["order_issuing_bank", "issuing_bank", "applicant", "order_shipper"]).optional(), charterParty: iso.optional(),
  amendment: text(M.amendment).optional(),
  // (what a price carrying the goods past their arrival in the Union includes after it, or a freight invoice's carriage on
  // from the place of arrival, shown apart: value.ts)
  afterImport: money.optional(),
  truckKg: money.optional(),
  marks: text(M.marks).optional(),
  payBank: text(M.payBank).optional(), payBic: z.string().trim().toUpperCase().regex(/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/).optional().or(z.literal("")), payAccount: text(M.payAccount).optional(),
};
/** a document's number as typed, without the invisible characters (format controls: a zero-width space, a soft hyphen) a
 * copy carries in, which read as nothing on screen and made the same paper's number another (QA DR-06) */
const unseen = (v: unknown) => (typeof v === "string" ? v.replace(/\p{Cf}/gu, "") : v);
const entered = z.object({ number: z.preprocess(unseen, text(M.number)).optional(), ...enteredFields }).strict();
const stated = z.object({ number: z.preprocess(unseen, z.string().trim().min(1).max(M.number)), ...enteredFields }).strict();
/** a party named by e-mail, not on Sila yet */
const newParty = z.object({ name: text(200), email, country }).strict();
/** A party named by e-mail: the slice loads any company of that kind with the address, so it is found, not made twice. */
/** a party on another eBL platform, by a DCSA identifying code */
const otherParty = z.object({ name: text(70), platform: z.string().regex(/^[A-Za-z0-9]{1,4}$/), code: text(150), codeList: text(100), codeListName: text(100).optional() }).strict();
const partyEmail = (x: unknown, kind: "carrier" | "bank") => (x && typeof x === "object" && "email" in x ? [{ email: String((x as { email: string }).email), kind }] : undefined);

type Spec = {
  args: z.ZodType<unknown[]>;
  /** what the command loads; `link` is the file a request link is for, when a link sends it */
  need: (args: never[], actor: { org: string; person: string }, link?: string) => Need;
  /** a request link may send it, on its own file */
  link?: boolean;
  /** workspaces whose people may send it (all when absent) */
  ws?: Ws[];
  /** only the server sends it (accounts call it; the command endpoint doesn't know it) */
  system?: boolean;
};

const t = <T extends [z.ZodType, ...z.ZodType[]] | []>(...items: T) => z.tuple(items as never) as unknown as z.ZodTuple<T, null>;
/** The files the daily reminders look at: those still moving, and the D/A collections whose accepted draft falls due
 * after the declaration. */
export const REMINDED = `not cancelled and (decl_state not in ${FILED} or (data->>'payment' = 'cad' and data->>'bankSettled' is null))`;
/**
 * The desks that act for the importer on a file: the importer's own, and its broker's on a client's file the broker runs
 * off Sila (view.ts importerSide, ТК ЕАЭС ст. 405). Each command the importer's side takes lists this, never its own copy
 * of the rule; the policy decides which of the two it is on the file.
 */
const IMPORTER_SIDE: Ws[] = ["trade", "broker"];
const onFile = (a: never[]): Need => ({ files: [a[0] as string] });
const spec = <A extends z.ZodType>(args: A, need: Spec["need"] = onFile, more: Partial<Spec> = {}) => ({ args, need, ...more }) as Omit<Spec, "args"> & { args: A };
/** An importer's appointments, and its files waiting for a broker: what decides whether an unsigned one stays. */
const unsignedOf = (org: string) => ({ mandatesOf: [org], filesWhere: [{ where: "importer = $1 and awaiting_broker is not null and broker is null and not cancelled", params: [org] as unknown[] }] });
/** The files still running (not cancelled, the declaration not approved): what a change to the rules reaches. */
const running = () => ({ filesWhere: [{ where: `not cancelled and decl_state not in ${FILED}`, params: [] as unknown[] }] });

/** What a paper states beside its number (actions.ts PaperDetails): a registration's name and address, a bank's BIC and LEI, a carrier's code, the people an authority to sign names. */
const paperDetails = z.object({ name: text(200).optional(), address: text(300).optional(), bic: text(11).optional(), lei: text(20).optional(), code: text(4).optional(), provider: z.enum(["SMDG", "NMFTA"]).optional(),
  signatories: z.array(text(120)).max(30).optional() }).strict().optional();

/** A requirement's trigger (regulation/trigger.ts), as a goods rule built from the requirements carries it: bounded, as every rule is weighed on every file. */
const trigger: z.ZodType<unknown> = z.lazy(() => z.union([
  z.object({ always: z.literal(true) }).strict(),
  z.object({ agency: z.array(z.number().int().min(0).max(999)).min(1).max(50) }).strict(),
  z.object({ hs: z.array(z.string().regex(/^\d{2,12}$/)).min(1).max(500) }).strict(),
  z.object({ prohibited: z.literal(true) }).strict(),
  z.object({ decree: z.union([z.literal(true), z.string().min(1)]) }).strict(),
  z.object({ listed: z.enum(["certificate", "declaration", "sgr"]) }).strict(),
  z.object({ origin: z.enum(ORIGIN_GROUPS) }).strict(),
  z.object({ preference: z.literal(true) }).strict(),
  z.object({ fta: z.literal(true) }).strict(),
  z.object({ ftaOption: z.enum(["condition", "quota"]) }).strict(),
  z.object({ national: z.enum(["covered", "other"]) }).strict(),
  z.object({ antiDumping: z.enum(["named", "other"]) }).strict(),
  z.object({ country: z.array(country).min(1).max(250) }).strict(),
  z.object({ dispatched: z.array(country).min(1).max(250) }).strict(),
  z.object({ through: z.array(country).min(1).max(250) }).strict(),
  z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).strict(),
  z.object({ mode: z.array(z.enum(MODES)).min(1).max(MODES.length) }).strict(),
  z.object({ firstImport: z.literal(true) }).strict(),
  z.object({ cites: z.union([z.literal("any"), z.literal(1)]) }).strict(),
  z.object({ radio: z.literal(true) }).strict(),
  z.object({ branded: z.literal(true) }).strict(),
  z.object({ purpose: z.array(z.enum(PURPOSES)).min(1).max(PURPOSES.length) }).strict(),
  z.object({ all: z.array(trigger).min(1).max(20) }).strict(),
  z.object({ any: z.array(trigger).min(1).max(20) }).strict(),
  z.object({ not: trigger }).strict(),
]));

// (each command keeps its arguments' type: test/types/command-args.check.ts holds them to what the rules take)
export const TYPED = {
  // ---- links and sign-up from a link
  openedLink: spec(t(z.string().max(100)), (a) => ({ requestTokenPlain: a[0] as string })),
  // only from the e-mailed link that proves the company's mailbox (routes/auth.ts, invite/accept)
  claimAccount: spec(t(id, text(200)), (a) => ({ orgs: [a[0] as string], verificationsOf: [a[0] as string], requestsTo: [a[0] as string] }), { system: true }),
  registerCompany: spec(t(z.object({
    kind: z.enum(["trading", "broker"]), name: text(200), cr: text(60), city: text(80), email, licence: text(60).optional(), customsCode: text(40).optional(),
    person: z.object({ name: text(200), role: text(120), email }).strict(),
  }).strict(), id.optional()), (a) => (a[1] ? { orgs: [a[1] as string], mandatesOf: [a[1] as string], filesWhere: [{ where: "awaiting_broker = $1", params: [a[1] as string] }] } : {}), { system: true }),

  // ---- the importer's side opens and keeps the file
  createShipment: spec(t(z.object({
    // the goods are their lines in the ТН ВЭД (codes): the rules name them and decide their kind
    goods: bi.optional(), category: z.enum(GOODS_KINDS).optional(), mode: z.enum(MODES),
    country, from: country.optional(), place: bi.optional(), locode: locode.optional(), post: id.or(z.literal("")), etd: iso.optional(), eta: iso.optional(), exporter: id.optional(), forwarder: id.optional(), broker: id.optional(),
    currency, incoterm: text(80), termsCode: locode.optional(), invoice: text(80).optional(), lines: z.array(line).max(500).optional(), codes: z.array(z.string().regex(TARIFF_CODE)).min(1).max(200).optional(),
    value: money.optional(), share: z.boolean(), transportRef: text(80).optional(), payment: z.enum(PAYMENT_KINDS).optional(), collection: z.enum(COLLECTIONS).optional(), billKind: z.enum(["ebl", "paper", "swb"]).optional(), telex: z.boolean().optional(), bulk: z.boolean().optional(), multimodal: z.boolean().optional(), freeZone: z.boolean().optional(), credit: id.optional(), financing: z.enum(FINANCING).optional(), importer: id.optional(),
    awaitingBroker: id.optional(), autoRelease: z.boolean().optional(), asked: z.array(id).max(20).optional(),
    // (Sila's fee the wizard showed: the file opens only at it)
    fee: z.number().int().min(0).max(1_000_000).optional(),
    // further suppliers in the same shipment, each with its goods' lines in the ТН ВЭД
    others: z.array(z.object({ exporter: id, codes: z.array(z.string().regex(TARIFF_CODE)).min(1).max(200), origin: country.optional(), incoterm: text(M.incoterm).optional(), currency: currency.optional() }).strict()).max(MAX_OTHER_SUPPLIERS).optional(),
    // the customs clearance left to the importer's forwarder, the shipping line (on Sila or by its e-mail) or the supplier
    clearance: z.object({ as: z.enum(["forwarder", "line", "supplier"]), org: z.union([id, newParty]).optional() }).strict().optional(),
  }).strict()), (a, actor) => {
    const d = a[0] as { importer?: string; exporter?: string; forwarder?: string; broker?: string; awaitingBroker?: string; clearance?: { as: string; org?: unknown }; credit?: string; others?: { exporter: string }[] };
    const importer = d.importer ?? actor.org;
    const by = d.clearance?.org;
    // (a further shipment under a credit on another file: that file, whose credit it takes)
    // (the fee comes from the balance of whoever opens the file: the importer, or its broker opening it for it)
    return { billingOf: [actor.org], ...(d.credit ? { files: [d.credit] } : {}), orgs: [importer, d.exporter, d.forwarder, d.broker, d.awaitingBroker, typeof by === "string" ? by : undefined, ...(d.others ?? []).map((o) => o.exporter)].filter((x): x is string => !!x), mandatesOf: [importer], papersOf: [...new Set([importer, actor.org])],
      ...(by && typeof by === "object" ? d.clearance?.as === "line" ? { partyEmails: partyEmail(by, "carrier") } : { orgEmail: (by as { email: string }).email } : {}) };
  }, { ws: ["trade", "broker"] }),
  correctDetails: spec(t(id, z.object({ codes: z.array(z.string().regex(TARIFF_CODE)).min(1).max(200).optional(), payment: z.enum(PAYMENT_KINDS).optional(), collection: z.enum(COLLECTIONS).optional(), billKind: z.enum(["ebl", "paper", "swb"]).optional(), exporter: id.optional(), forwarder: id.nullable().optional(), broker: id.optional(), awaiting: id.optional(),
    agent: z.union([id, newParty]).optional(),
    terms: z.object({ rule: z.string().min(3).max(3), place: text(80).optional(), code: locode.optional() }).strict().optional(),
    telex: z.boolean().optional(), credit: id.optional(), origin: country.optional() }).strict()),
    // (drawn under a credit on another file: that file, whose credit it takes)
    (a) => { const c = a[1] as { exporter?: string; forwarder?: string; broker?: string; agent?: unknown; credit?: string };
      return { files: [a[0] as string, ...(c.credit ? [c.credit] : [])], orgs: [c.exporter, c.forwarder, c.broker, typeof c.agent === "string" ? c.agent : undefined].filter((x): x is string => !!x), partyEmails: partyEmail(c.agent, "carrier") }; }, { ws: ["trade", "broker"] }),
  // (the appointments the importer named on the file and never signed go with it, unless another of its files waits for
  // the broker: actions.ts dropUnsigned)
  cancelShipment: spec(t(id, text(500), z.discriminatedUnion("kind", [z.object({ kind: z.literal("refunded"), on: iso, amount: money }).strict(), z.object({ kind: z.literal("importBy"), on: iso }).strict()]).optional()), (a, actor) => ({ files: [a[0] as string], ...unsignedOf(actor.org) }), { ws: ["trade", "broker"] }),
  // the credit's cancellation (UCP 600 Art. 10(a)): its bank sends it and records the outcome, its beneficiary answers
  sendCreditCancel: spec(t(id, text(80).optional()), onFile),
  answerCreditCancel: spec(t(id, z.boolean(), text(1000).optional()), onFile),
  recordCreditCancel: spec(t(id, z.boolean(), text(80).optional()), onFile),
  recordExemption: spec(t(id, id, text(80), iso.optional()), onFile, { ws: ["trade", "broker"] }),
  // the declarant's word that the goods under a code aren't a conformity list row's products, and taking it back
  notListed: spec(t(id, z.string().regex(TARIFF_CODE), text(60)), onFile, { ws: ["trade", "broker"] }),
  isListed: spec(t(id, z.string().regex(TARIFF_CODE), text(60)), onFile, { ws: ["trade", "broker"] }),
  listedAgain: spec(t(id, z.string().regex(TARIFF_CODE), text(60)), onFile, { ws: ["trade", "broker"] }),
  // whether the goods under a code are medical devices, asking Roszdravnadzor's registration (323-ФЗ ст. 38)
  setDevice: spec(t(id, z.string().regex(TARIFF_CODE), z.boolean()), onFile, { ws: ["trade", "broker"] }),
  // the goods are paid on the supplier's proforma, which serves as their invoice (and taking it back)
  setProformaServes: spec(t(id, z.boolean()), onFile, { ws: ["trade", "broker"] }),
  // what the goods are imported for where it lifts the proof of conformity (Решение Совета ЕЭК № 130, п. 6); "" takes it back
  setPurpose: spec(t(id, z.enum([...PURPOSES, ""])), onFile, { ws: ["trade", "broker"] }),
  // the goods are one item in parts under the complete item's code, in one consignment or several (ТК ЕАЭС ст. 117); "" takes it back
  setParts: spec(t(id, z.enum(["one", "several", "last", ""])), onFile, { ws: ["trade", "broker"] }),
  // the file with everything on it, any file whose checks name it (checked again once it is gone), and its trail
  deleteShipment: spec(t(id), (a, actor) => ({ filesWhere: [{ where: "id = $1 or (data->'checks')::text like '%' || $1 || '%'", params: [a[0]] }, ...unsignedOf(actor.org).filesWhere], mandatesOf: [actor.org], trailOf: a[0] as string }), { ws: ["trade", "broker"] }),
  // a sandbox's files, every one, with their trails (policy: canClearFiles)
  clearFiles: spec(t(text(500)), () => ({ filesWhere: [{ where: "true", params: [] }], trailOfFiles: true }), { ws: ["admin"] }),
  setShared: spec(t(id, z.boolean()), onFile, { ws: ["trade", "broker"] }),
  setDistribution: spec(t(id, z.boolean()), onFile, { ws: IMPORTER_SIDE }),
  releaseDocuments: spec(t(id, z.array(id).min(1).max(30), z.array(id).min(1).max(300), z.array(z.object({ doc: id, to: z.array(id).min(1).max(30) }).strict()).max(300).optional()), onFile, { ws: ["trade", "broker"] }),
  // the importer's exchange space with its bank, by link: what it shares and what it asks the bank to upload
  shareWithBank: spec(t(id, z.union([id, newParty]), z.array(id).max(300), z.array(id).max(100)),
    (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1]] : [], partyEmails: partyEmail(a[1], "bank") }), { ws: ["trade"] }),
  closeBankSpace: spec(t(id, id), (a) => ({ files: [a[0] as string], orgs: [a[1] as string] }), { ws: ["trade"] }),
  requestItems: spec(t(id, id, z.array(id).max(100)), (a) => ({ files: [a[0] as string], orgs: [a[1] as string] }), { ws: ["trade", "broker"] }),
  updateDates: spec(t(id, iso.optional(), iso.optional()), onFile),
  addInvoice: spec(t(id, z.union([id, newParty]).optional(), z.array(z.string().regex(TARIFF_CODE)).min(1).max(200).optional(), country.optional()), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1] as string] : [], ...(typeof a[1] === "object" ? { orgEmail: (a[1] as { email: string }).email } : {}) })),
  chooseSender: spec(t(id, id, id), (a) => ({ files: [a[0] as string], orgs: [a[2] as string] })),
  dropInvoice: spec(t(id, z.number().int().min(2).max(50)), onFile),
  answerQuestion: spec(t(id, id, bi), onFile, { ws: ["trade", "broker"] }),
  passOn: spec(t(id, z.array(id).min(1).max(30)), onFile, { ws: ["trade", "broker"] }),
  askOptional: spec(t(id, id), onFile, { ws: ["trade", "broker"] }),
  replyQuestion: spec(t(id, id, bi, id.optional()), onFile, { ws: ["trade", "broker", "customs", "agency"] }),
  // the importer's other files with the same supplier: the contract on one of them is what fills this file's row
  // (the files of the same truck the importer's side works on: their documents, read; QA RD-07)
  takeTripDoc: spec(t(id, z.string().trim().min(1).max(80)), (a, actor) => ({ files: [a[0] as string], filesWhere: [{ where: "(importer = $1 or broker = $1) and id <> $2 and cancelled = false and data->>'mode' = 'land'", params: [actor.org, a[0]], readonly: true }] }), { ws: ["trade", "broker"] }),
  reuseContract: spec(t(id), (a) => ({ files: [a[0] as string], filesWhere: [{ where: "importer = (select importer from shipments where id = $1) and id <> $1 and exporter = (select exporter from shipments where id = $1)", params: [a[0]], readonly: true }] }), { ws: IMPORTER_SIDE }),
  confirmCodes: spec(t(id), onFile, { ws: ["broker"] }),

  // ---- documents into the file
  submitDocument: spec(t(id, id, file.optional(), z.enum(["member", "link"]).optional(), z.object({
    dates: z.object({ etd: iso, eta: iso.optional() }).strict().optional(), agent: z.union([id, newParty]).optional(),
    containers: text(500).optional(),
    originals: z.object({ issued: z.number().int().min(1).max(9).optional() }).strict().optional(),
  }).strict().optional(), stated), (a) => {
    const ag = (a[4] as { agent?: unknown } | undefined)?.agent;
    return { files: [a[0] as string], orgs: typeof ag === "string" ? [ag] : [], partyEmails: partyEmail(ag, "carrier") };
  }),
  addDocument: spec(t(id, docType, file.optional(), stated, id.optional(), z.enum(["member", "link"]).optional()), onFile),
  resolveReview: spec(t(id, text(200).optional()), (a) => ({ reviews: [a[0] as string] })),
  makeBankSet: spec(t(id, z.array(id).max(60), z.object({ bank: text(200), ref: text(80) }).strict().optional()), onFile),
  // the bank a credit or a collection goes through: named by the importer, presented to by the seller, and its own record
  nameBank: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1]] : [], partyEmails: partyEmail(a[1], "bank") }), { ws: ["trade"] }),
  // the credit asked of another bank before one is issued: the first bank's request withdrawn
  askAnotherBank: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1]] : [], partyEmails: partyEmail(a[1], "bank") }), { ws: ["trade"] }),
  nameSupplier: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1]] : [], ...(typeof a[1] === "object" ? { orgEmail: (a[1] as { email: string }).email } : {}) }), { ws: ["trade", "broker"] }),
  presentBankSet: spec(t(id, id, text(200)), onFile),
  presentAsTheyAre: spec(t(id, z.boolean().optional(), z.boolean().optional()), onFile),
  // the supplier's answer to the order, and the collecting bank's to the collection (on their links or in their accounts)
  answerOrder: spec(t(id, z.boolean(), text(500).optional()), onFile),
  // the supplier's answer to a change to the order it accepted, and the importer's side withdrawing one it hasn't answered
  answerOrderChange: spec(t(id, z.boolean(), text(500).optional()), onFile),
  withdrawOrderChange: spec(t(id), onFile, { ws: ["trade", "broker"] }),
  declineRequest: spec(t(id, text(500)), onFile),
  answerCollection: spec(t(id, z.boolean(), text(80).optional(), text(1000).optional()), onFile),
  recordBankAct: spec(t(id, id, z.enum(BANK_ACTS), text(80), text(1000).optional(), z.array(id).max(40).optional(),
    z.object({ disposal: z.enum(DISPOSALS).optional(), maturity: iso.optional() }).strict().optional()), onFile),
  // the importer's bank's advice, its own document uploaded as it is (under a collection, the presentation to the importer)
  sendAdvice: spec(t(id, id, file.optional(), stated), onFile),
  answerAmendment: spec(t(id, id, z.boolean()), onFile),
  answerWaiver: spec(t(id, id, z.boolean()), onFile, { ws: ["trade"] }),
  // the applicant checked the credit its bank issued against its application, and takes it
  // paid in advance: the seller confirms the importer's payment reached its account, from its account or its link
  confirmPayment: spec(t(id), onFile),
  markPaid: spec(t(id), onFile),
  confirmPriceChange: spec(t(id), onFile, { ws: ["trade"] }),
  recordRelease: spec(t(id, z.object({ on: iso.optional(), ref: z.string().trim().max(40).optional(), no: z.string().trim().max(40).optional() }).strict().optional()), onFile, { ws: IMPORTER_SIDE }),
  recordEarlyRelease: spec(t(id, z.object({ ref: z.string().trim().min(3).max(40), basis: z.enum(["aeo", "priority", "investment", "listed"]), on: iso.optional() }).strict()), onFile, { ws: ["trade", "broker"] }),
  openAsked: spec(t(id, z.string().min(1).max(60)), onFile),
  receiveBills: spec(t(id), onFile, { ws: IMPORTER_SIDE }),
  // the importer's record of what it did at its bank (paid, accepted, settled there): the day and its own reference
  honourCollection: spec(t(id, id, iso.optional(), text(80).optional()), onFile, { ws: ["trade"] }),
  // and of its bank's release of the documents, where the bank isn't on Sila: the bank's reference and the day
  recordBankRelease: spec(t(id, text(80), iso.optional()), onFile, { ws: ["trade"] }),
  askFinancing: spec(t(id, z.enum(FINANCING).nullable()), onFile, { ws: ["trade"] }),
  answerFinancing: spec(t(id, z.boolean(), text(80), iso.optional(), text(300).optional()), onFile),
  // the goods in before the original bills: the importer's record of its bank's shipping guarantee to the carrier (the
  // bank's reference and the day), of an original bill handed to the agent after for the guarantee (by the importer or
  // the agent), of the guarantee returned to the bank (the importer) and of its cancellation (the bank, from its link)
  recordGuarantee: spec(t(id, text(80), iso.optional()), onFile, { ws: ["trade"] }),
  returnGuarantee: spec(t(id), onFile),
  returnGuaranteeToBank: spec(t(id), onFile, { ws: ["trade"] }),
  cancelGuarantee: spec(t(id), onFile),
  // the VAT exemption for process equipment for the shipment, under the importer's certificate: its reference and the day
  recordIndustry: spec(t(id, text(80), iso.optional()), onFile, { ws: IMPORTER_SIDE }),
  recordDutyExempt: spec(t(id, z.enum(DUTY_BASES), text(80), iso.optional(), z.array(z.string().regex(TARIFF_CODE)).max(200).optional(), z.number().positive().max(1e12).optional()), onFile, { ws: IMPORTER_SIDE }),
  sendOriginals: spec(t(id, text(80).optional(), text(80).optional()), onFile),
  returnOriginals: spec(t(id, text(80), text(80).optional()), onFile),
  sendSetOriginals: spec(t(id, id, text(80), text(80).optional()), onFile),
  // (a collection's documents found missing or other than listed, advised at once: URC 522 Art. 12(a))
  receiveOriginals: spec(t(id, id, text(80).optional(), z.array(z.object({ doc: id, how: z.enum(SHORTS), note: text(200).optional() }).strict()).max(60).optional()), onFile),
  setCollectionTerms: spec(t(id, z.object({ account: text(80), remitting: text(120).optional(), charges: z.enum(["drawee", "drawer"]), protest: z.boolean(), onUnpaid: z.enum(["hold", "return", "protest"]),
    tenor: z.object({ days: z.number().int().min(1).max(360), from: z.enum(["sight", "bl"]) }).strict().optional(), other: text(500).optional() }).strict()), onFile),
  instructCollection: spec(t(id, id, z.enum(["hold", "return", "protest", "amend", "deliver"]), text(1000).optional(),
    z.object({ amount: z.number().positive().max(1e12).optional(), waiveCharges: z.boolean().optional(), to: text(200).optional(), against: z.number().positive().max(1e12).optional(), drawee: z.boolean().optional() }).strict().optional()), onFile),
  refuseCollection: spec(t(id, id, text(1000)), onFile, { ws: ["trade"] }),
  declineCredit: spec(t(id, text(80), text(1000)), onFile),
  declineAmendment: spec(t(id, id, text(80), text(1000)), onFile),
  releaseGoods: spec(t(id, text(80), text(200).optional()), onFile),
  instructBankOnGoods: spec(t(id, z.enum(["release", "keep"]), text(200).optional()), onFile),
  recordPackagePdf: spec(t(id, z.string().regex(/^SCR-[A-Z0-9-]{1,40}$/), pdfMade), onFile, { system: true }),
  recordSetPdf: spec(t(id, id, pdfMade), onFile, { system: true }),
  opsAlert: spec(t(z.string().regex(/^[a-z][a-z0-9:-]{0,79}$/), z.boolean(), bi), () => ({}), { system: true }),
  recordBrief: spec(t(z.string().regex(/^[a-z]{2,20}$/), z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), briefFigures, pdfMade), (a) => ({ briefsOf: a[0] as string }), { system: true }),

  // ---- bills of lading and eBLs
  askLine: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1] as string] : [], partyEmails: partyEmail(a[1], "carrier") })),
  askForOrder: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1] as string] : [], partyEmails: partyEmail(a[1], "carrier") }), { ws: ["trade", "broker"] }),
  // the supplier names its forwarder under C and D terms (a forwarder known by its e-mail is the same company)
  nameForwarder: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1] as string] : [], ...(typeof a[1] === "object" ? { orgEmail: (a[1] as { email: string }).email } : {}) })),
  // the supplier hands its document request to its forwarder at origin, and takes it back
  // a document beyond the law's, asked of a party on the file, and withdrawn
  askDocument: spec(t(id, z.enum(DOC_TYPES), z.union([id, newParty]), text(80).optional()), (a) => ({ files: [a[0] as string], orgs: typeof a[2] === "string" ? [a[2] as string] : [], ...(typeof a[2] === "object" ? { orgEmail: (a[2] as { email: string }).email } : {}) }), { ws: ["trade", "broker"] }),
  withdrawAsk: spec(t(id, text(40)), onFile, { ws: ["trade", "broker"] }),
  // shared with other companies on the file, by its sender or its asker (policy.ts shareTargets)
  shareAsk: spec(t(id, text(40), z.array(id).min(1).max(20)), (a) => ({ files: [a[0] as string], orgs: a[2] as unknown as string[] }), { ws: ["trade", "broker"] }),
  sendDoc: spec(t(id, id, z.array(id).min(1).max(20)), (a) => ({ files: [a[0] as string], orgs: a[2] as unknown as string[] }), { ws: ["trade", "broker"] }),
  // how the goods travel, after opening; the bill released by telex at release; the clearance left to another party
  setCarriage: spec(t(id, z.object({ mode: z.enum(MODES).optional(), post: id.optional(), bulk: z.boolean().optional(), multimodal: z.boolean().optional(), handover: z.boolean().optional() }).strict()), onFile),
  releaseByTelex: spec(t(id, text(80).optional()), onFile),
  arrangeClearance: spec(t(id, z.object({ as: z.enum(["forwarder", "line", "supplier"]), org: z.union([id, newParty]).optional() }).strict()), (a) => {
    const by = (a[1] as { as: string; org?: unknown }).org;
    return { files: [a[0] as string], orgs: typeof by === "string" ? [by] : [], ...(by && typeof by === "object" ? (a[1] as { as: string }).as === "line" ? { partyEmails: partyEmail(by, "carrier") } : { orgEmail: (by as { email: string }).email } : {}) };
  }, { ws: ["trade"] }),
  handOver: spec(t(id, z.union([id, newParty]), z.array(id).max(60).optional()), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1] as string] : [], ...(typeof a[1] === "object" ? { orgEmail: (a[1] as { email: string }).email } : {}) })),
  takeBack: spec(t(id), onFile),
  // the party the importer left the customs clearance to names the brokerage (one on Sila, or by its e-mail)
  nameBroker: spec(t(id, z.union([id, z.object({ email, name: text(200).optional() }).strict()])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1] as string] : [],
    ...(typeof a[1] === "object" ? { partyEmails: [{ email: (a[1] as { email: string }).email, kind: "broker" as const }] } : {}) })),
  startBl: spec(t(id, z.enum(["form", "pdf"])), onFile),
  saveBl: spec(t(id, z.object({
    number: text(60).optional(), vessel: text(120).optional(), voyage: text(60).optional(), pol: text(120).optional(), polCode: locode.optional(), pod: text(120).optional(), onBoard: z.union([z.literal(""), iso]).optional(), eta: z.union([z.literal(""), iso]).optional(),
    containers: z.array(z.object({ no: text(20), seal: text(30) }).strict()).max(200).optional(), shared: z.boolean().optional(),
    goods: z.array(z.object({ desc: text(500), packages: z.number().int().min(0).max(1e9), kind: text(60), grossKg: money, cbm: money, hs: text(20), container: text(20).optional() }).strict()).max(200).optional(),
    marks: text(1000).optional(), freight: z.enum(["prepaid", "collect"]).optional(), originals: z.number().int().min(1).max(9).optional(), consignee: id.optional(), toOrder: z.boolean().optional(), notify: id.optional(),
    booking: text(35).optional(), terms: z.string().max(50_000).optional(), receipt: z.enum(["CY", "SD", "CFS"]).optional(), delivery: z.enum(["CY", "SD", "CFS"]).optional(),
  }).strict()), onFile),
  sendBlForCheck: spec(t(id), onFile),
  answerBl: spec(t(id, z.boolean(), text(1000).optional()), onFile),
  issueBl: spec(t(id, z.enum(["ebl", "swb", "paper"]), z.boolean().optional(), z.union([id, newParty]).optional(), iso.optional()), (a) => ({ files: [a[0] as string], orgs: typeof a[3] === "string" ? [a[3] as string] : [], partyEmails: partyEmail(a[3], "carrier") })),
  endorseEbl: spec(t(id, id, z.boolean().optional()), onFile),
  // the next holder (a bank, the buyer) is loaded with the file: its verification and eBL terms are checked
  transferEbl: spec(t(id, id, id, text(80).optional(), text(1000).optional(), z.boolean().optional(), iso.optional()), (a) => ({ files: [a[0] as string], orgs: [a[2] as string] })),
  nameSellerBank: spec(t(id, z.union([id, newParty])), (a) => ({ files: [a[0] as string], orgs: typeof a[1] === "string" ? [a[1]] : [], partyEmails: partyEmail(a[1], "bank") }), { ws: ["trade"] }),
  surrenderEbl: spec(t(id, id), onFile, { ws: ["trade", "broker"] }),
  eblToPaper: spec(t(id, id), onFile, { ws: ["trade", "broker"] }),
  // the line or its agent answers on its own account or its link (an eBL passes only between companies on Sila)
  answerSurrender: spec(t(id, id, z.boolean(), text(500).optional()), onFile),
  askAmendment: spec(t(id, text(1000)), onFile, { ws: ["trade", "broker"] }),
  endBlAmendment: spec(t(id, text(500).optional()), onFile),

  // ---- the broker's declaration
  returnItem: spec(t(id, id, bi), onFile, { ws: ["trade", "broker"] }),
  // under a credit, the broker asks the importer for a correction to a document presented to the bank; the importer
  // answers: asks the seller (sent back, or added to the seller's correction of what the bank refused), or in its words
  askImporter: spec(t(id, id, bi), onFile, { ws: ["broker"] }),
  answerBrokerAsk: spec(t(id, id, z.union([z.object({ seller: z.literal(true) }).strict(), z.object({ text: text(1000) }).strict()])), onFile, { ws: ["trade"] }),
  prepareDeclaration: spec(t(id, id.nullish()), onFile, { ws: ["broker"] }),
  approveDeclaration: spec(t(id, id.nullish()), onFile, { ws: ["broker"] }),
  chooseValuationMethod: spec(t(id, z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]), id.nullish()), onFile, { ws: ["broker"] }),
  recordFiled: spec(t(id, z.string().trim().min(3).max(40), file.nullish(), id.nullish()), onFile, { ws: ["broker"] }),
  // what follows the declaration, recorded by the importer or its broker (ending.ts)
  recordStep: spec(t(id, z.string().trim().min(3).max(60), z.object({ ref: z.string().trim().max(40).optional(), on: iso.optional(), kind: z.enum(["released", "refused", "temporary"]).optional(), note: text(500).optional() }).strict()), onFile, { ws: ["trade", "broker"] }),
  recordFilingUndone: spec(t(id, z.enum(["refused", "withdrawn", "releaseRefused"]), z.object({ ref: z.string().trim().min(3).max(40), on: iso.optional() }).strict(), id.nullish()), onFile, { ws: ["broker"] }),
  recordAfterFiling: spec(t(id, z.enum(["examination", "release", "reexport", "destroy", "amendment"]), z.object({ result: z.enum(["matches", "differs"]).optional(), note: text(500).optional(), ref: z.string().trim().max(40).optional(), on: iso.optional() }).strict()), onFile, { ws: ["customs", "broker"] }),

  // ---- customs
  viewPack: spec(t(id), onFile, { ws: ["customs"] }),
  markReviewed: spec(t(id), onFile, { ws: ["customs"] }),
  undoReview: spec(t(id), onFile, { ws: ["customs"] }),
  askQuestion: spec(t(id, bi, docType.optional()), onFile, { ws: ["customs", "agency"] }),
  askDocuments: spec(t(id, z.array(z.object({ type: docType, text: bi }).strict()).min(1).max(30), iso.optional()), onFile, { ws: ["customs", "agency"] }),
  setDigest: spec(t(z.boolean(), z.enum(["arrivals", "daily"]).optional()), () => ({})),
  // the post's own way of working: its notice (the documents a file needs are the law's, the same at every post)
  setPostConfig: spec(t(id, z.object({ notice: z.number().int().min(0).max(30) }).strict()), () => ({}), { ws: ["customs"] }),

  // ---- agencies
  // the desk's own way of working: how many days before arrival it gets a file at the latest (0: the default)
  setBackstop: spec(t(z.number().int().min(0).max(30)), () => ({}), { ws: ["agency"] }),
  viewAgencyFile: spec(t(id), onFile, { ws: ["agency"] }),
  markAgencyChecked: spec(t(id), onFile, { ws: ["agency"] }),
  planAgency: spec(t(id, z.enum(AGENCY_PATHS), z.object({ on: iso, place: bi }).strict().optional()), onFile, { ws: ["agency"] }),
  recordOutcome: spec(t(id, z.enum(OUTCOMES), text(80), text(1000).optional()), onFile, { ws: ["agency"] }),

  // ---- companies, teams and appointments
  // the files that were waiting for this brokerage to register go to it with the appointment
  appointBroker: spec(t(id, z.boolean(), id.optional()), (a, actor) => ({ orgs: [a[0] as string], mandatesOf: [actor.org], papersOf: [actor.org], files: a[2] ? [a[2] as string] : [],
    filesWhere: [{ where: "importer = $1 and awaiting_broker = $2", params: [actor.org, a[0] as string] }] }), { ws: ["trade"] }),
  // by the brokerage's e-mail: one on Sila (its own address, or someone's working there) is appointed, one that isn't is
  // invited with its appointment signed; the files waiting for that brokerage go to it with the appointment
  appointBrokerByEmail: spec(t(email, z.boolean(), id.optional()), (a, actor) => ({ ...(a[2] ? { files: [a[2] as string] } : {}), mandatesOf: [actor.org], papersOf: [actor.org],
    partyEmails: [{ email: a[0] as string, kind: "broker" as const }],
    filesWhere: [{ where: "importer = $1 and awaiting_broker in (select id from orgs where kind = 'broker' and lower(email) = lower($2) union select org from people where lower(email) = lower($2) and not \"left\")", params: [actor.org, a[0] as string] }] }), { ws: ["trade"] }),
  // a shipment given to a broker the importer appointed: its appointment in force covers it, nothing is signed
  chooseBroker: spec(t(id, id, z.boolean()), (a, actor) => ({ files: [a[0] as string], orgs: [a[1] as string], mandatesOf: [actor.org] }), { ws: ["trade"] }),
  setMandateSharing: spec(t(id, z.boolean()), (a) => ({ mandates: [a[0] as string] }), { ws: ["trade"] }),
  // (with the client's files the brokerage has or is asked for that aren't declared: they come back to the client, D260)
  recordBrokerContract: spec(t(id, text(60), z.string().max(40)), (a) => ({ mandates: [a[0] as string] }), { ws: ["broker"] }),
  // (a declaration signed and not yet recorded filed goes back with the file: actions.ts brokerOff, QA WL-13)
  endMandate: spec(t(id), (a) => ({ mandates: [a[0] as string], filesWhere: [{ where: `not cancelled and decl_state not in ${FILED} and importer = (select importer from mandates where id = $1) and (broker = (select broker from mandates where id = $1) or awaiting_broker = (select broker from mandates where id = $1))`, params: [a[0]] }] }), { ws: ["trade", "broker"] }),
  renewPaper: spec(t(docType, file.optional(), entered.optional(), paperDetails), (_a, actor) => ({ papersOf: [actor.org], verificationsOf: [actor.org], filesWhere: [{ where: "importer = $1 and decl_state = 'not_ready'", params: [actor.org] }] }), { ws: ["trade", "broker"] }),
  addPaper: spec(t(docType, file, stated, paperDetails), (_a, actor) => ({ papersOf: [actor.org], verificationsOf: [actor.org], filesWhere: [{ where: "importer = $1 and decl_state = 'not_ready'", params: [actor.org] }] }), { ws: ["trade", "broker"] }),
  inviteOrg: spec(t(text(200), country, email, z.enum(["exporter", "forwarder"]).optional()), (a) => ({ orgEmail: a[2] as string }), { ws: ["trade", "broker"] }),
  inviteClient: spec(t(text(200), email), () => ({}), { ws: ["broker"] }),
  // a client the brokerage holds a contract with, signed outside Sila: the companies of its ИНН decide whether it is recorded already
  recordClient: spec(t(z.object({ name: text(200), inn: z.string().regex(/^\s*\d{10}(\d{2})?\s*$/), kpp: text(12).optional(), ogrn: z.string().regex(/^\s*\d{13}(\d{2})?\s*$/), address: text(300), email: email.optional(), contract: z.object({ no: text(60), on: z.string().max(40) }).strict() }).strict()),
    (a, actor) => ({ orgsByInn: (a[0] as { inn: string }).inn.replace(/\s/g, ""), mandatesOf: [actor.org] }), { ws: ["broker"] }),
  // the brokerage by its e-mail (one already on Sila is appointed, not invited), and the importer's appointments
  inviteBroker: spec(t(text(200), email, id.optional()), (a, actor) => ({ ...(a[2] ? { files: [a[2] as string] } : {}), mandatesOf: [actor.org], partyEmails: [{ email: a[1] as string, kind: "broker" as const }] }), { ws: ["trade"] }),
  acceptAppointment: spec(t(id), (a, actor) => ({ orgs: [a[0] as string], mandatesOf: [a[0] as string], papersOf: [actor.org], filesWhere: [{ where: "importer = $1 and awaiting_broker = $2", params: [a[0], actor.org] }] }), { ws: ["broker"] }),
  declineAppointment: spec(t(id, text(500).optional()), (a, actor) => ({ orgs: [a[0] as string], mandatesOf: [a[0] as string], filesWhere: [{ where: "importer = $1 and awaiting_broker = $2", params: [a[0], actor.org] }] }), { ws: ["broker"] }),
  // a shipment a client asked its broker to take on, answered by the broker
  acceptShipment: spec(t(id), (a, actor) => ({ files: [a[0] as string], papersOf: [actor.org] }), { ws: ["broker"] }),
  declineShipment: spec(t(id, text(500).optional()), onFile, { ws: ["broker"] }),
  setContact: spec(t(email), () => ({}), { ws: ["trade", "broker"] }),
  reissueLink: spec(t(id), (a) => ({ orgs: [a[0] as string], filesWhere: [{ where: "$1 = any(parties) and not cancelled", params: [a[0]] }] }), { ws: ["trade", "broker"] }),
  setCustomsCode: spec(t(text(40), text(9).optional()), () => ({}), { ws: ["trade"] }),
  // the importer's industrial exemption certificate from Minpromtorg, with the tariff codes or headings it lists; or none
  setIndustry: spec(t(z.object({ ref: text(80), on: iso, codes: z.array(z.string().regex(/^\d{4,12}$/)).min(1).max(300) }).strict().nullable()), () => ({}), { ws: ["trade"] }),
  setOwnEmail: spec(t(email), () => ({}), { system: true }),
  // the files still being prepared that list the company papers as shipment documents, from before they were the account's
  papersToAccounts: spec(t(), () => ({ filesWhere: [{ where: `decl_state not in ${FILED} and not cancelled and data->'checklist' @> '[{"fromPapers": true}]'`, params: [] }] }), { system: true }),
  // (both in pages of the files' ids, as ops/papers.ts takes them in the background: AR-05)
  recheckFiles: spec(t(z.array(id).max(1000).optional()), (a) => ({ filesWhere: [a[0] ? { where: "id = any($1)", params: [a[0]] } : { where: "not cancelled and decl_state <> 'released' and data->'declaration'->'release' is null", params: [] }] }), { system: true }),
  // a new version of the ТН ВЭД active: the files not yet declared take it (actions.ts retariffFiles)
  retariffFiles: spec(t(z.array(id).max(1000).optional()), (a) => ({ filesWhere: [a[0] ? { where: "id = any($1)", params: [a[0]] } : { where: `not cancelled and decl_state not in ${FILED}`, params: [] }] }), { system: true }),
  changeEmail: spec(t(id, email), (a) => ({ orgs: [a[0] as string], mandatesOf: [a[0] as string], filesWhere: [{ where: "$1 = any(parties) and not cancelled", params: [a[0]] }] }), { ws: ["trade", "broker"] }),
  addMember: spec(t(z.object({ name: text(200), email, title: text(120).optional(), admin: z.boolean().optional(), licence: text(60).optional() }).strict()), () => ({})),
  addOrg: spec(t(z.union([
    z.object({ kind: z.literal("carrier"), name: z.object({ en: text(200), ru: text(200).optional() }).strict(), email, country, city: text(120).optional(), modes: z.array(z.enum(MODES)).max(3).optional() }).strict(),
    z.object({ kind: z.literal("bank"), name: z.object({ en: text(200), ru: text(200).optional() }).strict(), email, country, city: text(120).optional() }).strict(),
    z.object({ kind: z.literal("agency"), body: text(40), email }).strict(),
  ])), (a) => { const d = a[0] as { kind: string; email: string }; return d.kind === "carrier" || d.kind === "bank" ? { partyEmails: [{ email: d.email, kind: d.kind }] } : {}; }, { ws: ["admin"] }),
  addPersonAt: spec(t(id, z.object({ name: text(200), email, title: text(120).optional(), post: id.optional() }).strict()), (a) => ({ orgs: [a[0] as string] }), { ws: ["admin"] }),
  setAccess: spec(t(id, z.object({ admin: z.boolean().optional(), licence: text(60).nullable().optional() }).strict()), () => ({})),
  removeMember: spec(t(id), () => ({})),
  // deleting one's own account: each seat it holds, its company's people loaded to keep an admin (routes/auth.ts)
  closeAccount: spec(t(), () => ({})),
  // Sila deleting someone's account at their request: each seat, with that seat's company and its people (routes/admin.ts)
  deleteAccountOf: spec(t(id, text(500)), (a) => ({ colleaguesOf: [a[0] as string] }), { ws: ["admin"] }),
  // a company's admin closing its account: its files still in progress (any stops it) and its appointments
  closeCompany: spec(t(), (_a, actor) => ({ mandatesOf: [actor.org], filesWhere: [{ where: `($1 = any(parties) or awaiting_broker = $1) and not cancelled and decl_state not in ${FILED}`, params: [actor.org] }] }), { ws: ["trade", "broker"] }),
  removePersonAt: spec(t(id, id), (a) => ({ orgs: [a[0] as string] }), { ws: ["admin"] }),
  renamePersonAt: spec(t(id, id, bi), (a) => ({ orgs: [a[0] as string] }), { ws: ["admin"] }),
  joined: spec(t(), () => ({})),
  // people asking to join customs from a colleague's link (customs and its people are always loaded): anyone there makes
  // and switches off their own link, a head decides each ask; the ask itself only the server sends, once the address is
  // confirmed
  openJoinLink: spec(t(z.object({ days: z.number().int().min(1).max(30).optional(), domain: text(253).optional() }).strict()), () => ({}), { ws: ["customs"] }),
  closeJoinLink: spec(t(id), () => ({}), { ws: ["customs"] }),
  askToJoin: spec(t(id, z.object({ name: z.string().trim().min(2).max(200), email, title: text(120).optional(), lang: z.enum(["en", "ru"]).optional() }).strict()), () => ({}), { system: true }),
  decideJoin: spec(t(id, z.boolean()), () => ({}), { ws: ["customs"] }),
  // in its workspace only, never from a link: whoever holds a link must not add where a buyer's payments go
  addAccount: spec(t(text(64), text(200), file), (_a, actor) => ({ orgs: [actor.org], filesWhere: [{ where: "$1 = any(parties)", params: [actor.org] }] }), { ws: ["trade"] }),
  // of the accounts Sila verified, from a link too
  pickAccount: spec(t(id, text(64)), onFile),

  // ---- messages and notices
  // with the sender's messages to that company still unread: one e-mail until the conversation is read
  // (and the person written to; a link's answer goes to whoever wrote to it last about the file: the file's messages)
  sendMessage: spec(t(id, bi, id.optional(), docType.optional(), id.optional()), (a, actor) => a[2]
    ? { files: [a[2] as string], orgs: [a[0] as string], messagesTo: { to: a[0] as string, from: actor.org }, messagesAbout: { shipment: a[2] as string, org: actor.org } }
    : { orgs: [a[0] as string], mandatesOf: [actor.org], filesWhere: [{ where: "parties @> $1::text[]", params: [[actor.org, a[0] as string]] }], messagesTo: { to: a[0] as string, from: actor.org } }),
  readMessages: spec(t(id, id.optional(), id.optional()), (a, actor) => ({ messagesTo: { to: actor.org, from: a[0] as string } })),
  markRead: spec(t(z.enum(WORKSPACES)), (a, actor) => ({ noticesFor: { org: actor.org, ws: a[0] as string } })),

  // ---- Sila
  decideVerification: spec(t(id, z.boolean(), text(1000).optional(), z.enum(["maker", "trader"]).optional()), (a) => ({ verifications: [a[0] as string], verificationFiles: true }), { ws: ["admin"] }),
  checkByHand: spec(t(id, text(80)), (a) => ({ verifications: [a[0] as string], verificationFiles: true }), { ws: ["admin"] }),
  decideAlert: spec(t(id, id, z.boolean(), text(1000)), (a) => ({ orgs: [a[0] as string], filesWhere: [{ where: "$1 = any(parties)", params: [a[0]] }] }), { ws: ["admin"] }),
  // ---- sanctions screening: what the daily screening found on a company or its signatory
  screened: spec(t(id, z.object({
    person: id.optional(), signatory: z.boolean().optional(), name: text(300),
    matches: z.array(z.object({ list: z.enum(["rfm", "un", "pp851", "eu", "ofac", "uk", "us"]), ref: text(60), listed: text(300), details: text(300).optional(),
      words: z.array(z.object({ ours: text(80), listed: text(80), how: z.enum(["same", "spelling"]) }).strict()).min(1).max(20),
      unmatched: z.object({ ours: z.array(text(80)).max(20), listed: z.array(text(80)).max(20) }).strict(), countries: z.array(text(80)).max(20).optional(), programs: z.array(text(80)).max(20).optional() }).strict()).max(50),
  }).strict()), (a) => {
    const r = a[1] as { person?: string };
    return { orgs: [a[0] as string], verificationsOf: [a[0] as string], papersOf: [a[0] as string], twinsOf: [a[0] as string], people: r.person ? [r.person] : [], filesWhere: [{ where: "$1 = any(parties)", params: [a[0]] }] };
  }, { system: true }),
  // (with its files not cancelled: the importer and the broker on each are told)
  suspendOrg: spec(t(id, text(500).nullable()), (a) => ({ orgs: [a[0] as string], filesWhere: [{ where: "parties @> $1::text[] and not cancelled", params: [[a[0] as string]] }] }), { ws: ["admin"] }),
  // the company, its appointments, and every open file it is on (its own are cancelled, the others' parties told)
  removeOrg: spec(t(id, text(500)), (a) => ({ orgs: [a[0] as string], mandatesOf: [a[0] as string], filesWhere: [{ where: "($1 = any(parties) or awaiting_broker = $1) and not cancelled", params: [a[0]] }] }), { ws: ["admin"] }),
  // ---- due diligence on every party (docs/adr/0021): what the automatic checks found, and the reviewer's call on it
  diligenced: spec(t(id, z.object({
    checks: z.array(z.object({
      key: z.enum(["pep", "registry", "ownership", "media", "domain", "papers", "egrul", "representative"]), state: z.enum(["clear", "found", "none", "failed"]), at: iso,
      source: bi, note: bi,
      items: z.array(z.object({ label: text(300), detail: text(500).optional(), url: z.string().url().max(500).optional(), paper: docType.optional(),
        finding: z.enum(["made", "copied", "old"]).optional() }).strict()).max(30).optional(),
      lei: text(20).optional(), entity: text(40).optional(), registration: text(40).optional(), registeredAs: text(80).optional(),
      countries: z.array(z.string().regex(/^[A-Z]{2}$/)).max(20).optional(), freeMail: z.boolean().optional(), ageDays: z.number().int().min(0).max(100_000).optional(),
      reserved: z.boolean().optional(), exists: z.boolean().optional(), throwaway: text(120).optional(), read: z.array(id).max(30).optional(),
      scans: z.array(id).max(30).optional(), entry: text(40).optional(), since: text(10).optional(), ended: text(10).optional(), asOf: text(10).optional(),
      mismatch: z.enum(["absent", "ended", "other-name", "other-number"]).optional(),
    }).strict()).max(8),
    extract: z.object({ read: z.boolean(), number: z.boolean().optional(), name: z.boolean().optional(), signatory: z.boolean().optional() }).strict().optional(),
    letter: z.object({ read: z.boolean(), account: z.boolean().optional(), name: z.boolean().optional() }).strict().optional(),
    vat: z.object({ number: text(20), valid: z.boolean(), name: text(300).optional(), fits: z.boolean().optional() }).strict().optional(),
  }).strict()), (a) => ({ orgs: [a[0] as string], verificationsOf: [a[0] as string], papersOf: [a[0] as string], twinsOf: [a[0] as string], filesWhere: [{ where: "$1 = any(parties)", params: [a[0]] }] }), { system: true }),
  reviewFinding: spec(t(id, z.enum(["pep", "registry", "ownership", "media", "domain", "papers", "egrul", "representative"]), z.boolean(), text(1000)), (a) => ({ orgs: [a[0] as string] }), { ws: ["admin"] }),
  // a foreign supplier gives what verifies it (its registry extract, its signatory, its account), on its link or in its workspace
  giveKyb: spec(t(z.object({ registryNo: text(80).optional(), authority: text(200).optional(), issued: iso.optional(), signatory: text(200).optional(), title: text(120).optional(),
    iban: text(60).optional(), bank: text(200).optional() }).strict(), file.optional(), file.optional()),
    // from a link it changes only the link's file; Sila carries the outcome to the company's other files (kybCarried)
    (_a, actor, link) => (link ? { orgs: [actor.org], files: [link] } : { orgs: [actor.org], filesWhere: [{ where: "$1 = any(parties)", params: [actor.org] }] }), { ws: ["trade"] }),
  kybCarried: spec(t(id), (a) => ({ orgs: [a[0] as string], filesWhere: [{ where: "$1 = any(parties)", params: [a[0]] }] }), { system: true }),
  // what Sila's reader read sure off a stated document's file (reader/reader.ts measure), on the document's own file
  fileRead: spec(t(id, z.object({ ...FILE_READ, lines: z.array(z.object(FILE_READ_LINE).strict()).max(500).optional() }).strict()), (a) => ({ filesWhere: [{ where: "id = (select shipment from docs where id = $1)", params: [a[0]] }] }), { system: true }),
  // ---- eBLs between platforms (DCSA PINT): the holder sends one away; the server records the answer and what arrives
  // the eBL's own file only, with the eBL: another file id finds nothing
  sendEblAway: spec(t(id, id, otherParty), (a) => ({ docs: [a[1] as string] }), { ws: ["trade", "broker"] }),
  attachEbl: spec(t(id, id), (a) => ({ docs: [a[0] as string], files: [a[1] as string] }), { ws: ["trade", "broker"] }),
  surrenderElsewhere: spec(t(id, id), (a) => ({ docs: [a[1] as string] }), { ws: ["trade", "broker"] }),
  askSurrender: spec(t(id, id, z.enum(["delivery", "paper"])), (a) => ({ files: [a[0] as string], docs: [a[1] as string] }), { ws: ["trade", "broker"] }),
  surrenderAnswered: spec(t(id, z.boolean(), text(255).optional()), (a) => ({ docs: [a[0] as string] }), { system: true }),
  eblAnswered: spec(t(id, z.boolean(), text(10), z.string().regex(/^[0-9a-f]{64}$/).optional()), (a) => ({ docs: [a[0] as string] }), { system: true }),
  receiveEbl: spec(t(z.object({
    number: text(20), holder: id, platform: text(4), td: z.string().regex(/^[0-9a-f]{64}$/), toOrder: z.boolean(), issuedAt: iso,
    carrier: z.object({ name: text(70), code: text(4).optional(), provider: z.enum(["SMDG", "NMFTA"]).optional() }).strict(),
    carrierParty: otherParty.optional(),
    shipper: text(70), consignee: id.optional(), vessel: text(50).optional(), voyage: text(50).optional(),
    containers: z.array(text(11)).max(500), packages: z.number().int().min(0), grossKg: z.number().min(0), file: file.optional(), pol: text(100).optional(), polCode: locode.optional(),
    // (the day shipped on board and the planned arrival, where the transport document gives them: dcsa/pint.ts tdFields)
    onBoard: iso.optional(), eta: iso.optional(),
    history: z.array(z.object({ action: text(50), by: text(70), to: text(70).optional(), on: text(4), at: iso }).strict()).max(200),
  }).strict()), (a) => {
    const r = a[0] as { holder: string; consignee?: string; td: string; carrier: { code?: string } };
    return { orgs: [r.holder, ...(r.consignee ? [r.consignee] : [])], filesWhere: [{ where: "$1 = any(parties) and not cancelled", params: [r.holder] }], docsWhere: [{ where: "data->'ebl'->'dcsa'->>'td' = $1", params: [r.td] }], carrierCode: r.carrier.code };
  }, { system: true }),
  eblIssuedByCarrier: spec(t(id, z.object({
    number: text(20), holder: id, td: z.string().regex(/^[0-9a-f]{64}$/), toOrder: z.boolean(), issuedAt: iso,
    shipper: text(70), consignee: id.optional(), vessel: text(50).optional(), voyage: text(50).optional(),
    containers: z.array(text(11)).max(500), packages: z.number().int().min(0), grossKg: z.number().min(0), file: file.optional(), pol: text(100).optional(), polCode: locode.optional(),
    onBoard: iso.optional(), eta: iso.optional(),
  }).strict()), (a) => {
    const r = a[1] as { holder: string; consignee?: string; td: string };
    return { orgs: [a[0] as string, r.holder, ...(r.consignee ? [r.consignee] : [])], filesWhere: [{ where: "$1 = any(parties) and not cancelled", params: [r.holder] }], docsWhere: [{ where: "data->'ebl'->'dcsa'->>'td' = $1", params: [r.td] }] };
  }, { system: true }),
  editOrg: spec(t(id, z.object({
    // one address (or none, to keep the one on record): never a list, never anything mail could read as more
    name: text(200), email: z.union([z.literal(""), email]), cr: text(60).optional(), brokerLicence: text(60).optional(), customsCode: text(40).optional(),
    street: text(70).optional(), postCode: text(10).optional(), carrierCode: z.string().regex(/^[A-Za-z0-9]{0,4}$/).optional(), carrierProvider: z.enum(["SMDG", "NMFTA"]).optional(), terms: z.string().max(50_000).optional(),
    modes: z.array(z.enum(MODES)).max(3).optional(),
  }).strict()), (a) => ({ orgs: [a[0] as string] }), { ws: ["admin"] }),
  addRule: spec(t(z.object({
    // the enums are the core's own lists, so a rule Sila's catalog holds is always one the command takes
    layer: z.enum(LAYERS), type: docType, label: bi.optional(), owner: z.enum(RULE_OWNERS), due: z.enum(MILESTONES),
    // each condition a short list: every rule is weighed on every file, so none may be made heavy
    when: z.object({ modes: z.array(z.enum(MODES)).min(1).max(MODES.length).optional(), origin: z.enum(ORIGIN_GROUPS).optional(), goods: z.array(z.enum(GOODS_KINDS)).min(1).max(GOODS_KINDS.length).optional(), agencies: z.array(z.number().int().min(0).max(999)).max(50).optional(), hs: z.array(z.string().regex(/^\d{2,12}$/)).max(500).optional(), conformity: z.boolean().optional(), incoterms: z.array(text(10)).max(11).optional(), buyerPays: z.enum(["freight", "insurance"]).optional(), payments: z.array(z.enum(PAYMENT_KINDS)).min(1).max(PAYMENT_KINDS.length).optional(), collections: z.array(z.enum(COLLECTIONS)).min(1).max(COLLECTIONS.length).optional(),
      posts: z.array(id).min(1).max(20).optional(), trigger: trigger.refine((x) => JSON.stringify(x).length <= 20_000, "trigger too large").optional(),
      bulk: z.boolean().optional(), multimodal: z.boolean().optional(), invoiceUncertified: z.literal(true).optional(), union: z.boolean().optional(), toRelease: z.literal(true).optional(), viaThird: z.literal(true).optional(), handover: z.boolean().optional(), parts: z.array(z.enum(["one", "several"])).min(1).max(2).optional() }).strict(),
    source: bi, note: bi, optional: bi.optional(),
    // a goods rule built from the requirements: the requirements it asks for, and the body that issues its permit
    law: z.array(z.string().regex(/^[a-z0-9-]{2,60}$/)).min(1).max(20).optional(), issuer: z.string().regex(/^[a-z-]{2,30}$/).optional(),
  }).strict()), () => running(), { ws: ["admin"] }),
  toggleRule: spec(t(id), () => running(), { ws: ["admin"] }),
  // ---- Sila's document rules as this release carries them, published by the server on start
  publishRules: spec(t(), () => running(), { system: true }),
  // Sila's daily round (main.ts): the day's reminders on open files, and the day's e-mail to the people working in Sila
  // (with the D/A collections whose accepted draft falls due after the declaration)
  // (in pages of the files' ids, as the round takes them, ops/round.ts: the first page also asks companies for their papers)
  remindDue: spec(t(z.array(id).max(1000).optional(), z.boolean().optional()), (a) => (a[0]
    ? { filesWhere: [{ where: "id = any($1)", params: [a[0]] }], kybOrgs: a[1] !== false }
    : { filesWhere: [{ where: REMINDED, params: [] }], kybOrgs: true }), { system: true }),
  sendDigests: spec(t(), () => ({ digests: true }), { system: true }),
  // ---- the regulation watcher (ADR 0016): what it found at a source, and what Sila's reviewer made of it
  regulationChanged: spec(t(z.object({
    source: id, publisher: bi, title: bi, url: z.string().url().max(500), rules: z.array(id).max(200),
    added: z.array(text(1000)).max(200), removed: z.array(text(1000)).max(200), more: z.number().int().min(0).optional(), file: z.literal(true).optional(),
  }).strict()), () => ({ orgs: [OPERATOR] }), { system: true }),
  // Sila's fee: the importer's administrator asks for an invoice (a bank transfer); Sila's administrator records it paid from the statement
  requestInvoice: spec(t(z.number().int().min(1).max(10_000_000)), (_a, actor) => ({ billingOf: [actor.org] }), { ws: ["trade"] }),
  recordTopUp: spec(t(id, z.object({ order: text(80), paidOn: iso, rub: z.number().finite().positive().max(10_000_000), payerInn: z.string().regex(/^\d{10}(\d{2})?$/).optional() }).strict()),
    (a) => ({ invoices: [a[0] as string] }), { ws: ["admin"] }),
  // ... and records a refund of an importer's balance, keeps Sila's details for invoices, and switches the fee («Финансы»)
  recordRefund: spec(t(id, z.object({ order: text(80), paidOn: iso, rub: z.number().finite().positive().max(10_000_000) }).strict()), (a) => ({ billingOf: [a[0] as string], orgs: [a[0] as string] }), { ws: ["admin"] }),
  saveSeller: spec(t(z.object({
    name: text(300), inn: text(12), kpp: text(9), ogrn: text(15), address: text(500), bik: text(9), bank: text(300), account: text(20), corrAccount: text(20),
    head: text(200), accountant: text(200).optional(), vat: z.enum(["osn22", "usn5", "usn7", "none"]),
  }).strict()), () => ({}), { ws: ["admin"] }),
  setBilling: spec(t(z.boolean()), () => ({}), { ws: ["admin"] }),
  decideRegChange: spec(t(id, z.enum(["no_change", "rules_changed"]), z.string().trim().min(1).max(2000), z.array(id).max(200).optional()), (a) => ({ regChanges: [a[0] as string] }), { ws: ["admin"] }),
  // a body's ban from its circular, recorded by Sila's reviewer: every open file reads it, so every one is loaded
  publishBan: spec(t(z.object({
    body: id, ref: text(80), issued: iso, url: z.string().url().max(500).optional(), change: id.optional(), product: bi, hazard: bi,
    hs: z.array(z.string().regex(/^(\d{2}|\d{4}|\d{6}|\d{8}|\d{10}|\d{12})$/)).min(1).max(100), countries: z.array(z.string().length(2)).max(250),
    action: z.enum(["ban", "test"]).optional(),
  }).strict()), (a) => ({ ...((a[0] as { change?: string }).change ? { regChanges: [(a[0] as { change: string }).change] } : {}), filesWhere: [{ where: `not cancelled and decl_state not in ${FILED}`, params: [] }] }), { ws: ["admin"] }),
  // the body's circular lifting its measure, recorded by Sila's reviewer: every open file it can be on is loaded
  liftBan: spec(t(z.object({ body: id, lifts: z.array(text(80)).min(1).max(20), ref: text(80), issued: iso, url: z.string().url().max(500).optional(), change: id.optional() }).strict()),
    (a) => ({ ...((a[0] as { change?: string }).change ? { regChanges: [(a[0] as { change: string }).change] } : {}), filesWhere: [{ where: `not cancelled and decl_state not in ${FILED}`, params: [] }] }), { ws: ["admin"] }),
} satisfies Partial<Record<CommandName, unknown>>;
/** (a link may send a command only when the one list says so: `LINK_COMMANDS` in the rules core, SR-19) */
export const REGISTRY: Partial<Record<CommandName, Spec>> = Object.fromEntries(Object.entries(TYPED).map(([name, s]) => [name, { ...s, link: LINK_COMMANDS.has(name) }]));

/** Commands that change nothing anyone else needs to hear about at once. */
export const QUIET: CommandName[] = ["viewPack", "viewAgencyFile", "readMessages", "markRead", "openedLink", "setDigest", "joined", "openAsked"];

/** Consequential acts the command endpoint takes only with a signature made for them (the list lives with the rules). */
export { isSigned, SIGNED } from "@core/actions";
