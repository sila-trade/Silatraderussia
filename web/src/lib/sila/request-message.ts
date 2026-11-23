import { countOf } from "./msg";
import { lowerFirst, inLangOf, ruOf, lowerFirstRu } from "../i18n";
import { fmtDate } from "../format";
import { langOfCountry } from "./countries";
import { DOC_GROUPS } from "./catalog";
import { dueOf, isOpen, ruleNote } from "./engine";
import { blPreference, sheetTo } from "./guide";
import type { ChecklistItem, Request, Shipment, State } from "./types";
import { partAr } from "./parties";
import { fileTitle } from "./titles";

/**
 * The request as one message the importer can paste or e-mail: exactly the documents this shipment needs from that
 * party, what each must show and who stamps it, when it is due, and the link to upload them. The documents come back
 * only through the link.
 */
const CARRIAGE: readonly string[] = [...DOC_GROUPS.sea, ...DOC_GROUPS.air, ...DOC_GROUPS.road];

export function requestMessage(st: State, s: Shipment, r: Request, url: string) {
  const to = st.orgs[r.to], from = st.orgs[r.from];
  const lang = langOfCountry(to?.country);
  const tx = (en: string, ar: string, ru?: string) => (lang === "ar" ? ar : lang === "ru" && ru !== undefined ? ru : en);
  // signed by a person Sila knows by name, or by the company alone
  const sender = Object.values(st.people).find((p) => p.org === r.from && !p.left && p.admin && !p.unnamed);
  const items = r.keys.map((k) => s.checklist.find((i) => i.key === k)).filter((i): i is ChecklistItem => !!i && isOpen(i));
  const lines = items.map((it, n) => {
    const g = sheetTo(st, s, it.type, r.to), rule = st.rules.find((x) => x.id === it.rule);
    const when = it.type === "DO" ? tx("when the goods arrive", "عند وصول البضاعة", "по прибытии товаров") : CARRIAGE.includes(it.type) ? tx("once the goods are loaded", "بعد تحميل البضاعة", "после погрузки товаров") : dueOf(it) ? tx(`due ${fmtDate(dueOf(it), "en")}`, `الموعد ${fmtDate(dueOf(it), "ar")}`, `срок ${fmtDate(dueOf(it), "ru")}`) : tx("before the goods ship", "قبل شحن البضاعة", "до отгрузки товаров");
    const shows = g?.shows?.length ? `${tx("Must show", "يجب أن يتضمن", "Должен содержать")}: ${g.shows.map((x) => x[lang]).join(tx(", ", "، ", ", "))}.` : rule ? ruleNote(rule, s, st)[lang] : "";
    return [`${n + 1}. ${it.label[lang]} (${when})`, shows && `   ${shows}`, g?.who && `   ${g.who[lang]}`].filter(Boolean).join("\n");
  });
  const titled = (x: { en: string; ar: string; ru?: string }) => { const t = fileTitle(s, x); return tx(t.en, t.ar, ruOf(t)); };
  const subject = titled({ en: `Documents for ${s.goods.en}`, ar: `مستندات ${s.goods.ar}`, ru: `Документы: ${ruOf(s.goods)}` });
  // a bank: the credit to issue against what is shared with it, or the documents shared, at the link (never customs'
  // checklist, nor Sila's checks)
  if (to?.kind === "bank") {
    const credit = items.some((i) => i.type === "LC");
    return { subject: credit ? titled({ en: `Letter of credit for ${s.goods.en}`, ar: `الاعتماد المستندي لشحنة ${s.goods.ar}`, ru: `Аккредитив: ${ruOf(s.goods)}` }) : subject, email: to.email ?? "", body: [
      tx(`Dear ${to.short.en},`, `السادة ${to.short.ar}،`, `${ruOf(to.short)}, здравствуйте!`),
      "",
      credit
        ? tx(`Please issue the letter of credit ${from?.short.en ?? ""} applied for, for ${lowerFirst(s.goods.en)} (file ${s.id}), and upload it at this secure link, where the proforma invoice it is applied for with is shared with you:`, `يرجى إصدار الاعتماد المستندي الذي طلبه ${partAr(s, r.from, from?.kind)} ${from?.short.ar ?? ""} لشحنة ${s.goods.ar} (الملف ${s.id})، ورفعه عبر هذا الرابط الآمن، حيث الفاتورة المبدئية المرفقة بالطلب:`, `Просим открыть аккредитив, о котором подала заявление ${from ? ruOf(from.short) : ""}, на ${lowerFirstRu(ruOf(s.goods))} (досье ${s.id}) и загрузить его по этой защищенной ссылке, где вам открыта проформа-инвойс, по которой подано заявление:`)
        : tx(`${from?.short.en ?? ""} shares the documents for ${lowerFirst(s.goods.en)} (file ${s.id}) with you at this secure link:`, `يشارككم ${partAr(s, r.from, from?.kind)} ${from?.short.ar ?? ""} مستندات شحنة ${s.goods.ar} (الملف ${s.id}) عبر هذا الرابط الآمن:`, `${from ? ruOf(from.short) : ""} открывает вам документы на ${lowerFirstRu(ruOf(s.goods))} (досье ${s.id}) по этой защищенной ссылке:`),
      url,
      "",
      tx("Kind regards,", "مع التحية،", "С уважением,"),
      ...(sender ? [sender.name[lang]] : []),
      from?.name[lang] ?? "",
    ].join("\n") };
  }
  const body = [
    tx(`Dear ${to?.short.en ?? ""},`, `السادة ${to?.short.ar ?? ""}،`, `${to ? ruOf(to.short) : ""}, здравствуйте!`),
    "",
    tx(`${from?.short.en ?? ""} needs these documents from you for ${lowerFirst(s.goods.en)} (file ${s.id}):`, `يحتاج ${partAr(s, r.from, from?.kind)} ${from?.short.ar ?? ""} منكم المستندات التالية لشحنة ${s.goods.ar} (الملف ${s.id}):`, `${from ? ruOf(from.short) : ""} просит вас представить эти документы на ${lowerFirstRu(ruOf(s.goods))} (досье ${s.id}):`),
    "",
    ...lines,
    "",
    ...(items.some((i) => i.type === "BL") && blPreference(s) ? [blPreference(s)![lang], ""] : []),
    tx("Please upload each one at this secure link; no account is needed:", "يرجى رفع كل مستند عبر هذا الرابط الآمن، دون الحاجة إلى حساب:", "Загрузите каждый по этой защищенной ссылке; учетная запись не нужна:"),
    url,
    "",
    tx("Kind regards,", "مع التحية،", "С уважением,"),
    ...(sender ? [sender.name[lang]] : []),
    from?.name[lang] ?? "",
  ].join("\n");
  return { subject, body, email: to?.email ?? "" };
}

/**
 * The request as a short message (shared from the device, wherever the parties already talk): who asks, for what shipment,
 * how many documents and by when, and the link. The documents still come back only through the link.
 */
export function requestChat(st: State, s: Shipment, r: Request, url: string) {
  const to = st.orgs[r.to], from = st.orgs[r.from];
  const lang = langOfCountry(to?.country);
  const tx = (en: string, ar: string, ru?: string) => (lang === "ar" ? ar : lang === "ru" && ru !== undefined ? ru : en);
  const items = r.keys.map((k) => s.checklist.find((i) => i.key === k)).filter((i): i is ChecklistItem => !!i && isOpen(i));
  const due = items.map((i) => dueOf(i)).filter((x): x is string => !!x).sort()[0];
  const what = items.length === 1 ? inLangOf(items[0].label, lang) : inLangOf(countOf("document", items.length), lang);
  // nothing asked of it (a bank the importer shares documents with): the link is to see them
  if (!items.length) return [
    tx(`Hello ${to?.short.en ?? ""}, ${from?.short.en ?? ""} shared the documents for ${lowerFirst(s.goods.en)} (shipment ${s.id}) with you:`,
      `مرحباً ${to?.short.ar ?? ""}، شارك ${partAr(s, r.from, from?.kind)} ${from?.short.ar ?? ""} معكم مستندات شحنة ${s.goods.ar} (${s.id}):`, `Здравствуйте${to ? `, ${ruOf(to.short)}` : ""}! ${from ? ruOf(from.short) : ""} открыла вам документы на ${lowerFirstRu(ruOf(s.goods))} (поставка ${s.id}):`),
    url,
  ].join("\n");
  return [
    tx(`Hello ${to?.short.en ?? ""}, ${from?.short.en ?? ""} needs the ${items.length === 1 ? lowerFirst(what) : what} for ${lowerFirst(s.goods.en)} (shipment ${s.id})${due ? `, by ${fmtDate(due, "en")}` : ""}.`,
      `مرحباً ${to?.short.ar ?? ""}، يحتاج ${partAr(s, r.from, from?.kind)} ${from?.short.ar ?? ""} ${what} لشحنة ${s.goods.ar} (${s.id})${due ? `، قبل ${fmtDate(due, "ar")}` : ""}.`, `Здравствуйте, ${to ? ruOf(to.short) : ""}! ${from ? ruOf(from.short) : ""} нужны документы (${what}) по товарам «${ruOf(s.goods)}» (поставка ${s.id})${due ? ` до ${fmtDate(due, "ru")}` : ""}.`),
    items.length === 1 ? tx("Upload it from this link, no account needed:", "ارفعوه من هذا الرابط دون الحاجة إلى حساب:", "Загрузите его по этой ссылке, учетная запись не нужна:") : tx("Upload them from this link, no account needed:", "ارفعوها من هذا الرابط دون الحاجة إلى حساب:", "Загрузите их по этой ссылке, учетная запись не нужна:"),
    url,
  ].join("\n");
}

/**
 * An invitation to register, as the inviter sends it themselves in a chat: who invites them, as what, and the link.
 * The same one-time link Sila e-mails them.
 */
export function inviteChat(st: State, from: string, to: string, url: string) {
  const o = st.orgs[to], by = st.orgs[from];
  const lang = langOfCountry(o?.country);
  const tx = (en: string, ar: string, ru?: string) => (lang === "ar" ? ar : lang === "ru" && ru !== undefined ? ru : en);
  // a brokerage invited by its e-mail alone goes by it until it registers: greeted without a name
  const hi = o && o.name.en !== o.email ? { en: `Hello ${o.short.en},`, ar: `مرحباً ${o.short.ar}،`, ru: `Здравствуйте, ${ruOf(o.short)}!` } : { en: "Hello,", ar: "مرحباً،", ru: "Здравствуйте!" };
  return [
    o?.kind === "broker" && st.mandates.some((m) => m.importer === from && m.broker === to && m.state === "requested")
      ? tx(`${hi.en} ${by?.short.en ?? ""} has appointed you as its customs broker on Sila. Register from this link to accept:`, `${hi.ar} فوّضكم المستورد ${by?.short.ar ?? ""} مخلّصاً جمركياً له في صلة. سجّلوا من هذا الرابط لقبول التفويض:`, `${ruOf(hi)} ${by ? ruOf(by.short) : ""} назначила вас своим таможенным представителем в Sila. Зарегистрируйтесь по этой ссылке, чтобы принять назначение:`)
      : o?.kind === "broker"
      ? tx(`${hi.en} ${by?.short.en ?? ""} invites you to Sila as its customs broker. Register from this link:`, `${hi.ar} يدعوكم المستورد ${by?.short.ar ?? ""} إلى صلة مخلّصاً جمركياً له. سجّلوا من هذا الرابط:`, `${ruOf(hi)} ${by ? ruOf(by.short) : ""} приглашает вас в Sila как своего таможенного представителя. Зарегистрируйтесь по этой ссылке:`)
      : tx(`Hello ${o?.short.en ?? ""}, ${by?.short.en ?? ""} invites you to Sila to appoint it as your customs broker. Register from this link:`, `مرحباً ${o?.short.ar ?? ""}، يدعوكم ${by?.short.ar ?? ""} إلى صلة لتفويضه مخلّصاً جمركياً لكم. سجّلوا من هذا الرابط:`, `Здравствуйте${o ? `, ${ruOf(o.short)}` : ""}! ${by ? ruOf(by.short) : ""} приглашает вас в Sila, чтобы вы назначили ее своим таможенным представителем. Зарегистрируйтесь по этой ссылке:`),
    url,
  ].join("\n");
}
