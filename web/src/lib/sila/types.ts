import type { Consent } from "./consent";
import type { Trigger } from "./regulation/trigger";
import type { Msg } from "./msg";
import type { CircularReading } from "./regulation/circular";
import type { ExciseChoice } from "./regulation/excise";
import type { Bi } from "../i18n";
import type { MailKind } from "./mail";
import type { Finance, Seller } from "./finance";

// The Sila data model (research/07_PLATFORM.md). One shipment file per import; documents are submitted into
// its checklist through Sila; customs reads shared files; Sila admin keeps the rules and verifies parties.

export const WORKSPACES = ["trade", "broker", "customs", "agency", "admin"] as const;
export type Ws = (typeof WORKSPACES)[number];
export type OrgKind = "trading" | "broker" | "customs" | "agency" | "operator" | "carrier" | "bank";
/** Who arranges the customs clearance, where the importer leaves it to another party (Shipment.clearance). */
export type ClearanceBy = "forwarder" | "line" | "supplier";
export const PROFILES = ["importer", "exporter", "forwarder"] as const;
export type Profile = (typeof PROFILES)[number];
export const MODES = ["sea", "air", "land", "rail"] as const;
export type Mode = (typeof MODES)[number];
export const MILESTONES = ["before_shipping", "before_arrival", "before_declaration", "before_release", "after_arrival"] as const;
export type Milestone = (typeof MILESTONES)[number];
export type Verify = "verified" | "pending" | "unverified";

export type Org = {
  id: string;
  kind: OrgKind;
  name: Bi;
  short: Bi;
  country: string;
  city: Bi;
  profile?: Profile;
  verified: Verify;
  member: boolean; // false: reached only by request links so far
  email: string;
  ids: { cr?: string; brokerLicence?: string; vat?: string;
    /** a Russian company's taxpayer number (ИНН), which customs and the banks know it by */
    customsCode?: string;
    /** a Russian company's registration reason code (КПП), which the declaration gives after its ИНН, «ИНН/КПП» (DR-16) */
    kpp?: string;
    /** a bank's business identifier code (ISO 9362) and any company's legal entity identifier (ISO 17442), given with its papers */
    bic?: string; lei?: string };
  /** When the company first accepted Sila's eBL terms (eblRulebook says which version, and by whom). */
  eblTerms?: string;
  /** the eBL Rulebook version the company accepted, by whose signature and when (accepted again on a new version) */
  eblRulebook?: { version: string; by: string; at: string };
  /** A carrier's or agent's modes of transport, as Sila's staff list it: files of other modes don't offer it. None: any. */
  modes?: Mode[];
  /** Suspended by Sila (a registry or licence problem): its people can't act until it is reinstated. */
  suspended?: { at: string; reason: string };
  /** Removed from Sila by its staff (registered by mistake, a duplicate, a test): out of every list, its people's access
   * ended; the record stays for the audit. */
  removed?: { at: string; reason: string };
  /** A government agency: the agencies it answers for, by the FCS's numbers in the ТН ВЭД (Rospotrebnadzor 2; Minpromtorg 5, 51–53). */
  agencies?: number[];
  /** An agency: how many days before arrival its desk gets a file at the latest, as its head set it (periods.ts otherwise). */
  backstop?: { days: number; at: string; by: string };
  /** Customs: the links its people made for colleagues to ask to join, and the asks made from them, each waiting for a
   * head to approve or refuse it. Customs' own: no one else reads them; an officer who isn't a head reads only its own links. */
  joins?: { links: JoinLink[]; asks: JoinAsk[] };
  /** A foreign company's verification, kept up to date all the time (research/18 §6). */
  kyb?: Kyb;
  /** What sanctions screening found on a company that isn't verified as a foreign company (its own checks hold its alerts). */
  alerts?: KybAlert[];
  /** Sila's due diligence on the party (docs/adr/0021): what the automatic checks found, for Sila's reviewers only. */
  dd?: Diligence;
  /** An importer: the products (6-digit HS codes) it has brought in before, from its earlier declarations. */
  imported?: string[];
  /** The companies it has worked with on files (its suppliers, forwarders, brokers, banks, lines and buyers), kept when
   * a file is deleted or cleared: its own to read. */
  partners?: string[];
  /** The partners it took off its list (the owner c39), each back on it once a file with it is open again: its own to read. */
  dropped?: string[];
  /** The account it works under, where the platform keeps its accounts apart (demo-accounts.ts accountsWorld): its seats
   * are offered its own account's companies and the bodies every account shares, never another account's. */
  world?: string;
  /** A foreign supplier: whether its registration is for making goods or for trading them. */
  activity?: "maker" | "trader";
  /** Where it is: the street and postcode beside its city and country (an issuing carrier's address goes on its bills). */
  address?: { street: string; postCode?: string };
  /** Who its authority to sign (or, in Russia, its authenticated signatories) names as signing for it: on a request
   * link its signer is one of them. */
  signatories?: string[];
  /** A shipping line or NVOCC: its carrier code (SMDG for lines, SCAC from NMFTA for NVOCCs) and its standard terms. */
  carrier?: { code: string; provider: "SMDG" | "NMFTA"; terms?: string };
  /** A supplier licensed in a free zone: goods coming out of one count as foreign goods (ТК ЕАЭС ст. 201, 205). */
  freeZone?: Bi;
  /** A foreign supplier: consignments an agency refused, as recorded from the agency's system (its record of failures). */
  refused?: { org: string; at: string; ref: string; outcome: Outcome; goods: Bi; file?: string }[];
};

/**
 * The things Sila checks about a foreign company from what it gave: that it exists in its country's registry, that the
 * person signing may sign for it, and, where it gave one (optional: the owner, 10 November), that the bank account on its
 * invoices is its own (kyb.ts kybKeysOf). Each check keeps where it was made.
 */
export type KybKey = "registry" | "signatory" | "bank";
/** `severity`: what a check that didn't pass found, for Sila's reviewer (high: can't be right as given; medium: look at it). */
export type KybCheck = { state: "ok" | "pending" | "suspended" | "missing"; at?: string; source: Bi; ref?: string; severity?: Severity };
/** How much a finding weighs for Sila's reviewer: high, it can't be right as given; medium, it needs a look. */
export type Severity = "high" | "medium";
/**
 * What monitoring found: a possible match on a sanctions list. Open until a Sila reviewer clears it or confirms it.
 * (`registry`, `bank` and `signer`: changes Sila watched before, kept on the record; it watches them no longer.)
 */
export type KybAlert = {
  id: string; at: string; kind: "registry" | "bank" | "signer" | "sanctions"; text: Bi;
  state: "open" | "cleared" | "confirmed"; decided?: { by: string; at: string; note: string };
  /** a sanctions screening's possible matches, closest first, for the reviewer to compare */
  matches?: SanctionMatch[];
};
/** A name on a sanctions list that screening found close to a company's name or its signatory's. */
/** the lists Sila screens against (docs/adr/0021) */
export type SanctionList = "rfm" | "un" | "pp851" | "eu" | "ofac" | "uk" | "us";
/**
 * A possible match on a sanctions list, and why: the words of the two names matched one to one (`same`: the same word;
 * `spelling`: the same name in another spelling), and those left over on each side. No score: the rule is met or not.
 * (Matches recorded before the words were kept have none.)
 */
export type SanctionMatch = { list: SanctionList; ref: string; listed: string; words?: { ours: string; listed: string; how: "same" | "spelling" }[]; unmatched?: { ours: string[]; listed: string[] }; countries?: string[]; programs?: string[];
  /** what the list says of them beside the names: a person's birth date and place, a company's ИНН and ОГРН, the act */
  details?: string };
/**
 * `since`: verified (by Sila's reviewer, on its application) and monitored since. `asked`: Sila asked the supplier, on
 * its link, for what verifies it, with no period (`due` and `lapsed`: the period asks made before 18 October 2026 had).
 * `given`: what the supplier gave. `refused`: Sila's reviewer rejected its application, and why (it gives again).
 */
export type Kyb = { checks: Record<KybKey, KybCheck>; since?: string; alerts: KybAlert[]; asked?: { at: string; due?: string; lapsed?: string }; given?: KybGiven; refused?: { at: string; reasons: Bi[]; by?: string };
  /** the last change a verified supplier made to what verifies it, from where, and whether its buyers were told */
  changed?: { at: string; what: KybKey[]; from: "link" | "workspace"; told?: true };
  /** further accounts its invoices may be paid to, each given by the verified supplier in its workspace with its own
   * bank's letter and checked as the first was (the owner, 3 November) */
  accounts?: KybAccount[] };
/** An account a verified supplier added: the number as it entered it, its bank, its bank's letter, and Sila's check of it. */
export type KybAccount = { id: string; iban: string; bank?: string; letter: string; at: string; by: string; check: KybCheck };
/** What a foreign supplier gives Sila to verify it: its registry extract (a document) and what it states, who signs, and the account if it chooses. */
export type KybGiven = { at: string; extract?: string; letter?: string; registryNo?: string; authority?: string; issued?: string; signatory?: string; title?: string; iban?: string; bank?: string };

/**
 * The checks Sila's due diligence makes on every party automatically (docs/adr/0021), beside the sanctions screening:
 * politically exposed people among those who act for it, its record at the Global LEI register, who owns it, adverse
 * media, and its contact domain. Country risk and the bank account are read from what Sila already holds.
 */
export type DdKey = "pep" | "registry" | "ownership" | "media" | "domain" | "papers" | "egrul" | "representative";
/**
 * What the papers check found on one paper, from the files Sila holds: a file Sila made itself, not one the issuer
 * issued (`made`); a file another company gave Sila first (`copied`); a registry extract issued more than six months
 * ago (`old`). (A paper's number and expiry against the registration are review.ts's.)
 */
export type PaperFinding = "made" | "copied" | "old";
/** One thing a check found, for the reviewer to compare: a name, what it says, and where to see it (papers: which paper, what about it). */
export type DdItem = { label: string; detail?: string; url?: string; paper?: DocType; finding?: PaperFinding; /** the paper it is about, when the party gave several of a kind */ doc?: string };
export type DdCheck = {
  key: DdKey;
  /** clear: nothing found; found: something for Sila's reviewer; none: the source holds nothing on the party; failed: the source couldn't be read */
  state: "clear" | "found" | "none" | "failed";
  at: string;
  /** where the check was made */
  source: Bi;
  note: Bi;
  items?: DdItem[];
  /** registry: the record's LEI, entity status (ACTIVE, INACTIVE) and LEI status (ISSUED, LAPSED, …), and the number
   * it is registered under at its registration authority */
  lei?: string; entity?: string; registration?: string; registeredAs?: string;
  /** ownership: the parents' countries (ISO codes) */
  countries?: string[];
  /** domain: the address is on a free mail service; how many days ago the domain was registered; reserved for examples
   * (example.com, .test), so no company holds it; doesn't exist in the DNS; its mail goes to a throwaway mail service
   * (the mail server that takes it) */
  freeMail?: boolean; ageDays?: number; reserved?: boolean; exists?: boolean; throwaway?: string;
  /** papers: the papers (their documents' ids) whose number is printed in the file's own text, as Sila read it; and
   * those that carry no text to read (a scan or a photo) */
  read?: string[]; scans?: string[];
  /** egrul and representative (Russia's registers, QA RF-07): the party's number there (its OGRN; its entry in the
   * register of customs representatives), since when, the day it was struck off or left the register, the day the
   * register's file is as of; and what doesn't fit: no record under the number given (`absent`), struck off or out of the
   * register (`ended`), the record under another name or company (`other-name`), the entry under another number than
   * the one given (`other-number`) */
  entry?: string; since?: string; ended?: string; asOf?: string; mismatch?: "absent" | "ended" | "other-name" | "other-number";
  /** Sila's reviewer on what was found: relevant (the same person, a real concern) or not */
  review?: { relevant: boolean; by: string; at: string; note: string };
};
export type Diligence = { at: string; checks: DdCheck[] };

/**
 * Someone at a company (or a customs post). `role`: their job title. `admin`: adds and removes people (for customs, the
 * head of the post). `licence`: a brokerage employee's authority to sign declarations (its head's: the register entry it signs under; anyone else's: their machine-readable power of attorney, ГК РФ ст. 185.1); with it, once Sila has checked it (`checking`
 * cleared), they approve declarations. `post`: the customs post an officer works at (none for the pre-arrival desk).
 * `invited`: added by a colleague and not signed in yet. `left`: access removed; kept so the history still names them.
 */
export type Person = { id: string; org: string; name: Bi; role: Bi; email: string; admin?: boolean; licence?: string; post?: string; invited?: string; checking?: string; left?: string;
  /** the account they work under, where the platform keeps its accounts apart (Org.world): at customs, an agency or
   * Sila, a body every account shares, they read their own account's files only */
  world?: string;
  /** the day's e-mail of what is new in their workspace: on unless false */
  daily?: false;
  /** when the last day's e-mail went */
  digestAt?: string;
  /** a request link's contact Sila knows only by e-mail: named by the name they sign with, or give at sign-up */
  unnamed?: true;
  /** at Sila: keeps Sila's details and books («Финансы») beside its main administrator, and nothing else of an
   * administrator's (the owner, c8) */
  finance?: true;
  /** their consent to the processing of their personal data: the version of its text and when (consent.ts) */
  consent?: Consent };

/**
 * A customs post's own settings, approved by its head (research/10 A5): how many days' notice it asks for, and which
 * document rules apply to files arriving there. Rules Sila adds after the head's last approval wait for the next one.
 */
/**
 * A month's integrity brief for a post, made by Sila at the start of the next month from the files shared with the
 * post during it: the figures, and the PDF kept with its fingerprint.
 */
export type Brief = { id: string; post: string; month: string; at: string; figures: import("./brief").BriefFigures; pdf: { sha256: string; size: number; pages: number } };
/**
 * A link someone at customs passes to colleagues to ask to join, until a day, from addresses at one e-mail domain when
 * they give one. No post: who joins may work at a post or at headquarters, and a head places them. The link carries a
 * code the server makes from its id; it is never stored. Switched off by its maker or a head, or by its maker's next one.
 * (`post`: links made before, for the maker's post.)
 */
export type JoinLink = { id: string; post?: string; by: string; at: string; until: string; domain?: string; off?: { at: string; by: string } };
/** Someone asking to join from a link, their address confirmed, until a head approves (then invited) or refuses; the
 * language they asked in, which Sila writes to them in. */
export type JoinAsk = { id: string; link: string; post?: string; name: string; email: string; title?: string; lang?: "en" | "ru"; at: string;
  decided?: { ok: boolean; by: string; at: string; person?: string } };

/**
 * The most characters each field a sender states about a document takes, and each of its lines: the server refuses a
 * longer one (server/src/core/registry.ts), so the form says which field before it is signed.
 */
/** The further suppliers a file takes: a groupage truck from Turkey carries goods of dozens of senders (one limit for the server and the wizard). */
export const MAX_OTHER_SUPPLIERS = 50;
export const ENTERED_MAX = {
  number: 80, incoterm: 80, vessel: 120, voyage: 60, flight: 120, plate: 40, trailer: 40, attached: 300, container: 500, issuingBody: 200,
  producerName: 200, verifyRef: 80, body: 120, pol: 120, pod: 120, creditRef: 80, buyerName: 200, availableWith: 120,
  rules: 40, amendment: 40, marks: 500, payBank: 140, payAccount: 60, transitNo: 40, seal: 200, shipper: 200, notify: 200, against: 80, warehouse: 200, svhNo: 60, controlPost: 8, entryPost: 20, unk: 40, procedure: 40, applicant: 200, regs: 400, establishment: 60, establishments: 600, species: 300, transshipAt: 120, shutOutBill: 60,
  driver: 200, orderedBy: 200, carriedBy: 200, grantee: 200, itemCode: 10, decisionNo: 80, itemName: 300, holderInn: 12, declPost: 8,
} as const;
export const LINE_MAX = { desc: 500, unit: 30, batch: 60, model: 120, maker: 200, brand: 120, specs: 300 } as const;
/** How many of a document's lists Sila takes, and the ranges of its figures: the server holds them (core/registry.ts),
 *  and the form says each before signing, with its field. */
export const ENTERED_LIMITS = {
  lines: 500, batches: 500, models: 500, calls: 40, terNumber: 80,
  coverMin: 100, coverMax: 200, presentationMin: 1, presentationMax: 365, toleranceMax: 50,
} as const;

/** Every document type Sila carries (the library, research/08 §3). The checklist uses a subset. */
export const DOC_TYPES = [
  // transport and title
  "BL", "EBL", "HBL", "FBL", "BIMCO", "SWB", "TELEX", "AWB", "HAWB", "CMR", "CIM", "MANIFEST", "ARRIVAL", "DO", "WR",
  "BKRQ", "BKCF", "SI", "VGM", "DGD", "MATE", "LOI", "DN", "DMG", "SURVEY", "TEMP", "MASTER", "SHIPADV",
  // commercial
  "INV", "PROFORMA", "PL", "WEIGHT", "PO", "ORSP", "CONTRACT", "BOM", "FREIGHT", "BENCERT",
  // origin (the EAEU's preferential forms are forms of COO)
  "COO",
  // certificates, permits and approvals
  "HEALTH", "PHYTO", "VET", "HALAL", "IMPPERMIT", "SGR", "REGCERT", "COC", "TYPE", "DOCONF", "AGENCY", "SDS", "COA", "FUMIGATION", "INSPECTION", "DUALUSE", "FREESALE", "CITES",
  // finance and insurance
  "LC", "BOE", "PN", "GUARANTEE", "INSCERT", "INSPOL", "CLAIM", "PAYREQ", "REMIT", "SETTLE", "DCA", "BANKADV", "FINLETTER", "COLLINS",
  // company papers
  "CR", "SIG", "MANDATE", "CBL", "EXTRACT", "BANKREF", "UBO", "AUTH", "BANKLIC", "SHIPAGENT", "AGENTAPPT", "CARRIAGE",
  // customs and port
  "DECL", "CHECKREP", "PRE", "RELEASE", "DUTY", "EXPORTDECL", "ENTRYDECL", "TIR", "ATA", "GATE", "DO1", "VEHDOC", "VEHLEASE", "TIRAPPR",
  // the road carriage's contracts and handover (ГК РФ ст. 785, 801; КДПГ ст. 34), and goods in parts under one code
  // (ТК ЕАЭС ст. 117; 289-ФЗ ст. 16, 103)
  "CARRCONTRACT", "FWDCONTRACT", "POA", "CLASSDEC", "PLANNOTICE",
  // the tax authority's and customs', for goods of the Union from another member state: the заявление о ввозе, the statistical
  // form of mutual trade (ПП РФ № 891), and the declaration of the member state that released the goods (foreign goods)
  "TAXAPP", "STATFORM", "RELDECL",
  // the purpose the goods are imported for, where the law lifts the proof of conformity (Решение Совета ЕЭК № 130, п. 6, 7)
  "DECLNOTICE", "PURPBASIS",
  // general
  "COVER", "NOTE", "VCOPY", "WARRANTY", "CHARTER", "INTENT", "OTHER",
] as const;
export type DocType = (typeof DOC_TYPES)[number];

/**
 * What the goods are imported for where it lifts the proof of conformity (Решение Совета ЕЭК № 130, п. 6, subpoints а–л):
 * test samples, interlaboratory comparison, research samples, souvenirs and advertising, spare parts, components for the
 * declarant's own production, a diplomatic mission's goods, humanitarian aid, disaster relief, used goods, a single item
 * for the declarant's own needs. A file with none is an ordinary import.
 */
export const PURPOSES = ["tests", "calibration", "research", "promo", "spares", "components", "mission", "aid", "disaster", "used", "single"] as const;
export type Purpose = (typeof PURPOSES)[number];

/** Goods types that add documents to the checklist (the FCS configures restrictions per HS code, note 13 §6.2 [K45]). */
export const GOODS_KINDS = ["general", "food", "meat", "agri", "medical", "regulated", "radio", "chemicals"] as const;
export type Goods = (typeof GOODS_KINDS)[number];
export const LAYERS = ["baseline", "mode", "origin", "goods", "terms", "payment"] as const;
export type Layer = (typeof LAYERS)[number];
/** How the importer pays the supplier: decides where the original documents go. */
/** What a shipment may be exempt from duty on (exemptions.ts). */
export const DUTY_BASES = ["industry", "investment", "military", "diplomatic", "charity", "returned", "repaired"] as const;
export type DutyBasis = (typeof DUTY_BASES)[number];
/** (`ncv`: goods of no commercial value, samples or replacements sent free of charge: nothing is paid) */
export const PAYMENT_KINDS = ["advance", "open", "cad", "lc", "ncv"] as const;
export type Payment = (typeof PAYMENT_KINDS)[number];
/**
 * Paid through the banks: a letter of credit (UCP 600) or a documentary collection (URC 522), where the documents, and
 * with a bill to order the title to the goods, pass from the seller's bank to the buyer's. Advance payment, open account
 * and goods of no commercial value send them directly. The one test of it: every reader calls this.
 */
export const throughBanks = (s: { payment?: string }) => s.payment === "lc" || s.payment === "cad";
/** A file its bank may finance: paid through a credit, or a collection against payment (FINANCING below). */
export const financeable = (s: { payment?: string; collection?: string }) => s.payment === "lc" || (s.payment === "cad" && s.collection !== "da");
/**
 * How the importer's bank finances the goods, where it pays for them through a credit or a collection against payment:
 * an import loan against a trust receipt (the bank pays, and releases the documents against the importer's trust
 * receipt, repaid later).
 */
export const FINANCING = ["trust_receipt"] as const;
export type Financing = (typeof FINANCING)[number];
/** A documentary collection: documents against payment (D/P) or against acceptance of a draft (D/A), URC 522 Art. 7. */
export const COLLECTIONS = ["dp", "da"] as const;
export type Collection = (typeof COLLECTIONS)[number];
/** Who owes a rule's document: a party by its role; "freight" is the forwarder that bills the freight, else the importer;
 * "carriage" the forwarder, else whoever contracts the carriage (incoterms.ts carriageBooker). */
export const RULE_OWNERS = [...PROFILES, "broker", "agent", "freight", "carriage"] as const;
export type RuleOwner = (typeof RULE_OWNERS)[number];
/** A document of origin's form: a certificate on form A, the exporter's declaration of origin on the commercial documents
 * (both for the EAEU's tariff preference, Решение Совета ЕЭК № 60, пп. 24, 32), or a general certificate of origin. */
/** A document of origin's form: a certificate on form A (the system of preferences), a declaration of origin, a general
 * certificate, or the certificate on the form a free trade agreement sets (its name by the goods' country, catalog.ts
 * ftaCooName). */
export const COO_FORMS = ["a", "declaration", "general", "agreement"] as const;
export type CooForm = (typeof COO_FORMS)[number];
/** Which of the two documents a vehicle's type approval row takes is on the file: the type approval issued to the
 * manufacturer (ОТТС) or the safety certificate of one vehicle's design (СБКТС), under ТР ТС 018/2011. Each has its own
 * code in box 44 (Решение КТС № 378, прил. 8: 01405, 01407), so whoever sends it says which (the owner, 21 December 2026;
 * audit Obs-17i). */
export const TYPE_FORMS = ["otts", "sbkts"] as const;
export type TypeForm = (typeof TYPE_FORMS)[number];
/** Where the goods come from, as the EAEU's tariff preferences group origins (Договор о ЕАЭС ст. 36): a developing
 * country, a least developed one, both users of the Union's system of preferences, or any other. */
export const ORIGIN_GROUPS = ["developing", "least", "other"] as const;
export type OriginGroup = (typeof ORIGIN_GROUPS)[number];

export type Line = {
  desc: Bi;
  hs: string; // 10-digit ТН ВЭД code
  qty: number;
  unit: string;
  unitPrice: number;
  value: number;
  netKg: number;
  grossKg: number;
  packages: number;
  /** the kind of its packages, as a UN/ECE Recommendation 21 code (catalog: PACKAGE_KINDS) */
  kind?: string;
  origin: string;
  /** its invoice's currency, where the file's invoices are in more than one (docOf joining them): each line is converted
   *  at its own currency's rate, never added to another currency's */
  currency?: string;
  /** food, as the packing list gives each item (ТР ТС 022/2011): its batch, production and expiry dates */
  batch?: string;
  produced?: string;
  expires?: string;
  /** a regulated product's model or size, as the inspection report names it; on the invoice, the goods' model or article */
  model?: string;
  /** what the invoice line states of the goods beside their description, for box 31 of the declaration (Решение КТС № 257,
   * графа 31): their maker, trademark and characteristics */
  maker?: string;
  brand?: string;
  specs?: string;
  /** a vehicle's year of manufacture, as the invoice gives it: its tariff line and whether it may be imported turn on it
   * (the vehicle rules, Art. 2) */
  year?: number;
  /** excisable goods, as the invoice gives them (НК РФ ст. 193; payments.ts exciseLine): a drink's strength (% vol.), an
   * engine's power (hp), and which of the kinds its code covers the goods are (regulation/excise.ts EXCISE_CHOICES) */
  abv?: number;
  hp?: number;
  excise?: ExciseChoice;
  /** a stand-in from the codes the importer gave when opening the file: only its code and origin are firm */
  estimate?: true;
  /** a stand-in for a further supplier's goods: the number of that supplier's invoice on the file (its first is 1) */
  part?: number;
};

/** The file a document came in as: its name and size, and on the server the SHA-256 of its bytes. */
export type DocFile = { name: string; size: number; sha256?: string; mime?: string };

export type Doc = {
  id: string;
  type: DocType;
  number: string;
  shipment?: string;
  issuer: string; // org that issued it (for papers: the issuing authority's holder org)
  submittedBy: string; // org that submitted it into Sila
  /** the party it is from, when another party on the file added it for that party: received outside Sila, unsigned by it */
  addedFor?: string;
  /** the arrival the document states that the file didn't take: a day that had come, given by a party that doesn't record the
   * arrival (actions.ts mayMoveArrival). Kept so the declaration says what the document gives and who sets it. */
  arrivalStated?: string;
  person: string; // person id who signed and sent
  at: string;
  version: number;
  supersedes?: string;
  /** a new version of a letter of credit its bank sent as an amendment: it binds the beneficiary once it accepts it
   * (UCP 600, Art. 10); until then the credit stands as before */
  /** `presented`: accepted by presenting documents that comply with it (UCP 600 Art. 10(c)) */
  /** an amendment to a credit: its number, the beneficiary's answer, and the credit's terms it changes (CREDIT_TERMS, from
   * the version the bank issued it over), which alone it changes once accepted (UCP 600, Art. 10; QA CF-04) */
  amendment?: { no: string; state: "pending" | "accepted" | "rejected"; at?: string; by?: string; presented?: true; changed?: string[] };
  fingerprint: string;
  source: "member" | "link" | "papers";
  /** the uploaded file (live mode: the fingerprint is its SHA-256) */
  file?: DocFile;
  // what Sila read from the document
  date: string;
  /** a bill of lading's on-board notation: the day the goods were shipped on board, which is the date of shipment where
   * the bill states it (UCP 600 Art. 20(a)(ii)); else the bill's date is */
  onBoard?: string;
  currency?: string;
  incoterm?: string;
  lines?: Line[];
  total?: number;
  packages?: number;
  /** the pallets its packages are on, where a packing list states them (Решение КТС № 257, гр. 31): an air waybill counts
   *  these as its pieces */
  pallets?: number;
  grossKg?: number;
  netKg?: number;
  /** the shipping marks printed on the packages, as a packing list gives them */
  marks?: string;
  /** a document read as several together (each supplier's invoice or packing list, engine.ts together): how many, never stored */
  parts?: number;
  consignee?: string; // org id named as consignee on the transport document
  holder?: string; // licence holder org id (IL)
  validUntil?: string; // a letter of credit: its expiry
  /** a letter of credit: the latest date the goods may ship, and the documents it calls for */
  latestShipment?: string;
  creditBy?: string; // a proforma under a credit: the day the buyer is to open the credit by, if it says
  calls?: DocType[];
  /** an invoice under a letter of credit: the credit's number, as the invoice states it */
  creditRef?: string;
  /** a commercial invoice whose goods ship in parts, each part on a file of its own (partial shipments): the part a file
   * carries is what its own packing list lists, at the invoice's prices (engine: lotOf) */
  partial?: boolean;
  /** an invoice whose price carries the goods past their arrival in the Union (DAP, DPU, DDP, CPT, CIP): what it includes
   * after it and shows apart (the carriage within the Union, Russia's duty and taxes); a freight invoice for the whole
   * route: the carriage on from the place of arrival it shows apart. In its currency; customs values the goods without
   * it (ТК ЕАЭС ст. 40 п. 2 пп. 2, 3) */
  afterImport?: number;
  /** a freight invoice for a whole truck with other buyers' goods: the gross weight of the truck, in kg; the file's share of
   * the invoice is its goods' gross weight over it (value.ts, В-17); none where the invoice is the buyer's own */
  truckKg?: number;
  /** a commercial invoice: the buyer it is made out to, as it prints it (under a credit, the applicant: UCP 600 Art. 18(a)(ii)) */
  buyerName?: string;
  /** a pro-forma or an invoice: the seller's bank as it states it (the bank, its BIC, the account): where a credit is
   * advised to the seller, and where it is paid */
  payBank?: string;
  payBic?: string;
  payAccount?: string;
  /** (a transfer confirmation names the account it paid in `payAccount`) */
  /** an insurance certificate or policy: the premium paid for the cover (in `currency`), which customs adds to the value */
  premium?: number;
  /** an insurance certificate or policy: the day its cover takes effect, where it states one apart from its own date
   * (dated after shipment, it must show cover effective by the shipment: UCP 600 Art. 28(e)) */
  effective?: string;
  /** a letter of credit: the insurance cover it calls for, in % of the CIF or CIP value (110 where it doesn't say, UCP 600 art. 28 (f)) */
  cover?: number;
  /** a letter of credit: the bank it is available with, as it names it ("Any bank" when any bank may take the documents) */
  availableWith?: string;
  /** a letter of credit: how it is honoured, as field 41a of the MT700 says it (UCP 600 Art. 6 b): at sight by payment, by
   * deferred payment, by acceptance of a draft, by negotiation, or mixed; and, for a term one (fields 42C, 42P), the days
   * it runs and the day they run from (decision В-26) */
  availableBy?: "payment" | "deferred" | "acceptance" | "negotiation" | "mixed";
  tenorDays?: number;
  tenorFrom?: "sight" | "bl" | "invoice" | "presentation";
  /** a letter of credit: a transferable one (field 40A names it so, UCP 600 Art. 38) */
  transferable?: boolean;
  /** a letter of credit: the rules it is subject to, as field 40E of the MT700 states them ("UCP LATEST VERSION"; "EUCP
   * LATEST VERSION" where documents may be presented electronically, the eBL among them: eUCP 2.1) */
  rules?: string;
  /** a letter of credit: the days after shipment the documents are presented within, where it sets its own (UCP 600 Art. 14 c) */
  presentationDays?: number;
  /** a letter of credit: the tolerance on its amount, in % either way ("about" a sum: 10, UCP 600 Art. 30 a) */
  tolerance?: number;
  /** a letter of credit: whether it allows partial shipments, as field 43P of the MT700 states it; where it doesn't say,
   * they are allowed (UCP 600 Art. 31 a) */
  partials?: "allowed" | "not allowed";
  /** a letter of credit: whether it allows transshipment, as field 43T of the MT700 states it; where it doesn't say, it
   * does (QA CF-08) */
  transship?: "allowed" | "not allowed";
  /** a letter of credit: who its documents-required clause (field 46A of the MT700) asks the transport document to be
   * made out to: to the order of the issuing bank, the issuing bank, or the applicant (ISBP 821 E5, E6) */
  consigneeAsked?: "order_issuing_bank" | "issuing_bank" | "applicant" | "order_shipper";
  vessel?: string;
  voyage?: string;
  /** a bill by sea: the port it states the goods are transshipped at onto another vessel (QA CF-08) */
  transshipAt?: string;
  /** a bill by sea: the packages of the goods it was booked for that were not loaded on the vessel, shut out (QA CF-08) */
  shutOut?: number;
  /** a bill by sea with cargo shut out: the number of the bill the rest goes on (QA CF-08) */
  shutOutBill?: string;
  /** a bill of lading subject to a charter party: the charter party's date, as the bill states it ("freight payable as
   * per charter party dated ...", UCP 600 Art. 22 a) */
  charterParty?: string;
  flight?: string;
  plate?: string;
  /** a road consignment note's trailer or semi-trailer, by its plate, apart from the tractor's (QA DCT-05) */
  trailer?: string;
  /** the road vehicle's papers: the driver as they name him or her (name and identity document), and on what right the
   * carrier holds the vehicle: its own, leased, or on a power of attorney, the lease or the power then in the upload */
  driver?: string;
  held?: "own" | "lease" | "poa";
  /** a contract of carriage: who orders the carriage and who carries it, as the contract names them (the chain of carriers,
   * engine.ts carrierChain) */
  orderedBy?: string;
  carriedBy?: string;
  /** a power of attorney: the person it is given to */
  grantee?: string;
  /** a classification decision for goods in disassembled form: the complete item's code; a components specification or a
   * notification of planned supplies: the decision's number they go under */
  itemCode?: string;
  decisionNo?: string;
  /** a classification decision for goods in disassembled form, as its form states them (Приказ ФТС № 194, графы 2, 3
   * and the item's name): the item's name as the decision gives it (the declaration's box 31, item 1), the ИНН of the
   * person it is given to, and the customs office the components are to be declared at (ТК ЕАЭС ст. 117 п. 3; RL-01, RL-02) */
  itemName?: string;
  holderInn?: string;
  declPost?: string;
  /** a road consignment note's box 5: the documents attached to it, as it lists them (QA DCT-05) */
  attached?: string;
  container?: string;
  /** the seal numbers a sea bill states for its containers, as printed (LB-05) */
  seal?: string;
  /** a sea bill: the shipper and the notify party as it names them, and whether the freight is prepaid or collect (DCT-10) */
  shipper?: string;
  notify?: string;
  /** a delivery order: the bill it is issued against, as its number reads (LB-12) */
  against?: string;
  /** a temporary-storage warehouse's acceptance report (DO-1): the day the goods were placed in storage, which the four
   * months of ТК ЕАЭС ст. 101 run from, and the warehouse (DCT-07) */
  storedOn?: string;
  warehouse?: string;
  /** and the number of the document that includes it in the register of temporary storage warehouse owners, and the
   * customs post of actual control (its КТО code) the warehouse is in the region of: the declaration's box 30 (В-20) */
  svhNo?: string;
  controlPost?: string;
  /** a transit declaration the goods came on from where they entered the Union: the code of the customs office they
   * entered by (the declaration's box 29, В-23), in its state's classifier of customs bodies */
  entryPost?: string;
  /** (a bill under a charter party: "freight payable as per charter party", CONGENBILL 2016; audit Obs-9b) */
  freight?: "prepaid" | "collect" | "charter";
  /** what Sila's reader read sure off the document's file that its sender stated otherwise, of the fields the checks
   * compare (form-reading.ts readOtherwise): the checks stay on what was stated; customs sees this as a signal */
  fileReads?: { field: import("./doc-fields").HeldField | `lines.${number}.${import("./doc-fields").HeldLineField}`; read: string }[];
  /** a consignment note that stands as the transit declaration to a station inland (ТК ЕАЭС ст. 105): the registration
   * number customs gave it, never the note's own number (DT-12) */
  transitNo?: string;
  /** the declaration of the country that released the goods: its customs procedure, as the ДТ states it (the code, «40» for release for domestic consumption) */
  procedure?: string;
  /** a contract's unique number, the one its authorised bank gave it on registering it (Инструкция Банка России № 181-И):
   * box 44 carries it with the contract (QA WL-11) */
  unk?: string;
  /** a certificate of conformity's applicant, as it names it (a declaration names its own as its issuer): the importer, or
   * the goods' maker or its authorised representative (Решение Совета ЕЭК № 130, п. 10; QA DOP-02) */
  applicant?: string;
  /** a certificate of conformity's technical regulations, as its box naming what the goods meet names them («ТР ТС
   * 004/2011, ТР ЕАЭС 037/2016»): it stands for the declaration of a regulation it names (regulation/rows.ts regsAsking) */
  regs?: string;
  /** a veterinary certificate's exporting establishment, by its number on the Union's register as the certificate gives
   * it; an import permit's, those it names (QA RG-09) */
  establishment?: string;
  establishments?: string;
  /** a CITES permit's species, by the Latin name it gives, and the appendix of the Convention it stands in */
  species?: string;
  appendix?: "I" | "II" | "III";
  pol?: Bi;
  pod?: Bi;
  /** the ports or places of loading and discharge as UN/LOCODE codes, when the sender picked them from its list (an
   * insurance document's `pol` and `pod`: the voyage it covers, from and to, UCP 600 Art. 28(f)(iii)) */
  polCode?: string;
  podCode?: string;
  legalised?: boolean;
  /** a certificate of origin: whether it carries the mark «ВЫДАН ВПОСЛЕДСТВИИ» (issued after the goods were shipped); not stated, none said */
  retro?: "yes" | "no";
  /**
   * What an invoice's sender ticked, from 30 October to 1 November 2026, about its exporter certifying the origin. No
   * longer asked or read: an invoice states the origin when each line gives one, and its sender's signature certifies
   * it (engine.ts statesOrigin).
   */
  originCertified?: boolean;
  /** sent for a party's ask (Request a document): the company that asked, which alone sees it with its sender */
  asker?: string;
  issuingBody?: Bi; // chamber, ministry, carrier, agent, the bank that issued a letter of credit
  note?: Bi;
  lowConfidence?: { field: string; read: string; confidence: number }; // sent to the review queue
  ebl?: Ebl; // electronic bill of lading: title and its history
  charges?: number; // arrival notice: the agent's charges, in roubles
  freeUntil?: string; // the delivery order (or the carrier's arrival notice): the last day of the carrier's free time, if it says
  returnBy?: string; // arrival notice: return the empty container by
  /** a health certificate: the latest production date it covers, and the reference to verify it with the issuing authority */
  produced?: string;
  verifyRef?: string;
  /** what a certificate or inspection report covers: packages, net weight, batches; models and quantity for goods under a technical regulation */
  covers?: { packages?: number; netKg?: number; batches?: string[]; models?: string[]; qty?: number };
  /** a the technical regulations technical inspection report: the approved body that inspected, when, and the technical evaluation behind it */
  body?: string;
  inspectedAt?: string;
  ter?: { number: string; tested: string; cb?: boolean };
  /**
   * a manufacturer's declaration of conformity for radio and telecom equipment: what Roskomnadzor takes as the proof behind it
   * (Decision 153/2021): the CE marking with the EU declaration (Art. 6), test reports from an ISO/IEC 17025 laboratory
   * that is an ILAC member (Art. 7.2 (b)), or a certificate from an ISO/IEC 17065 body under a mutual recognition
   * agreement (Art. 7.3). The test report or certificate is `ter` (its number and date), the laboratory or body `body`,
   * the models `covers.models`.
   */
  basis?: "lab" | "own";
  /**
   * a document of origin: its form (a certificate on form A or the exporter's declaration of origin, for the EAEU's tariff
   * preference, or a general certificate), the country whose body issued it, and the company it names as the producer: a
   * party on Sila (`producer`), or its name as the certificate prints it when it isn't one (`producerName`); a vehicle's
   * type approval: which of its two documents it is (TYPE_FORMS)
   */
  form?: CooForm | TypeForm;
  issuedIn?: string;
  producer?: string;
  producerName?: string;
};

/** An electronic bill of lading: who holds title now, and every step that got it there (01 §7; research/08 §2.2). */
export type EblStep = {
  at: string; kind: "issued" | "endorsed" | "returned" | "surrendered" | "paper" | "amended" | "received" | "transferred"; by: string; to: string; note?: string;
  /** a bank's own reference for passing title on or returning it: its decision, in its own system */
  ref?: string;
  /** the person who took the step in Sila (none when another system did, over DCSA's standards) */
  person?: string;
  /** between platforms: the other platform, the party there, the other platform's answer (DCSA's code), and what
   * happened to the eBL on other platforms before it came to Sila. On a surrender or paper asked of the line or its
   * agent, DCSA's codes too: asked (SREQ, AREQ), accepted (SURR), refused (SREJ) */
  platform?: string; party?: string; code?: string; history?: EblElsewhere[];
};
/** One transaction on another platform's transfer chain (DCSA's action code, the parties by name, the platform). */
export type EblElsewhere = { action: string; by: string; to?: string; on: string; at: string };
/** A party on another eBL platform, by a DCSA identifying code: the platform's own, or an LEI or D-U-N-S number. */
export type OtherPlatformParty = { name: string; platform: string; code: string; codeList: string; codeListName?: string };
export type Ebl = {
  carrier: string; // org id of the issuing carrier
  form: "to_order" | "straight";
  /** on Sila (active), surrender or paper asked of its carrier or its agent and not yet answered (surrendering), handed in (surrendered),
   * switched to paper, on its way to another platform (transferring), or held there (elsewhere) */
  state: "active" | "surrendering" | "surrendered" | "paper" | "transferring" | "elsewhere";
  holder: string; // org id holding title now (the last on Sila, while it is elsewhere)
  platform: Bi; // where it was issued: Sila, or another platform it came from over the DCSA standard
  steps: EblStep[];
  /** with other systems over DCSA's standards: the transport document's checksum; the party it is going to on another
   * platform and why (a transfer, or a surrender to its carrier there); the shipper as the document names it; the
   * carrier as its own platform names it (an eBL that came from another platform); whether its carrier issued it into
   * Sila over DCSA's issuance API (and so answers surrenders over DCSA's surrender API); and what was asked of it */
  dcsa?: { td: string; to?: OtherPlatformParty; purpose?: "transfer" | "surrender"; shipper?: string; carrier?: OtherPlatformParty; api?: boolean; asked?: "delivery" | "paper";
    /** the day the document has the goods shipped on board, and their planned arrival, where it states them */
    onBoard?: string; eta?: string };
  /** an eBL issued in Sila, surrendering: what its holder asked (surrender for delivery, or paper originals instead), of
   * whom (the line's agent on Sila, or the line; paper only of the line), by whom and when. It is answered in Sila */
  ask?: { why: "delivery" | "paper"; to: string; by: string; at: string };
};

/** How a bill of lading prepared in Sila is issued: an eBL to order (title), a sea waybill (no title) or paper. */
export type BlKind = "ebl" | "swb" | "paper";

/**
 * A bill of lading the carrier side prepares and issues in Sila (research/13): the forwarder for a house bill, or the
 * shipping line. Pre-filled from the file; the shipper checks the draft; the issuer signs it as an eBL, a sea waybill
 * or paper. After issue, the holder can ask for an amendment, which the issuer makes as a new version.
 */
export type BlForm = {
  issuer: string;
  house: boolean;
  source: "form" | "pdf";
  state: "draft" | "checking" | "changes" | "approved" | "issued";
  number: string;
  shipper: string;
  consignee: string;
  toOrder: boolean;
  notify: string;
  vessel: string;
  voyage: string;
  pol: string;
  /** the port of loading's UN/LOCODE, picked from its list */
  polCode?: string;
  pod: string;
  onBoard: string;
  /** when the goods are expected at the port of discharge, from the carrier's schedule */
  eta?: string;
  containers: { no: string; seal: string }[];
  /** the issuer says the goods are part of a shared container (none of their own); unset until it says either way */
  shared?: boolean;
  /** each line of goods, and (with more than one container) the container it is in */
  goods: { desc: string; packages: number; kind: string; grossKg: number; cbm: number; hs: string; container?: string }[];
  marks: string;
  freight: "prepaid" | "collect";
  /** on paper, the number of originals issued: the full set */
  originals?: number;
  /** the carrier's booking reference, and its terms and conditions as printed on the bill */
  booking?: string;
  terms?: string;
  /** where the carrier takes and hands over the cargo: container yard, store door, or freight station */
  receipt?: "CY" | "SD" | "CFS";
  delivery?: "CY" | "SD" | "CFS";
  kind?: BlKind;
  notes: { at: string; by: string; text: string }[]; // the shipper's change requests, the holder's amendment requests
  /** sent back to its issuer because the goods on the file changed, not by the shipper (actions.ts correctDetails) */
  revise?: "goods";
  version: number;
  doc?: string;
  /** an amendment its holder asked: the bill as it stood when issued (`was`), restored if the issuer declines it or
   * the holder withdraws it before the issuer reissues */
  amend?: { at: string; by: string; text: string; was?: Omit<BlForm, "amend" | "notes"> };
};

export type ItemState = "to_submit" | "in_review" | "checked" | "needs_correction";

export type ChecklistItem = {
  key: string;
  type: DocType;
  label: Bi;
  owner: string; // org id responsible
  due: Milestone;
  /** unset until the dates it counts from are known */
  dueAt?: string;
  state: ItemState;
  doc?: string;
  rule?: string; // rule id it came from
  layer?: Layer; // which layer of the rules added it
  /** where it came from: the rules, the broker, a customs or agency question, the letter of credit (it calls for it),
   * the importer's bank, which asked the importer for it through its link, or the sale's terms (between the importer and
   * the seller: never what the declaration is made from) */
  addedBy: "rules" | "broker" | "customs" | "credit" | "bank" | "terms" | "asked";
  /** a document beyond the law's, asked for by a company on the file (addedBy "asked"): who asked */
  asker?: string;
  /** and the other companies on the file its asker or its sender shared it with (shareAsk), who see it too */
  sharedWith?: string[];
  /** its asker opened what was sent for it (openAsked): until then, the asker's step leads with it (the owner, 1 November) */
  opened?: { by: string; at: string };
  /** the bank that asked for it (addedBy "bank"), and when (for any document asked by a company on the file, addedBy
   * "bank" or "asked"): it goes to that bank once uploaded */
  askedBy?: string;
  askedAt?: string;
  /** when its sender was first asked for it, where that came once the file was under way (another supplier's invoice
   * and what its goods call for, a certificate moved to another supplier): nothing of it is due before that day
   * (engine.ts owedFrom) */
  owedSince?: string;
  reason?: Bi; // why it needs correction, or the customs question
  question?: string; // customs question id that created it
  /** asked for by customs or an agency, with the importer to decide: who issues it (the supplier abroad), until the
   * importer's side asks them for it, or answers the request another way */
  from?: string;
  returnedBy?: string; // person who sent it back for correction by hand
  /** when it was sent back for correction, by hand or by a bank: the asker's step shows it waiting since then */
  returnedAt?: string;
  /** the bank that refused it in a presented set: the refusal is between the sale's parties and their banks */
  bankReturn?: string;
  /** a credit its bank issued: the amendment its applicant asked the bank for, until the bank sends one */
  amendAsked?: { reason: Bi; at: string; by: string };
  /** the credit's bank declined the last amendment asked of it, under its reference and with its reason: the credit
   * stands as issued (UCP 600 Art. 10(a)), and its row says so until another is asked or sent */
  amendDeclined?: { asked: Bi; at: string; by: string; ref?: string; reason: string };
  /** under a credit, a document presented to the bank: what the broker asked the importer to have corrected (the bank
   * examines the documents, and what the sale's parties do about them is the importer's to decide), and the importer's
   * answer: asked of the seller, or in its own words. Between the importer and its broker. */
  brokerAsk?: { reason: Bi; at: string; by: string; answer?: { at: string; by: string; seller?: true; text?: string } };
  /** a point the importer added to the seller's correction of a document the bank refused, until the corrected one is in.
   * Between the importer and the seller. */
  alsoAsked?: { reason: Bi; at: string; by: string };
  /** in a party's view only: the document is in, with the importer, and not released to them (docs/adr/0014) */
  held?: true;
  fromPapers?: boolean;
  agencies?: number[]; // the agencies the ТН ВЭД names for the goods, by the FCS's numbers, when they decided the item
  /** a transport document covering several invoices: the second invoice and on (2, 3, …), each with its packing list of
   * the same part; the first is the file's own (no part) */
  part?: number;
  /** when Sila last reminded its owner of it (the daily round) */
  remindedAt?: string;
};

export type CheckState = "pass" | "warn" | "fail" | "pending";
/** `why`: a failed check's reason for each document it sends back, where each has its own (document id → reason). */
/** `reused`: of its documents, the ones already on another file (the duplicate check), to be replaced by the one issued
 * for this shipment rather than corrected. */
export type Check = { key: string; label: Bi; state: CheckState; detail: Bi; docs: string[]; why?: Record<string, Bi>; reused?: string[];
  /** The law or a body bars the goods as they stand (a barred origin, a body's ban, the vehicle age limit): what lifts it,
   * said where the check is made. Every reader takes the bar from here, never from a list of check names: the importer's
   * next step flags it, customs' signals weigh it (the owner, 9 November: a new bar reaches every reader by itself). */
  bars?: Bi;
  /** Told to customs from the file's opening, before the goods ship (a duty-free claim, an export declaration, a document
   * on another file). */
  early?: true;
  /** The sale's parties' and their banks' own check, on documents customs doesn't see (the credit): never customs'
   * signal, nor kept as caught before the declaration. */
  parties?: true;
  /** Told to customs apart, by its own signal (a body's ban, measure by measure). */
  apart?: true;
  /** What customs' signal weighs when it fails, and why, where the check's own words say more than a failure. */
  weighs?: { level: "high" | "medium"; why: Bi };
  /** Its warning is a signal to customs too (an origin no certificate covers). */
  warnSignals?: true;
  /** What it found, as the facts a decision on it binds to (the price differences the importer agrees to). */
  about?: string[] };

/** How a filing came to nothing (Declaration.undone). */
export type FilingUndone = "refused" | "withdrawn" | "releaseRefused";
/** Why goods may be released before their declaration is filed (ТК ЕАЭС ст. 120 п. 1, ст. 441 п. 1): the declarant is an
 * authorised economic operator; goods whose customs operations go first (ст. 81 п. 1: disaster relief, perishables, live
 * animals and the like); goods imported under an investment project; goods of the Commission's list imported by a company
 * meeting its criteria. Customs decides on the application; Sila records what it was filed on. */
export type EarlyReleaseBasis = "aeo" | "priority" | "investment" | "listed";
export type DeclState = "not_ready" | "draft" | "approved" | "filed" | "audited" | "released";
export type Declaration = {
  state: DeclState;
  /** the broker whose draft was dropped when its appointment ended or the file went to another: nobody has prepared this one (actions.ts dropBrokersDraft) */
  droppedFrom?: string;
  preparedBy?: string;
  preparedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  tempNo?: string;
  filedAt?: string;
  finalNo?: string;
  outcome?: Bi;
  auditedAt?: string;
  releasedAt?: string;
  duty?: { amount: number; paidAt?: string }; // the customs payments the declaration assessed, in roubles; drawn from the importer's single personal account at the FCS
  inspection?: string; // when customs inspects the goods, if the declaration was referred for inspection
  /** the method of customs valuation the broker chose (графа 43, classifiers.ts VALUATION_METHODS): a file with no sale has none until then (WL-10) */
  method?: 1 | 2 | 3 | 4 | 5 | 6;
  /** what the broker preparing the declaration states itself where no document on the file gives it (the owner, 21 December
   * 2026: whoever prepares the declaration fills them, and signing waits for them): the customs office the goods entered the
   * Union at (графа 29, at a post inland) and the preliminary information's number by road (графа 44) */
  entryPost?: string;
  preNo?: string;
  /** by rail across a break of gauge, the wagons the goods arrive in after the transfer, as the corrected СМГС note names
   * them (графа 18): the broker states them (audit 3 TF-04) */
  wagons?: string;
  /** the quantity in litres of a goods line excise is due on by the litre, where no confirmed line gives it (the
   * declaration's additional unit «л», box 41; НК РФ ст. 193), by the line's number: the broker states it (the owner, 21
   * December 2026; audit Obs-18j) */
  litres?: Record<string, number>;
  /** an item's description in Russian for box 31, where its documents give none, by the item's number: the broker writes
   * it (Решение КТС № 257, раздел I п. 7; the owner c56) */
  desc31?: Record<string, string>;
  /** After the filing, what customs decided as the customs system shows it, recorded on Sila by choice (by an officer or the
   * file's broker): the goods' physical examination and its result, and their release with the customs system's reference. The
   * decision stays customs', in the customs system (docs/adr/0028). */
  examination?: { on: string; by: string; org: string; at: string };
  /** amendments to its particulars the broker recorded, by the number the customs system gave each (КДТ, ТК ЕАЭС ст. 112) */
  amendments?: { ref: string; note?: string; on: string; by: string; org: string; at: string }[];
  /**
   * Customs released the goods, as the customs system shows it: marked on Sila by the importer or its broker (or an officer),
   * with the day and the customs system's reference where the one marking it has it — the broker reads it in the customs system, the
   * importer may only have its broker's word (the owner, 1 November). The release is customs' decision; the file's story
   * ends on it.
   */
  release?: { ref?: string; on: string; by: string; org: string; at: string;
    /** released before the declaration was filed, on the declarant's application (ТК ЕАЭС ст. 120), `ref` its number: the
     * declaration is then owed by the 10th of the next month (п. 16; QA WL-05) */
    early?: { basis: EarlyReleaseBasis } };
  /** goods an agency refused: their re-export declared, or their destruction under customs' supervision, as the customs system shows it */
  disposal?: { how: "reexport" | "destroy"; ref: string; on: string; by: string; org: string; at: string };
  /** Filings that came to nothing, as the customs system shows them, each with the number it was filed under and customs'
   * decision: registration refused (it counts as never filed, ТК ЕАЭС ст. 111 п. 5–7), withdrawn with customs' permission
   * (ст. 113 п. 1, 2, 7) or release refused (ст. 125 п. 1). A new declaration is filed after it (QA WL-03). */
  undone?: { how: FilingUndone; no?: string; ref: string; on: string; by: string; org: string; at: string }[];
};

/**
 * Where the original bills of lading are: sent by courier, through the banks (cash against documents, letter of
 * credit), or not needed at all (telex release). One original goes to the shipping agent for the delivery order.
 */
/** A paper bill's originals: how they travel, how many the carrier issued (the full set), the courier's reference */
/** What a collecting bank does with documents that went unpaid: keep holding them, return them, or have the draft
 * protested and return it. */
export type CollectionInstruction = "hold" | "return" | "protest";
/** What the seller may instruct once its collection went unpaid (URC 522 Art. 26(c)(iii)), as its bank would on its
 * behalf: besides holding or returning the documents (protesting the draft), present them again on new terms (a reduced
 * amount, the charges waived), or release them, and goods consigned to the bank, to another party it names. */
export type UnpaidInstruction = CollectionInstruction | "amend" | "deliver";

/** What one sending of the originals carried: the bills' set, and the original certificates, as they were when sent (a
 * certificate signed later didn't go with it; manual run 7, M109). */
export type OriginalsSet = { bills: boolean; certs: DocType[] };
export type Originals = { how: "courier" | "bank" | "telex"; issued?: number; ref?: string; receivedAt?: string };

export type Question = {
  id: string;
  by: string; // person id (officer)
  org?: string; // the agency that asked; customs when absent
  at: string;
  text: Bi;
  type?: DocType; // the document it is about
  answerBy?: string; // the day the officer gave for the answer, if it gave one (no rule sets one: the asker does)
  state: "open" | "answered";
  answer?: { text: Bi; by: string; at: string; doc?: string };
  /** the conversation after the question: the importer's side answering, the officer replying, in order */
  /** `doc`: a document on the file the importer's side sent with its reply (the owner, 1 November: an answer carries one) */
  thread?: { by: string; org: string; at: string; text: Bi; doc?: string }[];
};

export type CustomsSide = {
  /** The importer's consent to customs and the agencies seeing the file before arrival (given at opening, or later). */
  shared: boolean;
  sharedAt?: string;
  sharedBy?: string;
  /**
   * When the file reached the post: the first time customs was sent documents it uses (the supplier's invoice among
   * them). Consent alone sends nothing; until then the post neither lists the file nor hears of it.
   */
  reachedAt?: string;
  /** The agencies the file reached: each was sent documents it uses, once the invoice confirmed the goods are its own. */
  agencies?: string[];
  /** The importer consented when it opened the file, before its broker accepted: shared once the broker does. */
  shareOnAccept?: boolean;
  /** The importer said no: as it opened the file with its broker named, or since. An appointment it signs for the file
   * asks again, unticked. */
  declined?: boolean;
  /** customs' review, a mark for its own officers (the importer and the others never read it), as a record (filing.ts
   * reviewRecord): its number, the documents and checks it covered, customs' questions open at the time (its remarks); a
   * mark recorded before PP-01 has who and when only. `late`: made after the goods arrived, before their release; `as`: the
   * particulars it covered (declared.ts reviewedAs); `changed`: which of them changed since, when they first did */
  reviewed?: { by: string; at: string; no?: string; docs?: string[]; checks?: number; remarks?: number; late?: true; as?: Record<string, string>; changed?: { at: string; keys: string[] } };
  questions: Question[];
  notes: { by: string; at: string; text: Bi }[];
  views: { by: string; at: string }[];
};

/**
 * An agency's side of a file it approves (Rospotrebnadzor for food, Minpromtorg for goods under a technical regulation): who opened it, the certificates checked
 * before arrival, and the sampling or inspection it plans. Its decisions (the warehouse release, the release itself) are
 * made in its own system; Sila carries the request and records the decision with the agency's reference.
 */
export type AgencySide = {
  views: { by: string; at: string }[];
  checked?: { by: string; at: string };
  /** what the agency plans for the goods on arrival: a document check, an inspection, or samples held for the lab */
  plan?: { path: AgencyPath; by: string; at: string };
  /** the day and place the agency expects to sample or inspect: a heads-up; the appointment is made in its own system */
  booked?: { on: string; kind: "sample" | "inspection"; place: Bi; by: string; at: string };
  /** the outcome on the goods, as decided in the agency's own system */
  outcome?: { kind: Outcome; ref: string; by: string; at: string; note?: string };
};
export const AGENCY_PATHS = ["documents", "inspection", "sample", "quarantine"] as const;
export type AgencyPath = (typeof AGENCY_PATHS)[number];

/**
 * `audience`: a step between the parties to the sale and their banks ("banks"; "release" also the agent that delivers
 * on it; "applicant" only the importer and the bank it applies to for its credit), which nobody else sees; "gov": a step on
 * customs' or an agency's side (and the declaration), seen by the importer, its broker, customs and the agencies only; "customs": a step for customs' own officers alone (its review mark); `docType`: the kind of document the step was on (whoever doesn't see that kind
 * doesn't see the step); `prev`: in a reader's view, the fingerprint of the step before when that step isn't shown to
 * it, so the history still checks; `withheld`: a step shown without its words (views made before steps were left out).
 */
/** `by`: the company that took the step (`actor` is how it reads: the person, or the company) */
export type LedgerEvent = { seq: number; at: string; action: Bi; actor: Bi; by?: string; hash: string; anchored: boolean; audience?: "banks" | "release" | "applicant" | "gov" | "customs"; withheld?: true; docType?: DocType; prev?: string };

export type Request = {
  id: string;
  shipment: string;
  from: string; // org
  to: string; // org
  keys: string[];
  at: string;
  token: string;
  via: "sila" | "link";
  state: "open" | "done";
  /** Sila e-mailed the link; the link was first opened. */
  sent?: string;
  /** the last e-mail with its link didn't go (the hour's limit, too late, refused): its sender sees it and sends a reminder */
  undelivered?: "held" | "expired" | "failed";
  opened?: string;
  /** The last time a document was added to it (another asked on the same link): an e-mail or an opening from before
   * that wasn't of this ask (manual runs M5, M8: "it has been opened" seconds after customs' ask was passed on). */
  lastAsked?: string;
  /** The last reminder, which adds to this open request rather than starting another. */
  reminded?: string;
  /** A bank's exchange space: open until this moment, or until the importer closes it. */
  until?: string;
  /** Withdrawn by whoever asked it (the importer asking another bank for the credit): its link says so (D244). */
  withdrawn?: string;
  /** Declined by the party asked, from its link or account: its link, opened again, says so and opens nothing (D247). */
  declined?: string;
  /** Closed because the party whose documents it sent for took them back (actions.ts takeBack): its link says so. */
  takenBack?: string;
};

/**
 * An e-mail Sila sent to a party who works from a request link (a supplier, forwarder or shipping agent has no inbox in
 * Sila): what it was about, and the link it carried. Only Sila's own e-mails are here; what people send from their own
 * mailbox, Sila can't see.
 */
/** An e-mail Sila sent: `token` for a request link, `href` for another link in it (a client's invitation to register). */
export type Mail = { id: string; at: string; to: string; email: string; shipment?: string; subject: Bi; token?: string; href?: string;
  /** the notice in Sila it repeats: once that is read, the e-mail waiting to go with others is left out */
  notice?: string;
  /** what the e-mail lists (the day's e-mail to someone working in Sila); a link's e-mail says what the link is for */
  lines?: Bi[];
  /** which e-mail it is (mail.ts): what the reader is asked to do and the button; the event's own line under the subject */
  kind?: MailKind; body?: Bi;
  /** the person it was sent to, when Sila knows them (someone working in Sila) */
  person?: string };

/** The terms of the order the buyer and the seller agree: the goods (as the ТН ВЭД lines), the delivery terms, the
 *  payment, and by sea the transport document and how its originals go. */
export type OrderTerms = { codes?: string[]; payment?: Payment; collection?: Collection; terms?: { rule: string; place?: string; code?: string }; billKind?: BlKind; telex?: boolean };

export type Shipment = {
  id: string;
  goods: Bi;
  /** The goods' English name whole, where the tariff's is cut short in `goods` ("… ceiling or wall…"): the file's title
   * reads it (engine.ts nameGoods; owner, 13 November). */
  goodsWhole?: Bi;
  category: Goods;
  /** Every kind of goods the lines are, where the file has several (engine.ts kindsOf); `category` is the most demanding. */
  kinds?: Goods[];
  mode: Mode;
  /** `country`: where the goods are made (it decides the origin rules and the duty); `from`: the country the place is in, when the goods ship from somewhere else (re-exported from Jebel Ali) */
  /** where the goods are made (`country`), and where they leave from: `from` (when another country) and `place`, named
   * as UN/LOCODE names it (`locode`, its five-character code) */
  /** where the goods leave from: the place once known (the importer may not know it when it opens the file; the
   * transport document's port of loading fills it in) */
  /** `freeZone`: the goods leave from a free zone in the `from` country, never entered there (EAEU customs union: imports from outside) */
  origin: { country: string; place?: Bi; from?: string; locode?: string; freeZone?: true;
    /** the declaration of the member state they leave from, as read, shows they weren't released there for domestic consumption (a customs warehouse, transit): imported as any foreign goods (engine.ts withinUnion) */
    unreleased?: true };
  /** (in a party's view of the file only, view.ts releasedTo) the file's steps in the order the whole file has them,
   * worked out from everything on it: every party reads its steps in that one order, whatever it is not shown */
  stepOrder?: string[];
  /** (in the importer's and its broker's view of the file only, view.ts) each step's day and who does it, as the whole file
   * has them: both read one date and one name per step, whatever either is not shown (audit R2-54, Obs-7g) */
  stepFacts?: Record<string, { who: string[]; when?: string; since?: string }>;
  post: string; // arrival post id
  /** when the goods leave and arrive, once known: rough from the proforma or a booking, then the carrier's; not needed
   * to open the file, and deadlines that count from them start once they are set */
  etd?: string;
  eta?: string;
  importer: string;
  exporter: string;
  forwarder?: string;
  agent?: string; // the carrier's agent at the arrival port: issues the delivery order (known once the goods are booked)
  /** the transport document named the line its own agent at the arrival port: `agent` is the line by the bill's word, not
   *  standing in until the bill names one (catalog.ts agentToName; audit R2-68) */
  agentOnBill?: true;
  broker?: string;
  /**
   * a brokerage the file waits for: one the importer invited goes on to sign its appointment; a broker of its own has
   * the shipment once it accepts it (each shipment is the broker's to accept or decline)
   */
  awaitingBroker?: string;
  /** the broker whose appointment ended while the file was in its hands or waited for it, and when (actions.ts brokerOff):
   * the file says so until another takes it (file-words.ts brokerLineWords) */
  brokerLeft?: { org: string; at: string };
  /** the broker was reminded, once, to notify customs that goods arrived under a declaration filed before them (procedure.ts preliminaryLapse) */
  placementTold?: string;
  /** the day's round told the importer the documents for the declaration were still missing: for this arrival date and
   * this state (`<eta>|due`, `<eta>|late`; readiness.ts) */
  readyTold?: string;
  /** when the importer, its appointment for this shipment signed, asked its broker to take the shipment on */
  brokerAskedAt?: string;
  /** the last brokerage asked that declined the shipment, with its reason: said on the file until another broker has it */
  brokerDeclined?: { org: string; at: string; reason?: string };
  currency: string;
  /** the Incoterms 2020 rule and its named place ("FOB Ningbo"); the place alone may wait for the supplier's invoice */
  incoterm: string;
  /** the named place's UN/LOCODE, when it was picked from the list */
  termsCode?: string;
  /** the named place came from the supplier's invoice (the importer didn't name one): a corrected invoice updates it; or
   * Sila filled it when the file opened (catalog.ts openingPlace): the invoice's own place under a rule naming a place
   * of destination replaces it, and a change of carriage moves it */
  termsFrom?: "invoice" | "opening";
  /** the place Sila filled, in both languages (the incoterm holds its English) */
  termsPlace?: Bi;
  lines: Line[]; // the true goods (seed only; documents carry what was read)
  refs: { bl?: string; awb?: string; cmr?: string; smgs?: string; invoice?: string; do?: string; container?: string; plate?: string; pre?: string; vessel?: string; voyage?: string; flight?: string };
  /** the last day of the carrier's free time, as this shipment's delivery order states it: the documents the declaration
   * needs are due by it, the day the goods start to cost demurrage, detention and storage */
  freeUntil?: string;
  /** the day the goods were placed in temporary storage, as the warehouse's DO-1 report states it: the declaration is due
   * before the four months from it end (ТК ЕАЭС ст. 101, 110) */
  storedOn?: string;
  payment?: Payment;
  /** a documentary collection's terms (URC 522): documents against payment, or against acceptance of the draft */
  collection?: Collection;
  /**
   * By sea, the transport document the buyer and seller agreed on, as the importer recorded it when opening the file
   * (no default): an eBL issued in Sila, a paper bill of lading, or a sea waybill. The shipper asks its carrier for it,
   * the issuer issues it, and only with an eBL must the parties it passes through work from an account.
   */
  billKind?: BlKind;
  /**
   * By sea, bulk cargo on a chartered vessel (grain, cement, steel), as the importer recorded it when opening the file:
   * the transport document is a charter party bill of lading (UCP 600 Art. 22), with no containers; the seller's weight
   * certificate stands in for a packing list.
   */
  bulk?: true;
  /** the conformity lists' rows the declarant (the importer or its broker) said a line's goods aren't the products of:
   * each asks nothing of them, on the record with who said it (tariff.ts Unlisted, actions.ts notListed) */
  unlisted?: import("./tariff").Unlisted[];
  /** the goods are paid on the supplier's proforma and have no invoice of their own: the proforma stands as the invoice, one
   * document for both rows (the importer or its broker says it, before either is in; QA RL-09) */
  proformaServes?: true;
  /** what the goods are imported for, where Решение Совета ЕЭК № 130 п. 6 lifts the conformity document (the importer or
   * its broker says it; none: an ordinary import) */
  purpose?: Purpose;
  /** the declarant declares the goods without the tariff preference or the free trade agreement's rate, at the full rate
   * (the ЕТТ's, or Russia's own where the decree's list holds them): the certificate of origin for it is no longer asked,
   * and signing doesn't wait for it (the owner, 21 December 2026, RA-163); `by` the company that said so */
  withoutPreference?: { by: string; at: string };
  /**
   * By road, carried from origin under one multimodal bill of lading the forwarder issues (FIATA FBL; UCP 600 Art. 19):
   * by sea to a port abroad, then on by truck to the border. It is the file's transport document in place of the road
   * consignment note, and a document of title: its originals go by courier or through the banks, not with the truck.
   */
  multimodal?: true;
  /**
   * The declaration from the EAEU port where the goods first entered states they passed on in transit, under seal, the
   * duty unpaid there (ТК ЕАЭС ст. 142–144): it is a transit declaration, and every screen names it so
   * (catalog.ts docOn); Russia collects the duty. Kept from its sender's answer as it comes in (actions.ts submitDocument).
   */
  transit?: true;
  /**
   * By road, the goods change truck on the way (перецепка): another carrier's tractor takes the trailer, or the goods, on
   * from a place on the route. Each carrier after the first joins the contract of carriage by taking the goods and the
   * consignment note (КДПГ ст. 34); under customs transit the change of vehicle is customs' to permit (ТК ЕАЭС ст. 150 п. 1
   * подп. 3). The importer, its broker or its forwarder says it.
   */
  handover?: true;
  /** the change of truck happened after the goods entered the Union: the truck at the border (the declaration's box 21) is
   * the first one, the truck they arrive on (box 18) the onward one; unset, the change came before the border (road.ts trucksOf) */
  handoverInUnion?: true;
  /**
   * The goods are one item (a machine, a line, a vehicle) shipped in parts, declared under the complete item's code: in one
   * consignment (ОПИ 2а), or in several under customs' classification decision for goods in disassembled form (ТК ЕАЭС
   * ст. 117; 289-ФЗ ст. 16, 103). The declarant says it.
   */
  parts?: "one" | "several";
  /** Of goods in several consignments: this consignment carries the item's last component, which the declarant says
   * (Решение КТС № 257, п. 41.8: its declaration is marked «ЗПК» and carries the item's totals; road.ts componentFeature). */
  partsLast?: true;
  /**
   * An invoice on the file doesn't give each line's origin (engine.ts statesOrigin): of
   * goods from outside the EAEU and the Arab states, a certificate of origin stands for it (O-COO-INV). Sila keeps it as
   * the invoices come in (engine.ts reorigin).
   */
  invoiceUncertified?: true;
  /**
   * A party asked for documents hands them, on this file, to another company that sends them for it (the supplier to
   * its forwarder at origin, a forwarder or the line to its agent): all it owes, those asked of it later too, or the
   * ones it chose (`keys`). What is sent stays the party's document, issued by it and
   * marked as sent for it. One hand-over per party, taken back by it any time for what isn't sent.
   */
  handedTo?: { from: string; to: string; keys?: string[]; at: string; by: string }[];
  /**
   * Other suppliers whose goods go in this shipment, beyond `exporter` (goods bought from several suppliers, loaded
   * together): each sends its own invoice and packing list (and certificate of origin), and what the importer has it
   * send. Each is paid between it and the importer, outside the file's terms, so a file under a credit or a collection
   * has one supplier (the credit's beneficiary, the collection's drawer).
   */
  suppliers?: string[];
  /** what each further supplier sells on, where it isn't the file's own terms and currency: each is a sale of its own
   * (ТК ЕАЭС ст. 39 п. 1), its invoice checked against it (engine.ts termsCheck); by the supplier's organisation */
  supplierTerms?: Record<string, { incoterm?: string; currency?: string }>;
  originals?: Originals;
  /** the originals sent on paper by whoever holds them (the bill's full set, the certificates an agency takes as
   * originals): by courier with its tracking number, through the banks, or with the truck */
  originalsSent?: { by: string; at: string; courier?: string; ref?: string; what?: OriginalsSet };
  /**
   * The importer asked its bank to finance the goods (types.ts FINANCING): the bank's decision, under its reference and
   * with the day the financing is repaid, recorded by the bank or by the importer from the bank's letter (`recordedBy`).
   */
  financing?: { kind: Financing; at: string; by: string;
    answer?: { granted: boolean; ref: string; at: string; by: string; recordedBy: string; due?: string; reason?: string } };
  /** opened once the goods had already left (the importer came to Sila mid-shipment): the deal was struck and, paid in
   * advance, paid, so nothing waits for the proforma or the payment (bank.ts proformaPending, advancePending) */
  shippedAtOpening?: true;
  /** another supplier's original certificates, sent by it (types.ts Shipment.suppliers) */
  originalsSentBy?: Record<string, { by: string; at: string; courier?: string; ref?: string; what?: OriginalsSet }>;
  /** a paper bill sent back for correction once its originals were out: the full set goes back from whoever holds it
   * (`from`) to the bill's sender (`to`), which has the carrier issue the corrected bill against it, so no earlier
   * original stays in circulation; `sent` records the courier */
  originalsBack?: { from: string; to: string; at: string; by: string; sent?: { at: string; by: string; courier: string; ref?: string } };
  codes?: { by: string; at: string }; // the broker confirmed the HS codes against the tariff
  checklist: ChecklistItem[];
  docs: string[];
  checks: Check[];
  /** each check that failed on the file before it was declared, with when it first did: what Sila's checks caught, kept
   * once the document is put right (the integrity brief counts them) */
  caught?: Record<string, string>;
  /** the importer's word that the invoice's prices differ from the proforma's by agreement, for the invoices it saw
   * (actions.ts confirmPriceChange): the check against the proforma passes on it */
  /** The importer's word that the invoice's prices, where they differ from the proforma's, were agreed: the differences it
   * agreed to (engine.ts proformaCheck), and the invoices it was given on. */
  priceAgreed?: { at: string; by: string; invoices: string[]; prices?: string[] };
  /** The file's declaration: of a file with several consignors, the one least advanced (declared.ts fileDeclaration), with
   * what customs decided on the goods (examination, release, disposal) and the filing package, which are the file's. */
  declaration: Declaration;
  /** Of a file with several consignors, each consignment's own declaration, by its consignor: one ДТ per consignment, goods
   * from one consignor to one consignee under one contract (Решение КТС № 257, Инструкция, п. 2; QA CF-07). */
  declarations?: Record<string, Declaration>;
  /** Set on a consignment's view of the file only (filing.ts consignments), never stored: its share of the file's carriage,
   * by gross weight, and of its insurance, by price (value.ts customsValue). */
  consignment?: { carriage: number; insurance: number };
  /** What follows the declaration, recorded by the broker or the importer with the reference the body or system gave
   * it (ending.ts): the duty paid, a body's decision from its notice (`decision:<body>`), the gate pass, the goods
   * received, the printed-matter deposit, the antiquity report. */
  after?: Record<string, { ref?: string; on: string; by: string; org: string; at: string; kind?: "released" | "refused" | "temporary"; note?: string }>;
  customs: CustomsSide;
  /** by agency org id */
  agencies?: Record<string, AgencySide>;
  events: LedgerEvent[];
  /** the people of each company who have worked the file in Sila (actions.ts noteWork): their morning e-mail is about
   * their own files. Each company sees only its own (view.ts) */
  workers?: Record<string, string[]>;
  /** the person who answers for the file at a company, named by its administrator (the owner, c106); until one is
   * named, whoever first worked the file there (policy.ts handlerOf). Each company sees only its own (view.ts) */
  handler?: Record<string, string>;
  /** the name a company gave the file for its own screens (actions.ts nameFile): never in a declaration, a document, an
   * e-mail or another party's view; until one is given, the goods' short name (titles.ts fileName). Each company sees
   * only its own (view.ts) */
  names?: Record<string, string>;
  createdAt: string;
  createdBy: string;
  /** Sila's fee for opening the file, charged once and never changed or returned (payments.ts setupFee; billing on only): the
   * roubles, the value stated and its roubles, the Bank of Russia's rate of the day, and when */
  fee?: { rub: number; valueRub: number; rate: number; at: string };
  demoFlaws?: string[]; // sample documents carry these until corrected (demo only)
  /** Cancelled before it was declared (opened by mistake, the order fell through): kept, with the reason. */
  cancelled?: { at: string; by: string; reason: Bi };
  /**
   * The file's credit cancelled by agreement, as the file's cancellation asks while the credit stands (UCP 600 Art.
   * 10(a)): the importer asks its bank, the bank sends the cancellation to the beneficiary under its reference, the
   * beneficiary agrees or keeps the credit, and the bank records the outcome. Cancelled, the file closes; kept, the
   * credit stands to its expiry and the file stays open.
   */
  creditCancel?: {
    reason: Bi; at: string; by: string;
    sent?: { at: string; by: string; ref?: string };
    answer?: { accept: boolean; at: string; by: string; why?: Bi };
    outcome?: { cancelled: boolean; at: string; by: string; ref?: string };
  };
  /**
   * The supplier's answer to the order on this file: it takes it on, or declines it with its reason (the importer then
   * names another supplier or cancels the file). For the supplier named on it (`org`): naming another starts over. Its
   * first document takes the order on, when it hadn't answered (`sent`).
   */
  order?: { org: string; answer: "accepted" | "declined"; at: string; by: string; reason?: string; sent?: true;
    /**
     * A change to the order the importer's side made after the supplier accepted it, put to the supplier: the order
     * stands as accepted until the supplier accepts the change or declines it (a contract changes only as both parties
     * agree). `lines`: each term from what to what, as the supplier read it.
     */
    change?: { at: string; by: string; org: string; c: OrderTerms; lines: Bi[] } };
  /**
   * A forwarder, shipping line or agent at arrival that turned down what it was asked for on the file, with its reason:
   * what it was to send went back to whoever arranges it, who names another.
   */
  turnedDown?: { org: string; as: "forwarder" | "line" | "agent"; at: string; by: string; reason: string }[];
  /**
   * The collecting bank's answer to the collection the importer named it for (URC 522, Art. 1(c)): it takes it on, under
   * its reference, or declines it with its reason (the importer then names another bank). Documents go to it once it
   * has taken the collection on.
   */
  collecting?: { org: string; answer: "accepted" | "declined"; at: string; by: string; ref: string; reason?: string;
    /** recorded by the importer's side for a bank not working on Sila, as the bank answered it in its own system (owner c77) */
    recordedBy?: string };
  /** The bank last asked for the credit declined to issue it, with its reference and reason (the importer applies again). */
  creditDeclined?: { org: string; at: string; ref: string; reason: string };
  /**
   * The seller's collection instruction, which goes with its documents to the collecting bank (URC 522 Art. 4): the
   * account the proceeds are paid to and the bank it is with, who bears the collection charges, whether the draft is
   * protested if it isn't paid or accepted, what the bank does with the documents then, and under D/A the draft's tenor.
   */
  /** (the copy of the instruction the seller gave its bank, on the bank's form: Sila fills none of it, the owner c61; the
   *  account and its bank were typed before, on files kept from then) */
  collectionTerms?: { copy?: string; account?: string; remitting?: string; charges: "drawee" | "drawer"; protest: boolean; onUnpaid: CollectionInstruction;
    tenor?: { days: number; from: "sight" | "bl" };
    /** anything else for the bank in the seller's own words (interest, a case-of-need, a waiver): carried as written, never read (owner, 5 Nov) */
    other?: string; at: string; by: string };
  /** The shipping line, when the supplier named it to issue the bill of lading in Sila. */
  line?: string;
  /** the account, of those Sila verified for the seller, it named for this file's payments (the owner, 3 November) */
  sellerAccount?: string;
  /**
   * The party the importer left the customs clearance to as it opened the file: its forwarder, the shipping line or its
   * agent (door delivery), or the supplier under D terms. It names the brokerage that clears the goods (`named`); the
   * importer signs that brokerage's appointment, the authorisation being the goods owner's (ТК ЕАЭС ст. 401, 404).
   */
  clearance?: { by: string; as: ClearanceBy; at: string; named?: { broker: string; by: string; at: string } };
  /** The bill of lading being prepared and issued in Sila. */
  bl?: BlForm;
  /** What the importer released, to whom (docs/adr/0014). */
  releases?: Release[];
  /**
   * The importer sends this file's documents automatically: each that comes in goes to the parties that use it, as
   * its release would (customs and the agencies once the file is shared with customs). Who set it, and when; without
   * it, documents wait with the importer until it releases them.
   */
  autoRelease?: { by: string; at: string };
  /** The optional documents (their rules' ids) the importer asked for on this file. */
  asked?: string[];
  /** Documents a body lifted for these goods by its own decision (Rosselkhoznadzor's import permit for goods it judges low-risk),
   * recorded with its reference: their rules no longer ask them of this file. */
  exemptions?: { rule: string; type: DocType; label: Bi; body: string; ref: string; on: string; by: string; at: string }[];
  /** The goods lines the importer gave when it opened the file, kept once the supplier's invoice replaced them. */
  opened?: Line[];
  /** The goods as the ТН ВЭД named them when the file was opened, kept under the invoice's own name once it is in. */
  openedGoods?: Bi;
  /** in customs' or an agency's view: items it doesn't see are still to come, so the file isn't ready to declare */
  openElsewhere?: boolean;
  /** in a party's view: a document of the file went to someone in a release or a bank's set it doesn't see */
  sentAway?: boolean;
  /**
   * Documents a company on the file sent another company on it (actions.ts sendDoc; the owner, 8 November: "anyone should
   * be able to send any document or request any document from anyone"): the document, the item it fills, if any (its
   * later versions go too), who it went to, and who sent it. In a party's view, only what it sent or was sent.
   */
  sent?: { doc: string; key?: string; to: string; org: string; by: string; at: string }[];
  /** Paid through the banks: the importer's bank, named by the importer, that issues its credit or collects against documents. */
  bank?: string;
  /** The seller's bank on Sila, named by the seller: the bank its credit nominates, or its remitting bank for a collection. */
  sellerBank?: string;
  /**
   * Goods consigned to a bank (the transport document names it): the carrier gives them to the importer only on that
   * bank's release (it endorses the bill of lading, or gives the carrier its release for an air waybill or a truck
   * consignment note), which the bank records here with its own reference.
   */
  bankHold?: { bank: string; released?: { at: string; ref: string; by: string; to?: string };
    /** the seller's instruction on the goods, once its collection with the bank ended unpaid: release them to the party it
     * names, or keep them at its disposal (URC 522 Art. 10; owner, 13 November) */
    instruction?: { kind: "release" | "keep"; to?: string; at: string; by: string } };
  /** the importer's bank released the documents (or the draft was accepted): the banks' part on the file is done */
  bankSettled?: string;
  /**
   * The importer's bank isn't on Sila and released the documents in its own system: the importer recorded that release,
   * under the bank's reference (`on`, the day the bank released them).
   */
  bankRelease?: { bank: string; ref: string; on: string; at: string; by: string };
  /**
   * The goods arrived before the original bills of lading, still with the importer's bank: the bank issued its shipping
   * guarantee to the carrier, and the shipping agent issues the delivery order against it instead of an original. The
   * importer recorded it under the bank's reference (`on`, the day the bank issued it). `back`: an original bill was
   * handed to the agent once the bank released them, and the agent gave the guarantee back to the importer.
   * `returned`: the importer returned it to its bank. `cancelled`: the bank recorded it cancelled, its liability ended.
   */
  guarantee?: { bank?: string; ref: string; on: string; at: string; by: string; back?: { at: string; by: string }; returned?: { at: string; by: string };
    cancelled?: { at: string; by: string }; delivered?: string };
  /**
   * the VAT exemption for process equipment for this shipment, which it sends to the customs system on the importer's application:
   * its reference and day, under the plant's certificate `cert`; `codes`, the file's tariff lines it covers, on which
   * Sila's duty estimate charges nothing. Customs applies it on the declaration.
   */
  /**
   * The shipment exempt from duty, as the importer records the exempting body's decision for it with that body's
   * reference (the decision is the body's, and customs applies it in its own system): `basis` (exemptions.ts), the lines
   * it covers, and for goods returned after repair abroad the value the repair added, which alone is charged (`added`,
   * in the invoice's currency). `cert`: under the VAT exemption for process equipment, the importer's certificate.
   */
  dutyExempt?: { basis: DutyBasis; ref: string; on: string; cert?: string; codes: string[]; added?: number; by: string; at: string };
  /** under a credit: when it first counted, and the supplier was asked for its documents under it */
  creditAskedAt?: string;
  /** in the view of a party that doesn't see the credit: whether the file still waits for it to count */
  creditPending?: boolean;
  /** in the view of a party outside the banks (the broker): whether the importer's bank can no longer be named (bank.ts
   *  bankFixed), worked out where the credit and the bank's settlement are seen */
  bankFixed?: boolean;
  /**
   * Under advance payment: the seller confirmed the importer's payment reached its account (`on`, the day it says it
   * arrived). It ships, and is asked for its shipping documents, from then.
   */
  advanceReceived?: { on: string; at: string; by: string };
  /** When the broker was last told the file is ready to declare (actions.ts tellBrokerIfReady). */
  toldReady?: string;
  /**
   * Under advance payment: the importer's own word that it has paid, on the day it says, without a document. It pays
   * at its bank, outside Sila; its bank's transfer confirmation (MT103) is worth having and Sila asks for it, but it
   * is never what lets the sale move: the importer may simply say it paid, and the seller confirms what reached its
   * account either way (the owner, 1 November).
   */
  advanceSent?: { on: string; at: string; by: string };
  /** cancelled after money went abroad for the goods: refunded (`on`, `amount` in the file's currency), or the goods to be
   * imported under the contract by `on` (173-ФЗ ст. 19 ч. 1 п. 2; QA CF-09) */
  paidOutcome?: PaidOutcome & { at: string; by: string };
  /** in the view of a party outside the sale: whether the file still waits for the seller to confirm the payment */
  advancePending?: boolean;
  /**
   * A further shipment under a letter of credit already on another file, which allows partial shipments (UCP 600 Art.
   * 31 a): the file opens with the importer's copy of that credit and no proforma of its own (the sale's is on the
   * first), and its invoice draws on what the credit has left.
   */
  drawnUnder?: { file: string; ref: string };
  /** in the view of a party that doesn't see the proforma: whether the file still waits for it (collection, open account) */
  proformaPending?: boolean;
  /**
   * In the view of a party outside the banking (the broker, the carrier's side): whether the documents are still with the
   * importer's bank, and what releases them to the importer (false: released, or not paid through the banks)
   */
  bankDocs?: { ask: "pay" | "accept" | "settle"; ended?: "returned" | "delivered"; refused?: true } | false;
  /**
   * In the view of a party that doesn't see the banks' sets (the line, the forwarder): which of the file's documents
   * went to a bank in one. Such a document is corrected only once that bank refuses or returns it (UCP 600 Art. 16).
   */
  inBankSets?: string[];
  /** in the view of the delivery order's issuer, which doesn't see the eBL until it is surrendered to it: who holds it */
  eblHeldBy?: string;
  /**
   * In a view (view.ts): the acts on the file as the server works them out on the whole file (workflow/acts.ts actsNow),
   * with the events seen on it, a company the viewer doesn't know left out: every party's lead and step list are drawn
   * from the same acts, whatever its view leaves out (a bank's records, another party's requests).
   */
  actsSeen?: ActsSeen;
  /** In a view (view.ts othersSent): another company has a document on the file that the view leaves out. */
  othersSent?: true;
  /** Steps taken while the procedure still had something open, at the discretion of whoever took them (docs/adr/0018). */
  wentAhead?: WentAhead[];
};

/**
 * A step taken past what was still open (procedure.ts flags): which step, who took it and when, and what was open. It
 * stays on the file for everyone who sees it, and the record check (procedure.ts outOfOrder) counts on it.
 */
export type WentAhead = { step: string; at: string; org: string; by: string; open: { code: string; reason: Bi; /** the row it was about */ on?: string }[];
  /** the document it was taken with, where the step sends one (its name heads the step: went-ahead.ts) */
  type?: DocType;
  /** when what was open came in (actions.ts settleWentAhead): a party's page lists it no more, its history keeps it */
  settled?: string };

/**
 * Documents released on a file (docs/adr/0014): the importer's act (or its broker's, to customs and the agencies, where
 * the appointment consents), each document at its version, to the parties tagged. `customs` is the file's post.
 * `until`: a release into a bank's exchange space lasts while the space is open. `set`: the seller's presentation of a
 * document set to the buyer's bank. `auto`: sent as it came in, the importer having set the file to send automatically.
 */
/** `closed`: the space it was sent into was closed (by the importer, or the bank leaving): its `until` holds whatever the bank's role. */
export type Release = { id: string; at: string; org: string; by: string; to: string[]; docs: string[]; until?: string; set?: string; auto?: true; closed?: true };

/** Where a file stands; "declared" once the authorised signatory approved the declaration, Sila's last step: archived. */
export type Stage = "collecting" | "problems" | "held" | "ready" | "declared" | "cancelled";

export type Paper = { org: string; type: DocType; number: string; issuedBy: Bi; validUntil?: string; doc: string };

/**
 * A customs broker's appointment by an importer: `pending` while the importer invited the brokerage (or the brokerage
 * the importer) and nothing is signed; `requested` once the importer signed it, until the broker answers; `active` once
 * the broker accepted; `ended` when either ends it, or the broker declined (`declined`: when).
 */
export type Mandate = {
  id: string;
  importer: string;
  broker: string;
  state: "active" | "pending" | "requested" | "ended";
  /** the brokerage invited the importer: its invitation is its acceptance, and the importer's signature appoints it */
  invitedBy?: string;
  /** the file it was named on: unsigned, it goes with that file when the file is cancelled or deleted, unless another
   * file of the importer's waits for the broker */
  file?: string;
  declined?: string;
  from: string;
  /** an end date signed before appointments ran until ended; no longer read: no law sets a period */
  until?: string;
  shareWithCustoms: boolean; // importer's consent for files on the pilot lane
  /** the company-wide appointment paper signed before each shipment's own (Doc.shipment) */
  doc?: string;
  /** who signed it for the importer, and when: one signature covers every shipment given to the broker (the owner, 7
   * November); each file it covers holds a copy of it (attachAppointment) */
  signed?: { by: string; at: string };
  /** the broker's own contract with the importer as its customs representative, its number and date, as the broker
   * records it: graph 54 of every declaration it files for the importer names it (Решение КТС № 257; RL-07). Sila's own
   * appointment id is never that contract's number. */
  contract?: { no: string; on: string };
  /** recorded by the broker from its contract signed with the client outside Sila (recordClient): the contract is the
   * document of its authority (ТК ЕАЭС ст. 401, 405), and the client need not be on Sila */
  outside?: true;
};

/** A shipment an importer asks a broker to clear, as the broker sees it before answering: what it is, from whom, when. */
/**
 * A shipment a client asked the brokerage to take on, as the brokerage reads it before it answers: who, from where to
 * which post and when, the goods by their tariff lines, the delivery terms, the documents and who sends each, and whether
 * the importer consented to customs seeing it before arrival. The documents themselves reach the broker once it accepts.
 */
export type Asked = { id: string; importer: string; exporter: string; goods: Bi; mode: Mode; multimodal?: true; post: string; eta?: string; askedAt?: string;
  etd?: string; origin?: Shipment["origin"]; incoterm?: string; termsPlace?: Bi; lines?: { hs: string; desc: Bi }[]; docs?: { owner: string; items: Bi[]; who?: Bi }[]; customs?: boolean;
  /** a bar on the goods, in the failed check's own words (a ban, an embargo; Check.bars): the broker reads it before it answers */
  bar?: Bi;
  /** the importer sends the documents on itself (no autoRelease): they reach the broker as it does, not on accepting */
  sentOn?: true };

export type Verification = {
  id: string;
  org: string;
  at: string;
  state: "pending_review" | "verified" | "rejected";
  /** A person's check (a broker's own licence, at a company already in Sila), not the company's. */
  person?: string;
  /** what was checked; `doc`: the paper the company uploaded for it, to open beside the decision */
  /** `matches`: the sanctions screening's possible matches, closest first, for the reviewer to compare */
  evidence: { label: Bi; ok: boolean | null; note: Bi; doc?: string; matches?: SanctionMatch[] }[];
  note?: string;
  /** refused by Sila's automatic checks, not a reviewer, for these reasons (before Sila's reviewer decided every application) */
  auto?: true; reasons?: Bi[];
  /**
   * The application is complete (a Russian company's papers all given, a supplier's checklist given) and Sila's checks
   * run on it from then; `checked`: their results came in, and Sila's reviewers were told it is ready to decide.
   */
  ready?: string; checked?: string;
  /**
   * The papers Sila's reviewer checked with their issuers (the Ministry of Industry and Trade, the FCS, the Chamber, the bank's regulator), which Sila
   * can't ask itself: by the line's key, who checked it and when. A company is verified only once each is checked.
   */
  handChecked?: Record<string, { by: string; at: string }>;
  decidedAt?: string;
  decidedBy?: string;
};

export type Review = {
  id: string;
  shipment: string;
  doc: string;
  field: string;
  read: string;
  confidence: number;
  at: string;
  state: "open" | "confirmed" | "corrected";
  value?: string;
  /** who confirmed or corrected it: someone at the company that uploaded the document */
  by?: string;
  resolvedAt?: string;
};

export type Rule = {
  id: string;
  layer: Layer;
  type: DocType;
  label?: Bi; // when the document has a more specific name under this rule (an EAEU certificate of origin)
  /** "freight": the forwarder that bills the freight, else the importer that paid it; "carriage": the forwarder, else
   * whoever contracts the carriage (the carrier's contracts and its vehicle's papers) */
  owner: RuleOwner;
  due: Milestone;
  /**
   * When the rule applies. The goods conditions read the ТН ВЭД once every goods line is a line of it: `trigger`
   * (the requirement's own condition, regulation/trigger.ts: the goods rules built from the requirements carry it), or
   * for a rule Sila's staff added, `agencies` (the FCS's numbers for the agencies whose release a line needs), `hs` (codes
   * the lines fall under) and `conformity` (a line on Minpromtorg's conformity list). Until then, `goods` (the type of goods the
   * importer chose) stands in for them.
   */
  when: { modes?: Mode[]; posts?: string[]; origin?: OriginGroup; goods?: Goods[]; trigger?: Trigger; agencies?: number[]; hs?: string[]; conformity?: boolean; incoterms?: string[]; buyerPays?: "freight" | "insurance"; payments?: Payment[]; collections?: Collection[];
    /** bulk on a chartered vessel (true), or packed goods (false); absent, either */
    bulk?: boolean;
    /** by road under one multimodal bill from origin (true), or under the road consignment note (false); absent, either */
    multimodal?: boolean;
    /** only while an invoice on the file doesn't state the goods' origin with its exporter's certification */
    invoiceUncertified?: true;
    /** goods of the Union from another member state (true), or any others (false); absent, either (engine.ts withinUnion) */
    union?: boolean;
    /** goods made outside the Union that leave a member state, not a free zone (true): the ones that must be released there for domestic consumption first (engine.ts toRelease) */
    toRelease?: true;
    /** goods of the Union that reach Russia only through a country outside it (true; engine.ts viaThird) */
    viaThird?: true;
    /** goods under customs on the way (true): any but goods of the Union, or goods of the Union through a country outside it
     * (engine.ts underCustoms) */
    underCustoms?: true;
    /** by road with a change of truck on the way (true), or without one (false); absent, either (types.ts Shipment.handover) */
    handover?: boolean;
    /** goods in parts under the complete item's code: in one consignment or several (types.ts Shipment.parts) */
    parts?: ("one" | "several")[] };
  /** the requirements (regulation/requirements.ts) a goods rule asks the document for */
  law?: string[];
  /** the Russian body (law.ts) that issues a permit or approval the rule asks for */
  issuer?: string;
  source: Bi;
  note: Bi;
  /**
   * A document no rule of Russia's requires, that helps the goods through: what having it gets the importer. It goes on
   * a file only when the importer asks for it; until then the file shows it as good to add.
   */
  optional?: Bi;
  /**
   * An optional document that is part of the route, chosen as the file opens (the sea bill of a sea leg before the rail):
   * never offered as good to add afterwards, so a file opened without it isn't offered a leg it doesn't have (the owner,
   * 21 December 2026, RA-114).
   */
  atOpening?: true;
  active: boolean;
  /**
   * Turned off by Sila admin (its rules screen), not by a release that stopped carrying the rule: a release carrying it
   * again leaves it off. A rule a release turned off comes back with the release that carries it again.
   */
  offByAdmin?: true;
};

/** `post` and `person`: at customs, a notice for one post's officers, or for one officer (an assignment). */
export type Notice = { id: string; ws: Ws; org: string; at: string; title: Bi; body: Bi; href: string; read: boolean; post?: string; person?: string;
  /** the file it is about, if any: it goes with the file when the file's records are destroyed (A6-08) */
  shipment?: string;
  /** what it says as catalogue messages with their values (docs/build/WORDING-ARCHITECTURE.md): drawn for the reader
   * when read (actions.ts noticesFor); `title` and `body` keep the words as they were first said, and what was e-mailed */
  say?: { title?: Msg; body?: Msg };
  /** e-mailed when it happened, so the day's e-mail leaves it out */
  mailed?: true;
  /** news of a file at customs or an agency: on the desk only, never e-mailed */
  desk?: true };

/**
 * A message between two organisations on Sila, usually about one shipment file and sometimes one document in it.
 * Kept with the record: never edited or deleted. Documents are never sent as messages; they go into the file.
 */
export type Message = {
  id: string;
  from: string; // org
  by: string; // person
  to: string; // org
  at: string;
  text: Bi;
  shipment?: string;
  type?: DocType; // the document it is about
  /** the person it is written to at `to`: only they and the one who wrote it read it (the owner, 30 October). None on
   * one to Sila's team (a desk), or written before: the companies' */
  toPerson?: string;
  read: boolean; // read by the receiving organisation (by `toPerson`, when it has one)
};

/** `post`: for customs, the post it concerns (the file's post, or the officer's), so each head sees their own. */
/** `org`: the company that acted (absent on entries from before it was kept). */
export type AuditEntry = { id?: string; at: string; who: Bi; what: Bi; ws: Ws; org?: string; post?: string };

/**
 * A line of an importer's journal with Sila (decision В-41), whole roubles, VAT included, never changed once written:
 * an `invoice` the importer asked for (a bank transfer to pay it), a `topup` Sila recorded as paid against it (its
 * payment order in `order`), a `charge` for opening a file. The balance is the top-ups less the charges.
 */
/**
 * A line of an importer's journal with Sila (decision В-41, finance.ts): an invoice it asked for (with Sila's details as
 * the invoice carries them, so an invoice issued doesn't change when they do), a top-up recorded from the bank's statement
 * against an invoice (the payment order, its day, the payer's ИНН), a fee charged for opening a file, or a refund of
 * the balance paid back. `rub`: the roubles, to the kopeck.
 */
export type BillingEntry = {
  id: string; org: string; kind: "invoice" | "topup" | "charge" | "refund"; rub: number; at: string; by: string;
  invoice?: string; shipment?: string; order?: string; paidOn?: string; payerInn?: string; seller?: Seller;
};
export type State = {
  v: number;
  /** the demo: the build fingerprint of what its data was seeded from (next.config.ts); a browser holding another reseeds */
  print?: string;
  seededAt: string;
  orgs: Record<string, Org>;
  people: Record<string, Person>;
  docs: Record<string, Doc>;
  shipments: Shipment[];
  papers: Paper[];
  mandates: Mandate[];
  requests: Request[];
  verifications: Verification[];
  reviews: Review[];
  rules: Rule[];
  notices: Notice[];
  messages: Message[];
  mails: Mail[];
  audit: AuditEntry[];
  /** each importer's journal of Sila's fee: invoices it asked for, payments recorded against them, and the fees charged (billing.ts) */
  billing?: BillingEntry[];
  /** Sila's fee settings and its details for invoices, set in «Финансы» (finance.ts; one record, FINANCE_ID) */
  finance?: Record<string, Finance>;
  /** the agencies' precautionary measures on products, by country or company */
  measures?: Measure[];
  /** the sanctions lists as last checked, and when each company the viewer sees was last screened against them */
  screening?: { lists: { id: SanctionList; published: string; checked?: string }[]; orgs: Record<string, string> };
  /** document sets made for banks, on request from a file */
  bankSets?: BankSet[];
  /** a broker's view (the real product): the shipments an appointment it hasn't answered yet was signed for */
  asked?: Asked[];
  /** each post's integrity brief for each month, kept by Sila (the post's head and Sila's admins see them) */
  briefs?: Brief[];
  /** the Bank of Russia's exchange rates in use: roubles per unit of each currency, and the day they are for */
  fx?: { date: string; source: string; rub: Record<string, number> };
  /** the Bank of Russia's tables of the days the filed declarations in view were registered on, by day, where Sila holds them (RF-05) */
  fxDays?: Record<string, Record<string, number>>;
  /** what the regulation watcher found at the government sources Sila's rules rest on, for Sila's reviewer (ADR 0016) */
  regChanges?: RegChange[];
  /** the sources the watcher reads and how each stood at its last check (the real product, Sila's own view) */
  regulation?: { every: number; sources: RegSource[]; /** a model reads each change for the reviewer (the owner, c105) */ reads?: boolean; /** the free trade regimes whose cited act the corpus read after the regime was last checked (server/src/regulation/sources.ts staleRegimes) */ stale?: { regime: string; law: string; read: string; revised: string }[] };
  /** the company this state was made for by the view (view.ts viewFor): what the view works out from what it then leaves
   * out (which documents went to a bank, whether the bank still holds them) is said once, where it was worked out */
  viewedFor?: string;
};

/**
 * A change the regulation watcher found at a source Sila's rules rest on: what the page says now that it didn't, and
 * what it no longer says, line by line (a document that isn't a page: that its file changed). Sila's reviewer reads it
 * and says what it means for the rules: nothing, or the rules changed for it. The publisher's decision stays theirs;
 * Sila records what it did about its own rules.
 */
export type RegChange = {
  id: string;
  source: string;
  at: string;
  publisher: Bi;
  title: Bi;
  url: string;
  /** the rules that cite the source */
  rules: string[];
  added: string[];
  removed: string[];
  /** lines past the ones kept here */
  more?: number;
  /** a document whose text isn't read: its file changed */
  file?: true;
  state: "open" | "no_change" | "rules_changed" | "measure";
  /** the measure, or the lift, Sila read in the lines it added (regulation/circular.ts): for the reviewer to approve or correct */
  proposal?: CircularReading;
  /** the model's reading of the change for the reviewer (the owner, c105; research/21_AI_SCOPE.md): never a decision */
  analysis?: RegAnalysis;
  decided?: { by: string; at: string; note: string; rules: string[]; measures?: string[] };
};

/**
 * A model's reading of a change at a source of law (server regulation/analyse.ts): what the source now says, what it
 * changes for each rule that cites it, and a draft of the rule as it would read. Sila's reviewer confirms it or rejects
 * it (`review`); a rule changes only in Sila's code, with its tests, in a release.
 */
export type RegAnalysis = { at: string; model: string; summary: string; rules: { id: string; what: string }[]; draft: string; review?: { by: string; at: string; ok: boolean } };

/** A government source the regulation watcher reads, and how it stood at its last check. */
export type RegSource = {
  id: string;
  publisher: Bi;
  title: Bi;
  url: string;
  rules: string[];
  checked?: string;
  changed?: string;
  /** why the last check failed, while it fails */
  error?: string;
  /** the publisher's site answers only from Russia: read once Sila runs there */
  homeOnly?: true;
};

/**
 * A document set for a bank, made on request from the file: the documents a credit or a collection calls for (or the
 * ones the maker picked), each at the version it had then, under a reference anyone can verify. Sila prepares the
 * set and the maker presents it through its bank, outside Sila: the bank examines a credit's documents (UCP 600) or
 * presents a collection's as listed (URC 522) in its own systems. `bank` and `ref`: the bank it goes to and the
 * credit's or the collection's number there, as the maker gives them.
 */
export type BankSet = {
  id: string;
  shipment: string;
  org: string;
  by: string;
  at: string;
  docs: string[];
  /** Sila's pre-check against the credit's terms when the set was made (the bank examines the documents itself) */
  terms: { label: Bi; ok: boolean | null; detail: Bi; docs: string[] }[];
  bank?: string;
  ref?: string;
  /** the set as one PDF, made by Sila on the server from the documents' own files: kept once, verifiable by its fingerprint */
  pdf?: { sha256: string; size: number; pages: number; at: string };
  /** presented by the seller to the buyer's bank on the file (`to`), through its own bank (`through`, named as it gave it) */
  to?: string;
  through?: string;
  /** the seller's own bank on Sila it went through (the bank the credit nominates, the remitting bank): it sees the set */
  via?: string;
  presentedAt?: string;
  /** the originals on paper: the seller's record of sending them to that bank (by courier, itself or through its own
   * bank), and the bank's record of receiving them under its own reference. The scans let it check ahead; it examines
   * (a credit, UCP 600 Art. 14(b)) or presents (a collection, URC 522 Art. 6) the originals once it holds them */
  /** `beside`: paper originals sent beside an electronic presentation under eUCP (the bank's days then run from them) */
  originalsSent?: { at: string; by: string; courier?: string; ref?: string; beside?: true };
  received?: { at: string; by: string; ref?: string };
  /** presented again after a refusal the bank held the documents under (UCP 600 Art. 16(c)(iii)(a), (b)): the documents
   * whose originals it already holds from that presentation. Only the others go to it by courier */
  kept?: string[];
  /** with an eBL, the original certificates an agency takes on paper, received before the eBL reached the bank: the
   * set counts as received once both are in */
  paperIn?: { at: string; by: string; ref?: string };
  /**
   * a collection's documents the collecting bank found missing, or other than listed, on receiving the originals, which
   * it advises at once to the seller (URC 522 Art. 12(a)); it presents the documents in the form received (Art. 5).
   * Then the seller's record of sending the ones owed, and the bank's of receiving them, under its reference
   */
  short?: { docs: { doc: string; how: Short; note?: string }[]; at: string; by: string; sent?: { at: string; by: string; courier: string; ref?: string }; in?: { at: string; by: string; ref?: string } };
  /** what that bank recorded on it, each with the bank's own reference */
  acts?: BankAct[];
  /** a later set the seller presented in its place (corrected after a refusal): this one is closed */
  replacedBy?: string;
  /** Sila presented it in the seller's name, as the last document it lists came in (the seller signed each document) */
  auto?: true;
  /** the bank it went to declined the collection (URC 522, Art. 1(c)): it holds none of it, and does nothing more with it */
  declined?: string;
  /** the applicant's signed answer to the bank's refusal: whether it waives the discrepancies (UCP 600, Art. 16 (b)) */
  waiver?: { waive: boolean; at: string; by: string };
  /** the seller's instruction once a collection went unpaid, or its accepted draft was dishonoured (URC 522 Art. 26(c)):
   * the bank keeps holding the documents, returns them, or has the draft protested and returns it */
  instruction?: { kind: UnpaidInstruction; at: string; by: string; note?: string; amount?: number; waiveCharges?: boolean; to?: string; against?: number;
    /** released to the importer itself (the drawee), on the seller's word: free of payment, or against what it pays */
    drawee?: true;
    /** how many acts the bank had recorded on the set when it was given: the advice it answers is among them */
    after?: number };
  /** the bank's advice to the importer of what it asks on these documents: the bill to pay (or the draft to accept) */
  advice?: Advice;
  /** the seller's new terms, the documents presented again on them: the amount asked, and the collection charges waived */
  amended?: { amount?: number; waiveCharges?: boolean; at: string; by: string };
  /** when Sila last reminded the importer, or the bank, of the accepted draft's maturity */
  remindedAt?: string;
  /**
   * the importer's record on what the bank asks of it: it paid the bank (under a credit, settled with it; against
   * acceptance, signed the draft there) on `on`, under its own payment reference if it gives one; or it refuses, with
   * its reasons, which the bank records unpaid and passes on (URC 522 Art. 26(c)(iii)). Payment is made at the bank,
   * never in Sila: the bank confirms it and releases the documents, recorded as its own act
   */
  drawee?: Answer;
  /** against acceptance, the importer's record on the accepted draft falling due: paid at the bank, or won't be, with why */
  atMaturity?: Answer;
};

/**
 * The importer's answer to its bank's advice: `pay` true, it marked it paid (against acceptance, the draft signed at the
 * bank) on `on`, having paid through the bank's own channels (the branch, its online banking); or it refuses, with its
 * reasons. The money moves only in the bank, which records the payment and the release itself.
 */
export type Answer = { pay: boolean; at: string; by: string; reason?: string; on?: string; ref?: string };

/**
 * The bank's advice to the importer, as its own system issues it and it uploads it (a document of type BANKADV): a
 * collecting bank's advice of documents arrived (URC 522 Art. 5, 6), or an issuing bank's notice of the bill under the
 * credit. What it states, as the bank confirmed it reading the upload: its number, the amount it asks and the currency,
 * and the day to pay (or accept) by. Its charges and how it is paid are on the document, as the bank wrote them.
 */
export type Advice = { doc?: string; ref?: string; amount: number; currency: string; payBy?: string; at: string; by: string };

/**
 * A bank's act on a set presented to it, recorded by the bank with its own reference (the decision is the bank's).
 * Under a credit the bank examines the documents: a complying presentation it honours, a discrepant one it refuses
 * listing the discrepancies (UCP 600 Art. 14–16), and it releases the documents to the applicant. Under a collection it
 * doesn't examine them: it presents them to the drawee, and releases them against payment, or records them unpaid
 * (URC 522).
 */
export const BANK_ACTS = ["complying", "discrepant", "presented", "released", "accepted", "unpaid", "returned", "paid", "dishonoured", "remitted", "delivered"] as const;
export type BankActKind = (typeof BANK_ACTS)[number];
/** What a bank refusing a presentation does with the documents, as its notice must state (UCP 600 Art. 16 c iii). */
export const DISPOSALS = ["holding", "waiver", "returning", "instructions"] as const;
export type Disposal = (typeof DISPOSALS)[number];
/** What became of money paid abroad on a file cancelled (types.ts Shipment.paidOutcome). */
export type PaidOutcome = { kind: "refunded"; on: string; amount: number } | { kind: "importBy"; on: string };
/** A collection's document the collecting bank didn't receive as its instruction lists it: missing, or other than listed
 * (URC 522 Art. 12(a)). */
export const SHORTS = ["missing", "other"] as const;
export type Short = (typeof SHORTS)[number];
export type BankAct = {
  kind: BankActKind; ref: string; at: string; by: string; note?: string;
  /** refused: the documents the discrepancies are on, returned to their senders for correction */
  docs?: string[];
  /** refused: what the bank does with the documents */
  disposal?: Disposal;
  /** a draft accepted: the day it falls due */
  maturity?: string;
  /** and the day the tenor in the seller's collection instruction gives, where the one recorded is another: the presenting
   * bank answers for the acceptance appearing complete and correct (URC 522 Art. 22), the drawer reads it (E6 file D) */
  tenorDue?: string;
  /** returned under a collection: the draft protested first, as the seller called for (URC 522 Art. 24) */
  protested?: true;
};

/**
 * An agency's precautionary measure (ТР ТС 021/2011): imports of a product suspended, or every
 * consignment sampled for a hazard, from one country (or one company, or everywhere), under the agency's reference.
 * `hs`: the 4- or 6-digit code it covers.
 */
export type Measure = {
  id: string; org: string; ref: string; hs: string; product: Bi; country?: string; exporter?: string;
  action: "ban" | "test"; hazard: Bi; since: string; by: string;
  /** lifted by the body's circular that lifts it, as Sila's reviewer recorded it */
  lifted?: { by: string; at: string; circular?: { ref: string; issued?: string; url?: string; change?: string } };
  /** a measure the body took in its own circular, which Sila's reviewer recorded with the circular's reference: where
   * it is published, and the change at a source it was found in */
  circular?: { url?: string; change?: string };
};

/** What the agency decided on the goods in its own system, recorded on the file with its reference. */
export const OUTCOMES = ["released", "reexport", "destroy", "retest", "refused", "temporary", "quarantine", "treat", "circulation"] as const;
export type Outcome = (typeof OUTCOMES)[number];
/** An outcome that ends the agency's part: not a re-test, a temporary release under undertaking pending the results, a
 * hold in quarantine or a treatment (agency.ts finalFor: a desk's law may say otherwise of a kind). */
export const finalOutcome = (kind: Outcome) => kind !== "retest" && kind !== "temporary" && kind !== "quarantine" && kind !== "treat";

/**
 * Who is looking, in a workspace: the company and person, how they act, and the state as they see it. `admin`: adds and
 * removes people (the head, at a customs post). `licensed`: approves declarations (brokerages). `via`: the request link
 * a party without an account works from, whose pages its steps lead to.
 */
/** `claimSent`: on a request link, Sila e-mailed the party the link that sets its account's password, not used yet
 * (routes/auth.ts claim): its step is that e-mail, never "Register" again (manual runs M6 F66, F70). */
export type Me = { ws: Ws; org: Org; person: Person; actor: { org: string; person: string }; admin: boolean; licensed: boolean; st: State; via?: string; claimSent?: boolean };

/** The acts on a file as a view carries them: each act by its id, its checklist row, who does it, where it stands and what it waits for. */
export type ActsSeen = { events: string[]; acts: { id: string; row?: string; org?: string; state: "done" | "open" | "waiting"; on: string[]; offline?: true }[] };
