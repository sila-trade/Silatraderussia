import { describe, expect, it } from "vitest";
import { TEMPLATES, type Template } from "../src/mail/templates";
import { addressedAs } from "@core/mail";

// Every account e-mail Sila sends, in both languages, its reader's first (Russian first unless they chose English;
// countries.ts langOfCountry): its subject in each, the one link where it has one, and nothing left unfilled (the gap
// audit of 7 November: six of them no test had rendered).

const org = { en: "Gorizont Trade LLC" };
const by = { en: "Elena Sokolova" };
const URL = "https://sila-trading.com/x/?t=abc123";
const SAMPLE: Record<Template, Record<string, unknown>> = {
  verify: { url: URL, name: "Irina" }, reset: { url: URL }, invite: { url: URL, org, by }, claim: { url: URL, org },
  joinConfirm: { url: URL, org }, joinInvite: { url: URL, org, by }, joinRefused: { org },
  signCode: { code: "481 205", what: { en: "the invoice NB-INV-1" }, org },
  emailChange: { url: URL, name: "Irina" }, emailChanged: { to: "new@gorizont.example", url: URL },
  registerExisting: { signIn: URL }, passwordChanged: {}, mfaChanged: { on: true },
  retention: { file: "SF-26-0353", closed: "2021-11-13", on: "2026-11-13", url: URL }, heldHour: { n: 21, max: 30, url: URL },
};

describe("the account e-mails", () => {
  for (const name of Object.keys(TEMPLATES) as Template[]) for (const lang of ["ru", "en"] as const) {
    it(`${name}, read in ${lang === "ru" ? "Russian" : "English"} first`, () => {
      const r = (TEMPLATES[name] as (d: unknown, l: "en" | "ru") => { subject: string; text: string; html: string })(SAMPLE[name], lang);
      for (const x of [r.subject, r.text, r.html]) expect(x).not.toMatch(/undefined|\[object|NaN|\$\{/);
      // both languages, the reader's first
      const [first, second] = r.subject.split(" · ");
      expect(/[А-яЁё]/.test(first)).toBe(lang === "ru");
      expect(/[А-яЁё]/.test(second)).toBe(lang === "en");
      const [top, bottom] = r.text.split("— — —");
      expect(/[А-яЁё]/.test(top)).toBe(lang === "ru");
      expect(/[А-яЁё]/.test(bottom)).toBe(lang === "en");
      if ("url" in SAMPLE[name] || "signIn" in SAMPLE[name]) expect(r.text).toContain(URL);
    });
  }
  // (manual run 4, M39: the account e-mail a request link sends told a shipping line that its "buyers" send it
  // shipments; an account e-mail goes to a company of any kind, so none names who the company's partners are)
  it("names no partner role, as any kind of company receives it", () => {
    for (const name of Object.keys(TEMPLATES) as Template[]) for (const lang of ["ru", "en"] as const) {
      const r = (TEMPLATES[name] as (d: unknown, l: "en" | "ru") => { text: string })(SAMPLE[name], lang);
      expect(r.text, name).not.toMatch(/\byour (?:buyers?|suppliers?|customers?|clients?)\b|ваш(?:и|их|им) (?:покупател|поставщик|клиент)/);
    }
  });
  it("covers every template Sila has", () => {
    expect(Object.keys(SAMPLE).sort()).toEqual(Object.keys(TEMPLATES).sort());
  });
  // (found by hand, 7 November: the take-back's password e-mail said it could be ignored, and the changed-address e-mail
  // gave two different instructions for "if this wasn't you")
  it("after the account is taken back, the password e-mail says to set one now, never to ignore it", () => {
    const said = { ru: [/Задайте новый пароль сейчас: тот, кто изменил ваш адрес, может знать старый/, /проигнорируйте это письмо/], en: [/Set a new password now: whoever changed your address may know the old one/, /ignore this e-mail/] };
    for (const lang of ["ru", "en"] as const) {
      const r = TEMPLATES.reset({ url: URL, back: true }, lang), [now, ignore] = said[lang];
      expect(r.text).toMatch(now);
      expect(r.text).not.toMatch(ignore);
      expect(TEMPLATES.reset({ url: URL }, lang).text).toMatch(ignore);
    }
  });
  it("the changed-address e-mail gives one instruction for when it wasn't them", () => {
    const r = TEMPLATES.emailChanged({ to: "new@gorizont.example", url: URL }, "en");
    expect(r.text.split("— — —")[0].match(/If this wasn't you/g)).toHaveLength(1);
    expect(TEMPLATES.emailChanged({ to: "new@gorizont.example", url: URL }, "ru").text.split("— — —")[0].match(/Если это были не вы/g)).toHaveLength(1);
    expect(TEMPLATES.emailChanged({ to: "new@gorizont.example" }, "en").text).toMatch(/reset your password now and contact Sila/);
  });
});

describe("a workflow e-mail's greeting", () => {
  it("greets a company Sila knows only by its e-mail without a blank name", async () => {
    // (the broker invited by e-mail on a first-time run read "مرحباً ،", 7 November; outbox.ts names it { en: "there" })
    const { workflowMail } = await import("../src/mail/templates");
    const mail = (lang: "ru" | "en") => workflowMail({ kind: "invite_broker", subject: { en: "Mytishchi Home Supplies has appointed you" }, url: "https://sila-trading.com/register/?t=x", to: { en: "there", ru: "" }, link: false }, lang);
    expect(mail("ru").text).toContain("Здравствуйте!");
    expect(mail("ru").text.split("— — —")[0]).not.toMatch(/Здравствуйте,\s*[!,]|there/);
    expect(mail("en").text).toContain("Hello there,");
  });
});

describe("the signing code e-mail", () => {
  it("speaks to whoever signs on a link, not only a bank", () => {
    // (a supplier read "If no one at your bank is signing", 7 November)
    const m = TEMPLATES.signCode({ code: "123456", org: { en: "Ningbo Brightway Housewares Co., Ltd." } }, "en");
    expect(JSON.stringify(m)).not.toMatch(/your bank|بنككم/);
    expect(JSON.stringify(m)).toMatch(/at your company/);
  });
});

describe("an e-mail with a link", () => {
  it("says what Sila is and that no account is needed, to a party that may never have heard of it", async () => {
    // (a supplier abroad's first e-mail was a link from an unknown platform, 7 November)
    const { workflowMail } = await import("../src/mail/templates");
    const m = workflowMail({ kind: "order", subject: { en: "Mytishchi Home Supplies sends you an order" }, url: "https://sila-trading.com/request/?t=x", to: { en: "Shenzhen Brightcool Appliances Co., Ltd." }, link: true }, "en");
    expect(m.text).toMatch(/Sila is the platform this shipment's documents are handled on, and you need no account/);
    const ru = workflowMail({ kind: "order", subject: { en: "Mytishchi Home Supplies sends you an order" }, url: "https://sila-trading.com/request/?t=x", to: { en: "Shenzhen Brightcool Appliances Co., Ltd." }, link: true }, "ru");
    expect(ru.text).toMatch(/Sila — платформа, на которой ведутся документы этой поставки; учетная запись вам не нужна/);
  });
  it("to a party that has an account, or that an eBL passes through, never says no account is needed (run F, 10 November)", async () => {
    const { workflowMail } = await import("../src/mail/templates");
    const { worksWithoutAccount } = await import("@core/policy");
    const m = workflowMail({ kind: "order", subject: { en: "Your company is verified on Sila" }, url: "https://sila-trading.com/request/?t=x", to: { en: "Ningbo Kaida Kitchenware Co., Ltd." }, link: true, account: true }, "en");
    expect(m.text).toMatch(/Sila is the platform this shipment's documents are handled on\. This link is for Ningbo Kaida/);
    expect(m.text).not.toMatch(/no account|لا تحتاجون إلى حساب/);
    // who needs one: a company with an account; a party the file's eBL passes through; not a supplier on a paper bill
    const s = { mode: "sea", billKind: "ebl", exporter: "sup", importer: "imp", checklist: [], docs: [] } as never;
    expect(worksWithoutAccount({ id: "sup", member: true }, s)).toBe(false);
    expect(worksWithoutAccount({ id: "sup", member: false }, s)).toBe(false);
    expect(worksWithoutAccount({ id: "sup", member: false }, { ...(s as object), billKind: "paper" } as never)).toBe(true);
  });
});

describe("what the reader is asked, said once", () => {
  it("leaves the ask out where the event's own line says it already, and keeps it where it doesn't (W3)", async () => {
    // (the supplier's "paid against your proforma invoice" said "Confirm in Sila once the money reaches your account"
    // in its line and again as its ask, 7 November)
    const { workflowMail } = await import("../src/mail/templates");
    const at = (body?: { en: string; }) => workflowMail({ kind: "paid", subject: { en: "Mytishchi Home Supplies paid against your proforma invoice" }, body,
      url: "https://sila-trading.com/request/?t=x", to: { en: "Shenzhen Brightcool Appliances Co., Ltd." }, link: true }, "en");
    const said = at({ en: "Its bank's transfer confirmation STB-MT103-26-1160 is on the file. Confirm in Sila once the money reaches your account: you are then asked for your shipping documents." });
    // (in the reader's half: the line given here has no Russian, so the Russian half repeats it in English)
    for (const x of [said.text, said.html]) expect(x.split(/— — —|<hr /)[0].match(/Confirm in Sila once the money reaches your account/g)).toHaveLength(1);
    // a line that says only what happened keeps the ask beside it
    const bare = at({ en: "Its bank's transfer confirmation STB-MT103-26-1160 is on the file." });
    expect(bare.text.split("— — —")[0].match(/Confirm in Sila once the money reaches your account/g)).toHaveLength(1);
    expect(bare.text).toMatch(/Confirm the payment: https:/);
  });
});


describe("an e-mail about a file says the file's reference once (manual run 3, D624)", () => {
  it("the heading line leaves out the reference the box under it opens with", async () => {
    const { workflowMail } = await import("../src/mail/templates");
    const m = workflowMail({ kind: "order", subject: { en: "Gorizont Trade sends you an order · SF-26-01002" },
      url: "https://sila-trading.com/request/?t=x", to: { en: "Al Batinah Fresh Produce LLC" }, link: true,
      file: { id: "SF-26-01002", goods: { en: "Tomatoes, fresh or chilled" } } }, "en");
    for (const half of m.text.split("— — —")) expect(half.match(/SF-26-01002/g)?.length).toBe(1);
    expect(m.text).toContain("Gorizont Trade sends you an order\nFile: SF-26-01002");
    expect(m.news).toMatch(/^Gorizont Trade sends you an order · /);
  });
});

// (manual run 4, M53: a single shipment's clearance ask listed "Shipment SF-26-01003: Routers… from …" under its own
// File and Goods; a line that opens on the file the e-mail's box names is the box again)
describe("a workflow e-mail lists no line that repeats its file", () => {
  it("drops a line opening on the box's file and keeps the others", async () => {
    const { workflowMail } = await import("../src/mail/templates");
    const file = { id: "SF-26-01003", goods: { en: "Routers" } } as never;
    const r = workflowMail({ kind: "appointment_asked", subject: { en: "Gorizont Trade asks you to clear shipment SF-26-01003" },
      lines: [{ en: "Shipment SF-26-01003: Routers from Hsinchu NetLink" }, { en: "Commercial invoice" }],
      url: "https://sila-trading.com/x", to: { en: "Dmitry" }, link: false, file }, "en");
    expect(r.text).not.toMatch(/- Shipment SF-26-01003/);
    expect(r.text).toMatch(/- Commercial invoice/);
    expect(r.text.match(/SF-26-01003/g)!.length).toBeLessThanOrEqual(4);
  });
});

describe("a person is greeted as Russian business letters do", () => {
  it("by first name and patronymic; a company's or a foreign name as it is", () => {
    expect(addressedAs("Смирнова Анна Викторовна")).toBe("Анна Викторовна");
    expect(addressedAs("Орлов Алексей Ильич")).toBe("Алексей Ильич");
    expect(addressedAs("ООО «Импорт Аудит Один»")).toBe("ООО «Импорт Аудит Один»");
    expect(addressedAs("Chen Wei")).toBe("Chen Wei");
  });
});
