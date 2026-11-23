import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, noticesFor } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { argsOf, formatMessage, MessageSyntaxError, parseMessage } from "@core/msg-format";
import { COUNTED, MESSAGES, type MsgEntry, type MsgKind } from "@core/msg-catalogue";
import { countOf, edged, msg, render, renderBi } from "@core/msg";
import { DOC } from "@core/catalog";
import type { State } from "@core/types";

// The message catalogue's contract (docs/build/WORDING-ARCHITECTURE.md): every sentence Sila says is an entry in
// web/src/lib/sila/msg-catalogue.ts, and every entry holds to the rules below, so a sentence can't reach a screen with
// a value missing in one language, a count without the form Arabic needs for it, or a document named by hand.

const entries = Object.entries(MESSAGES as Record<string, MsgEntry>);
/** the keys a choice over each kind may have */
const CHOICES: Partial<Record<MsgKind, RegExp>> = { org: /^(you|other)$/, doc: /^(f|m|other)$/, docType: /^(f|m|other)$/, list: /^(f|m|other)$/, date: /^(none|other)$/, code: /^(none|other)$/ };
/** Latin words an Arabic sentence keeps as the trade writes them */
// (and the codes the trade writes in Latin in Arabic too: an Incoterm, a SWIFT message type)
const LATIN_IN_AR = /\b(eBL|UCP|URC|ISBP|eUCP|SWIFT|BIC|PDF|EAEU|FCS|HS|DCSA|ID|Incoterms|EXW|FCA|FAS|FOB|CFR|CIF|CPT|CIP|DAP|DPU|DDP|MT\d{3})\b/g;
/** the documents' names, which a message takes as a value (doc, docType) rather than typing */
// ("other document" is the library's name for a document of no kind of its own, and plain English: "its other documents")
const NAMES = [...new Set(Object.values(DOC).map((d) => d.name.en.toLowerCase()))].filter((n) => n.split(" ").length > 1 && n !== "other document");
/** a message's own words, its values left out (every case of a count or a choice included) */
const literal = (pattern: string) => {
  const walk = (nodes: ReturnType<typeof parseMessage>): string => nodes.map((n) => (n.t === "text" ? n.v : n.t === "plural" || n.t === "select" ? Object.values(n.cases).map(walk).join(" ") : " ")).join("");
  return walk(parseMessage(pattern));
};

describe("the message catalogue", () => {
  it.each(entries)("%s parses in both languages, with the same values, each declared", (id, e) => {
    const en = argsOf(parseMessage(e.en)), ar = argsOf(parseMessage(e.ar));
    // (every value both languages say; a choice's key only where the language's grammar needs it: English says
    // "arrived" or "arrives", Arabic's "الوصول" doesn't change)
    const said = Object.keys(e.p ?? {}).filter((k) => e.p![k] !== "key").sort();
    const keys = Object.keys(e.p ?? {}).filter((k) => e.p![k] === "key");
    expect([...en.keys()].filter((k) => !keys.includes(k)).sort(), `${id}: English values`).toEqual(said);
    expect([...ar.keys()].filter((k) => !keys.includes(k)).sort(), `${id}: Arabic values`).toEqual(said);
    for (const k of keys) expect(en.has(k) || ar.has(k), `${id}: {${k}} is declared and neither language chooses by it`).toBe(true);
    for (const k of [...en.keys(), ...ar.keys()]) expect(e.p ?? {}, `${id}: {${k}} isn't declared`).toHaveProperty(k);
    for (const [name, kind] of Object.entries(e.p ?? {})) for (const [lang, used] of [["en", en.get(name)], ["ar", ar.get(name)]] as const) {
      if (!used) continue;
      if (used.as.has("count")) expect(["n", "list"], `${id}: {${name}} is counted in ${lang} and is a ${kind}`).toContain(kind);
      const choices = CHOICES[kind];
      if (used.as.has("choice") && choices) for (const k of used.keys) expect(k, `${id}: {${name}, select} in ${lang} chooses "${k}"`).toMatch(choices);
    }
  });

  it.each(entries)("%s has every form a count needs", (id, e) => {
    const forms = (pattern: string) => {
      const out: { name: string; keys: string[] }[] = [];
      const walk = (nodes: ReturnType<typeof parseMessage>) => {
        for (const n of nodes) if (n.t === "plural" || n.t === "select") {
          if (n.t === "plural") out.push({ name: n.name, keys: Object.keys(n.cases) });
          for (const c of Object.values(n.cases)) walk(c);
        }
      };
      walk(parseMessage(pattern));
      return out;
    };
    // (Arabic: one, two, three to ten, eleven to ninety-nine, a hundred and on, and none: CLDR's six forms)
    for (const f of forms(e.ar)) for (const k of ["one", "two", "few", "many", "other"]) expect(f.keys, `${id}: Arabic count {${f.name}} has no "${k}"`).toContain(k);
    for (const f of forms(e.ar)) expect(f.keys.includes("zero") || f.keys.includes("=0"), `${id}: Arabic count {${f.name}} says nothing of none`).toBe(true);
    for (const f of forms(e.en)) expect(f.keys.includes("one") || f.keys.includes("=1"), `${id}: English count {${f.name}} has no "one"`).toBe(true);
  });

  it.each(entries)("%s is written cleanly", (id, e) => {
    for (const [lang, text] of [["en", e.en], ["ar", e.ar]] as const) {
      expect(text, `${id} (${lang}): spaces at an end`).toBe(text.trim());
      expect(text, `${id} (${lang}): two spaces`).not.toMatch(/ {2}/);
      expect(text, `${id} (${lang}): a space before a stop or a comma`).not.toMatch(/ [.,،;؛:](?![.\d])/);
      expect(text, `${id} (${lang}): two stops`).not.toMatch(/(?<!\.)\.\.(?!\.)/);
    }
    expect(literal(e.ar).replace(LATIN_IN_AR, ""), `${id}: Latin letters in the Arabic outside its values`).not.toMatch(/[A-Za-z]/);
    expect(literal(e.en), `${id}: Arabic letters in the English`).not.toMatch(/[؀-ۿ]/);
    // (as words of their own: "customs releases them" is a verb, a "re-export declaration" another document)
    for (const n of NAMES) expect(literal(e.en).toLowerCase(), `${id}: names "${n}" itself: take it as a value (doc, docType), as the file names it`).not.toMatch(new RegExp(`(?<![\\w-])${n.replace(/[()/]/g, "\\$&")}(?![\\w-])`));
  });
});

// (docs/build/ARABIC-TERMS.md, Agreement: a company's name doesn't tell its gender, "شركة نور" or "المرقاب", so no verb
// agrees with it: before it, a verb is masculine and its subject the part the company plays ("طلب المستورد {importer}",
// or `role: true`); after it, no verb at all. Customs and the agencies are feminine by name (الجمارك، الهيئة، الوزارة),
// and "تسلّم" reads as "received" or as "taking": manual run 1 of 22 November, D898)
const COMPANY_VALUE = /^(org|name\d*|bank\d*|agent\w*|imp|importer|exporter|seller|buyer|broker|who|line|owner|to|from|by|actor|them|namer|arranger|supplier|carrier|forwarder|issuer|holder|sender|asker|drawee|party|was|first|other|same|said)$/;
const FEMININE_BY_NAME = new Set(["history.askDocuments.1", "history.askQuestion.1", "lead.planOf.77", "lead.planOf.78", "lead.planOf.83", "lead.planOf.825",
  "notice.replyQuestion.1", "conformity.testsOwed.1", "conformity.testsOwed.3",
  // ({from} is what changed in the company's papers, not a company)
  "act.toldOfKybChange.1"]);
const NOT_A_VERB = new Set(["تسلّم", "صلاحيته"]);
const WORDS_AR = new Set(entries.flatMap(([, e]) => literal(e.ar).split(/[\s،.:؛()«»]+/).filter(Boolean)));
const verbOf = (word: string): "f" | "m" | "" => {
  const w = word.replace(/^[وف]/, ""), bare = (x: string) => x.replace(/(كم|ه|ها|هم)$/, "");
  if (NOT_A_VERB.has(w)) return "";
  if (bare(w).length >= 3 && /[^ا]ت$/.test(bare(w))) return "f";
  if (/^ت/.test(w) && (WORDS_AR.has("ي" + w.slice(1)) || WORDS_AR.has("ي" + bare(w.slice(1))))) return "f";
  if (/^ي/.test(w) && (WORDS_AR.has("ت" + w.slice(1)) || WORDS_AR.has("ت" + bare(w.slice(1))))) return "m";
  return "";
};

describe("Arabic agreement with a company", () => {
  it.each(entries.filter(([id]) => !FEMININE_BY_NAME.has(id)))("%s: no verb agrees with a company's name", (id, e) => {
    const AR = "[\\u0600-\\u06FF\\u064B-\\u0652]+", PREP = "(?: (?:منكم|إليكم|لكم|عليكم|منه|إليه|له|عنكم))?";
    for (const n of Object.keys(e.p ?? {}).filter((x) => e.p![x] === "org" || COMPANY_VALUE.test(x))) {
      for (const m of e.ar.matchAll(new RegExp(`(${AR})${PREP} \\{${n}\\}`, "g")))
        expect(verbOf(m[1]), `${id}: "${m[0]}": a feminine verb before a company's name; say the part it plays ("المستورد {${n}}", or role: true) after a masculine one`).not.toBe("f");
      for (const m of e.ar.matchAll(new RegExp(`\\{${n}\\} (${AR})`, "g")))
        expect(/^bank\d*$/.test(n) && verbOf(m[1]) === "m" ? "" : verbOf(m[1]), `${id}: "${m[0]}": a verb after a company's name agrees with a gender the name doesn't tell; put the verb first`).toBe("");
    }
  });
});

describe("the formatter", () => {
  const COUNT = "{n, plural, =0 {لا مستندات} one {مستند واحد} two {مستندان} few {# مستندات} many {# مستنداً} other {# مستند}}";
  it("says an Arabic count in the form its number takes (CLDR)", () => {
    const say = (n: number) => formatMessage(COUNT, "ar", { n });
    expect([0, 1, 2, 3, 10, 11, 99, 100, 101, 102, 103, 111].map(say)).toEqual([
      "لا مستندات", "مستند واحد", "مستندان", "3 مستندات", "10 مستندات", "11 مستنداً", "99 مستنداً", "100 مستند", "101 مستند", "102 مستند", "103 مستندات", "111 مستنداً",
    ]);
  });
  it("says an English count, an exact form first", () => {
    const p = "{n, plural, =0 {nothing} one {# document} other {# documents}}";
    expect([0, 1, 2, 21].map((n) => formatMessage(p, "en", { n }))).toEqual(["nothing", "1 document", "2 documents", "21 documents"]);
  });
  it("chooses by a value's key, and falls to other", () => {
    const p = "{by, select, you {By you} other {By {by}}}";
    expect(formatMessage(p, "en", { by: { text: "Formosa", key: "you" } })).toBe("By you");
    expect(formatMessage(p, "en", { by: { text: "Formosa", key: "other" } })).toBe("By Formosa");
    expect(formatMessage(p, "en", { by: { text: "Formosa", key: "someone" } })).toBe("By Formosa");
  });
  it("quotes as ICU does: a lone apostrophe is a letter", () => {
    expect(formatMessage("The eBL isn't {x}", "en", { x: "held" })).toBe("The eBL isn't held");
    expect(formatMessage("'{x}' is a brace, '' an apostrophe", "en", {})).toBe("{x} is a brace, ' an apostrophe");
    expect(formatMessage("{n, plural, one {'#' #} other {#}}", "en", { n: 1 })).toBe("# 1");
  });
  it("refuses what isn't in the subset, or a value not given", () => {
    expect(() => parseMessage("{n, number}")).toThrow(MessageSyntaxError);
    expect(() => parseMessage("{x, select, a {A}}")).toThrow(/no "other"/);
    expect(() => parseMessage("{x")).toThrow(MessageSyntaxError);
    expect(() => parseMessage("x}")).toThrow(/unmatched/);
    expect(() => formatMessage("{x}", "en", {})).toThrow(/needs \{x\}/);
  });
  it("tells a value where it stands: a sentence's head, or inside one", () => {
    const at = { text: (start: boolean) => (start ? "Head" : "inside") };
    expect(formatMessage("{x}", "en", { x: at })).toBe("Head");
    expect(formatMessage("Sent: {x}", "en", { x: at })).toBe("Sent: inside");
    expect(formatMessage("Done. {x}", "en", { x: at })).toBe("Done. Head");
    expect(formatMessage("SF-1 · {x}", "en", { x: at })).toBe("SF-1 · Head");
    expect(formatMessage("{x}", "en", { x: at }, false)).toBe("inside");
  });
  it("says nothing of a code not given: an empty code chooses none", () => {
    const m = "Sent{ref, select, none {} other {, reference {ref}}}.";
    expect(formatMessage(m, "en", { ref: "R-1" })).toBe("Sent, reference R-1.");
    expect(formatMessage(m, "en", { ref: { text: "", key: "none" } })).toBe("Sent.");
  });
});

describe("each kind of value reads one way", () => {
  const st = {
    orgs: { formosa: { short: { en: "Formosa Pacific Container Line", ar: "Formosa Pacific Container Line" } }, gorizont: { short: { en: "Gulf Trading", ar: "الخليج للتجارة" } },
      ships: { short: { en: "Bahar Ships", ar: "سفن البحر" } } },
    people: {},
    docs: {
      coo: { id: "coo", type: "COO", number: "X-1" }, ce: { id: "ce", type: "AGENCY", number: "X-1" }, plain: { id: "plain", type: "COO" },
    },
  } as unknown as Pick<State, "orgs" | "people" | "docs">;
  const s = { checklist: [{ type: "AGENCY", doc: "ce", label: { en: "Roskomnadzor type approval", ar: "اعتماد طراز من هيئة الاتصالات" } }] } as never;

  it("a company is \"you\" to itself", () => {
    const m = msg("dates.new.body", { by: { org: "formosa" }, changes: { list: [{ msg: msg("dates.moved", { which: { key: "arrive" }, tense: { key: "past" }, to: { date: "2026-11-10T00:00:00Z", year: false }, from: { date: "2026-11-28T00:00:00Z", year: false } }) }], join: "bare" } });
    expect(renderBi(m, { st, viewer: "gorizont" })).toEqual({ en: "By Formosa Pacific Container Line: arrived 10 Nov, not 28 Nov", ar: "من Formosa Pacific Container Line: الوصول 10 نوفمبر بدل 28 نوفمبر" });
    expect(render(m, "en", { st, viewer: "formosa" })).toBe("By you: arrived 10 Nov, not 28 Nov");
    expect(render(m, "ar", { st, viewer: "formosa" })).toBe("منكم: الوصول 10 نوفمبر بدل 28 نوفمبر");
  });
  it("a value with nothing to say leaves no gap: a document not numbered yet", () => {
    const m = msg("check.validity.out", { doc: { doc: "plain", numbered: true }, ran: { key: "no" }, until: { date: "2026-11-19T00:00:00Z" } });
    expect(renderBi(m, { st, s })).toEqual({ en: "Certificate of origin runs out on 19 Nov 2026, before the goods arrive", ar: "شهادة المنشأ تنتهي في 19 نوفمبر 2026، قبل وصول البضاعة" });
  });
  it("a date set for the first time says no earlier one", () => {
    const m = msg("dates.moved", { which: { key: "ship" }, tense: { key: "future" }, to: { date: "2026-12-01T00:00:00Z", year: false }, from: { date: undefined } });
    expect(renderBi(m, { st })).toEqual({ en: "Ships 1 Dec", ar: "الشحن 1 ديسمبر" });
  });
  it("a document by the name the file gives it, in lower case inside an English sentence, its Arabic agreeing", () => {
    const one = (doc: string) => msg("check.validity.one", { doc: { doc, numbered: true }, until: { date: "2027-12-31T00:00:00Z" } });
    const m = msg("check.validity.pass", { certs: { list: [{ msg: one("coo") }, { msg: one("ce") }], join: "bare" } });
    const out = renderBi(m, { st, s });
    expect(out.en).toMatch(/^Certificate of origin X-1 valid to 31 Dec 2027, Roskomnadzor type approval X-1 valid to 31 Dec 2027$/);
    expect(out.ar).toMatch(/^شهادة المنشأ X-1 سارية حتى 31 ديسمبر 2027، اعتماد طراز من هيئة الاتصالات X-1 ساري حتى 31 ديسمبر 2027$/);
  });
  it("a company as the one whose thing it is, and as an Arabic sentence's subject: the part it plays on the file, then its name", () => {
    const paid = (imp: string) => renderBi(msg("history.confirmPayment.reached", { seller: { org: "formosa" }, imp: { org: imp, owns: true }, day: { date: "2026-11-10T00:00:00Z" } }), { st });
    expect(paid("gorizont").en).toBe("Formosa Pacific Container Line confirmed Gulf Trading's payment reached its account on 10 Nov 2026");
    expect(paid("ships").en).toBe("Formosa Pacific Container Line confirmed Bahar Ships' payment reached its account on 10 Nov 2026");
    expect(paid("ships").ar).toBe("أكّد المورد Formosa Pacific Container Line وصول دفعة سفن البحر إلى حسابه في 10 نوفمبر 2026");
    const back = renderBi(msg("history.takeBack.1", { from: { org: "gorizont", role: true }, to: { org: "ships" } }), { st, s: { mode: "sea", importer: "gorizont" } as never });
    expect(back).toEqual({ en: "Gulf Trading took its documents back from Bahar Ships", ar: "استعاد المستورد الخليج للتجارة مستنداته من سفن البحر" });
  });
  it("a row's own label reads as a document's name: lower case inside an English sentence, its capital where it opens one, its Arabic agreeing", () => {
    const sent = renderBi(msg("history.sendDoc.1", { from: { org: "gorizont" }, what: { text: { en: "Packing list", ar: "قائمة التعبئة" }, noun: true }, no: { code: " PL-7" }, names: { text: { en: "Bahar Ships", ar: "سفن البحر" } } }), { st });
    expect(sent.en).toBe("Gulf Trading sent the packing list PL-7 to Bahar Ships");
    const amended = (bill: { en: string; ar: string }) => renderBi(msg("history.issueBl.amended", { bill: { text: bill, noun: true }, number: { code: "B-1" }, version: { code: "2" } }));
    expect(amended({ en: "eBL", ar: "سند الشحن الإلكتروني" })).toEqual({ en: "eBL B-1 amended (version 2)", ar: "عُدّل سند الشحن الإلكتروني B-1 (الإصدار 2)" });
    expect(amended({ en: "Air waybill", ar: "وثيقة الشحن الجوي" })).toEqual({ en: "Air waybill B-1 amended (version 2)", ar: "عُدّلت وثيقة الشحن الجوي B-1 (الإصدار 2)" });
  });
  it("a value that ends on a stop, before the message's own: one stop in either language", () => {
    const note = renderBi(msg("notice.applyRules.2", { note: { text: { en: "Before the goods ship.", ar: "قبل شحن البضاعة." } } }));
    expect(note).toEqual({ en: "Before the goods ship.", ar: "قبل شحن البضاعة." });
  });
  it("keeps the space that joins a message to the words around it outside the catalogue", () => {
    expect(edged({ en: "by 5 Oct", ar: "بحلول 5 أكتوبر" }, " ", ".")).toEqual({ en: " by 5 Oct.", ar: " بحلول 5 أكتوبر." });
    expect(edged({ en: "x", ar: "س" }, { en: ", ", ar: "، " })).toEqual({ en: ", x", ar: "، س" });
  });
  it("tidies the message's own spaces, never a value's: a tariff line's \". . .\" and \" :\" stay as printed", () => {
    const line = { en: "Fruit of the genus Pimenta (sweet pepper) : crushed . . . etc", ar: "ثمار من جنس بيمنتا (فلفل حلو) : مجروشة . . .الخ" };
    expect(renderBi(msg("notice.applyRules.2", { note: { text: line } }))).toEqual({ en: `${line.en}.`, ar: `${line.ar}.` });
  });
  it("Arabic's \"for\" joins the name it comes before: لل before الـ, ل before a letter, لـ before Latin", () => {
    const opened = (importer: string) => renderBi(msg("audit.createShipment.openedFor", { id: { code: "SF-1" }, importer: { org: importer } }), { st }).ar;
    expect(opened("gorizont")).toBe("فتح الملف SF-1 للخليج للتجارة");
    expect(opened("ships")).toBe("فتح الملف SF-1 لسفن البحر");
    expect(opened("formosa")).toBe("فتح الملف SF-1 لـFormosa Pacific Container Line");
  });
});

describe("a notice said as messages", () => {
  const AT = "2026-11-10T09:00:00.000Z";
  let st: State;
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

  it("keeps its message and values, and reads from them for its reader: a word the catalogue corrects reads corrected on notices already sent", () => {
    const imp = { org: "gorizont", person: "p-sokolova" };
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["7323930000"], share: true, broker: "tpartner", payment: "advance", billKind: "swb" } as never) as string;
    COMMANDS.updateDates(st, imp, id, undefined, "2026-11-28T06:00:00.000Z");
    const n = st.notices.find((x) => x.title.en === `New dates · ${id}`)!;
    expect(n.say?.title?.id).toBe("dates.new.title");
    expect(n.say?.body).toMatchObject({ id: "dates.new.body", p: { by: { org: "gorizont" } } });
    // (as if the words it was first said in were wrong: the reader gets the catalogue's)
    n.body = { en: "stale", ar: "قديم" };
    const read = noticesFor(st, n.ws, n.org).find((x) => x.id === n.id)!;
    expect(read.body.en).toMatch(/^By .+: arrives 28 Nov$/);
    expect(read.body.ar).toMatch(/^من .+: الوصول 28 نوفمبر$/);
  });
  it("says a count as Arabic counts it: 11 documents, 100 documents", () => {
    const st0 = { orgs: { o: { short: { en: "Ningbo Kaida", ar: "Ningbo Kaida" } } }, docs: {} } as unknown as Pick<State, "orgs" | "docs">;
    const say = (n: number) => render(msg("check.issuers.sender", { org: { org: "o" }, n: { n } }), "ar", { st: st0 });
    expect([1, 2, 3, 11, 100].map(say)).toEqual(["Ningbo Kaida (مستند واحد)", "Ningbo Kaida (مستندان)", "Ningbo Kaida (3 مستندات)", "Ningbo Kaida (11 مستنداً)", "Ningbo Kaida (100 مستند)"]);
  });
});

describe("every count from the catalogue", () => {
  it("says each count in the form its number takes, in both cases", () => {
    const ar = (n: number, kase?: "of" | "obj") => countOf("document", n, kase).ar;
    expect([1, 2, 3, 10, 11, 99, 100, 101, 102, 111].map((n) => ar(n))).toEqual(["مستند واحد", "مستندان", "3 مستندات", "10 مستندات", "11 مستنداً", "99 مستنداً", "100 مستند", "101 مستند", "102 مستند", "111 مستنداً"]);
    expect([1, 2, 3].map((n) => ar(n, "obj"))).toEqual(["مستنداً واحداً", "مستندين", "3 مستندات"]);
    expect([1, 2, 3].map((n) => ar(n, "of"))).toEqual(["مستند واحد", "مستندين", "3 مستندات"]);
    expect([1, 2, 7].map((n) => countOf("day", n).en)).toEqual(["1 day", "2 days", "7 days"]);
    expect([2, 7, 30].map((n) => countOf("day", n).ar)).toEqual(["يومان", "7 أيام", "30 يوماً"]);
    expect(countOf("company", 12).en).toBe("12 companies");
  });
  it("has a message for every counted noun in each case", () => {
    for (const noun of COUNTED) for (const id of [`n.${noun}`, `n.${noun}.of`, `n.${noun}.obj`]) expect(MESSAGES, id).toHaveProperty([id]);
  });

  // One sentence, one entry (the owner, 18 November: "Why if it should be by now all part of a function"). The same
  // words with the same kinds of value were written under 243 keys, a sentence each time a screen needed it: their
  // Arabic drifted apart ("Send it" أرسلوه and أرسلوا المستند; "Ships" الشحن and تُشحن), a document's gender was fixed
  // by hand for each copy ("runs out" ينتهي for every document on the agency's in-force row), and one key's words served
  // two acts (an agency viewing a file "Opened" it, as its importer did creating it).
  it("says each sentence once: one entry for the same words with the same kinds of value", () => {
    /** the sentence, each value by its kind, not its name */
    const said = (e: MsgEntry) => e.en.replace(/\{(\w+)(?=[,}])/g, (_, n: string) => `{${e.p?.[n] ?? n}`);
    // (a count in Arabic's three cases is one noun, n.<noun>, .of and .obj; and the same English words that mean two
    // things, as their Arabic says: two values side by side, joined in Arabic by what they are to each other; "By" who
    // sent it and who has the step; a document "from" its seller and the importer's own; "Message" a party, and a
    // message to it; a tariff's lines and a table's)
    const TWO_MEANINGS = [
      ["lead.asksOf.2", "bank.adviceWords.2", "link.eblRegisterWords.1", "filePage.stepStatus.1"],
      ["notice.submitDocument.8", "filePage.guideBy.1"],
      ["lead.planOf.612", "lead.planOf.779"],
      ["lead.planOf.3", "talkWords.messageToWords.1"],
      ["n.tariffLine", "n.row"],
    ];
    const noun = (id: string) => id.replace(/\.(of|obj)$/, "");
    const by = new Map<string, string[]>();
    for (const [id, e] of entries) by.set(said(e), [...(by.get(said(e)) ?? []), id]);
    const twice = [...by.entries()].map(([s, ids]) => [s, [...new Set(ids.map((id) => (id.startsWith("n.") ? noun(id) : id)))]] as const)
      .filter(([, ids]) => ids.length > 1 && !TWO_MEANINGS.some((t) => ids.every((id) => t.includes(id))));
    expect(twice).toEqual([]);
  });

  // The same sentence where one copy is passed the company, the date or the document itself and another is passed it
  // already turned into words ("Present the documents to {bank}" with a bank by its name in the plan's line and in the
  // bank's card): one entry once every call passes the thing itself (WORDING-ARCHITECTURE W3). Each is listed until it
  // is folded, and leaves the list then; a new one fails.
  it("says a sentence passed a value in another form once too, but for the ones still listed to fold", () => {
    /** the sentence, each value blanked whatever its kind */
    const said = (e: MsgEntry) => e.en.replace(/\{(\w+)(?=[,}])/g, (_, n: string) => (e.p?.[n] ? "{" : `{${n}`));
    // (a join of values, "{a}: {b}", says nothing of its own; and the same words with two meanings: added by a company
    // for another, and a document for a file; sent by a party, and by a courier; a company cancelling a file, and the
    // day it was; a document sent, and a count sent; a field changed to a value, and a request to a buyer; a file, and
    // a day)
    const TWO_MEANINGS = [
      ["check.issuers.addedBy", "upload.docForFileWords.1"],
      ["row.fwdSent", "bank.setAtBankWords.5"],
      ["audit.closeFile.1", "fileWords.overviewWords.1"],
      ["wentAhead.sent", "bank.importerBankRow.1"],
      ["audit.fromPaper.change", "bank.sendAdviceWords.8"],
      ["notice.placeEbl.2", "bank.presentToBankWords.1"],
    ];
    const TO_FOLD = [
      ["row.brokerAsk.askSeller", "lead.planOf.brokerAsks.seller"],
      ["row.brokerAsk.answer", "lead.planOf.brokerAsks.answer"],
      ["notice.askFreight.1", "notice.askSupplier.1"],
      ["notice.submitDocument.3", "notice.submitDocument.6"],
      ["notice.submitDocument.8", "notice.addDocument.1", "filePage.guideBy.1"],
      ["notice.sendBlForCheck.2", "bank.callStatus.3", "goods.otherSuppliersWords.1"],
      ["notice.sendOriginals.1", "notice.sendSetOriginals.3"],
      ["notice.appointmentAsked.1", "requests.appointmentAskWords.1"],
      ["notice.brokerTurnedDown.1", "lead.planOf.70"],
      ["notice.askBroker.1", "requests.clearAskWords.1"],
      ["notice.declineShipment.1", "lead.planOf.683"],
      ["notice.tellIfFree.2", "lead.planOf.471"],
      ["notice.askDocuments.1", "notice.passOn.1", "lead.planOf.77", "lead.planOf.78"],
      ["lead.brokerWait.2", "checklist.checklistRowWords.4"],
      ["lead.asksOf.4", "lead.planOf.853"],
      ["lead.asksOf.8", "lead.planOf.792"],
      ["lead.asksOf.11", "lead.planOf.791"],
      ["lead.planOf.16", "link.linkClosedWords.2"],
      ["lead.planOf.53", "title.answerOrder.2", "plan.declined"],
      ["lead.planOf.56", "plan.declinedWait"],
      ["lead.planOf.59", "plan.removedWait"],
      ["lead.planOf.60", "plan.suspended"],
      ["lead.planOf.64", "plan.decides"],
      ["lead.planOf.57", "act.removeOrg.1", "plan.removed"],
      ["lead.planOf.68", "history.createShipment.2"],
      ["lead.planOf.80", "sheetWords.sheetWords.25"],
      ["lead.planOf.152", "lead.planOf.852"],
      ["lead.planOf.164", "lead.planOf.612", "lead.planOf.779"],
      ["lead.planOf.244", "bank.sendAdviceWords.2"],
      ["lead.planOf.255", "bank.sendOriginalsWords.3"],
      ["lead.planOf.258", "bank.sendOriginalsWords.2"],
      ["lead.planOf.266", "lead.planOf.505"],
      ["lead.planOf.281", "bank.setAtBankWords.4"],
      ["lead.planOf.333", "bank.collectionStepsWords.25"],
      ["lead.planOf.358", "bank.sendAdviceWords.4"],
      ["lead.planOf.453", "lead.planOf.809"],
      ["lead.planOf.567", "fileWords.originalsBackWords.1"],
      ["lead.planOf.592", "lead.planOf.624", "lead.planOf.628", "plan.turnedDown"],
      ["lead.planOf.629", "plan.turnedDownBooking"],
      ["lead.planOf.288", "plan.unpaid.instructed"],
      ["lead.planOf.724", "checklist.checklistRowWords.11", "plan.bl.changes"],
      ["lead.planOf.600", "engine.originWaitWords.2"],
      ["lead.planOf.670", "bank.sendAdviceWords.7"],
      ["lead.planOf.692", "blWords.blStartWords.1"],
      ["lead.planOf.785", "sheetWords.sheetWords.19", "lead.planOf.838"],
      ["lead.planOf.802", "sheetWords.sheetWords.24"],
      ["history.instructBankOnGoods.1", "history.instructCollection.1"],
      ["history.answerSurrender.1", "history.surrenderAnswered.accepted"],
      ["history.askSurrender.1", "ebl.eblStepWords.11"],
      ["audit.decideAlert.3", "audit.suspendOrg.suspended"],
      ["history.passOn.1", "history.financingAsked.bank"],
      ["history.recordGuarantee.named", "history.recordGuarantee.unnamed"],
      ["title.submitDocument.submitted", "act.answerWith.1"],
      ["bank.goodsAtBankWords.4", "fileWords.toParties"],
      ["bank.collectionStepsWords.9", "regulation.triggerText.2", "act.askBroker.2"],
      ["bank.presentationAnswerWords.5", "ebl.eblHolderWords.14"],
      ["bank.presentSetWords.9", "bank.presentSetWords.10"],
      ["engine.termsCheck.2", "engine.originCheck.2"],
      ["watch.removeCountryWords.1", "watch.removeCodeWords.1"],
      ["guide.guideItemLine.4", "broker.dueWords.1"],
    ];
    const bare = (en: string) => { let t = en; for (let i = 0; i < 4; i++) t = t.replace(/\{[^{}]*\}/g, ""); return !/[A-Za-z]/.test(t); };
    const by = new Map<string, string[]>();
    for (const [id, e] of entries) by.set(said(e), [...(by.get(said(e)) ?? []), id]);
    const groups = [...by.entries()].filter(([s, ids]) => ids.length > 1 && !ids.every((id) => id.startsWith("n.")) && !bare(s)).map(([, ids]) => ids);
    const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
    const known = [...TWO_MEANINGS, ...TO_FOLD];
    const NAMED = [["lead.asksOf.2", "bank.adviceWords.2", "link.eblRegisterWords.1", "filePage.stepStatus.1"], ["notice.submitDocument.8", "filePage.guideBy.1"], ["lead.planOf.612", "lead.planOf.779"], ["lead.planOf.3", "talkWords.messageToWords.1"], ["n.tariffLine", "n.row"]];
    expect(groups.filter((g) => !known.some((k) => same(g, k)) && !NAMED.some((t) => g.every((id) => t.includes(id))))).toEqual([]);
    // (one folded leaves the list)
    expect(TO_FOLD.filter((k) => !groups.some((g) => same(g, k)))).toEqual([]);
  });
});
