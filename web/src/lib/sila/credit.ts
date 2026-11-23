import { msg, renderBi, fragment } from "./msg";
import { fmtAmount, fmtDate, fmtNum, fmtPrice } from "../format";
import { type Bi, listIn, lowerFirst, unitIn, ruOf } from "../i18n";
import { COUNTRY, docOn, POSTS, CARRIAGE_TYPES, travelsBy } from "./catalog";
import { creditCallsFor, docOf, paperOf } from "./engine";
import { incotermOf, termsOf } from "./incoterms";
import type { DocType, Shipment, State } from "./types";
import { financingKind } from "./money";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
/** The transport documents a credit calls for, one per mode. */
const TRANSPORT: DocType[] = CARRIAGE_TYPES;

/** The file's delivery terms: the pro-forma invoice's, else the file's. */
const termOf = (st: Pick<State, "docs">, s: Shipment) => docOf(st, s, "PROFORMA")?.incoterm?.trim() || s.incoterm;

export type CreditRow = { k: Bi; v: Bi };

/**
 * The credit the importer asks its bank for, as the file states it: what the importer writes on the bank's own
 * application form and the bank keys into its system. From the supplier's pro-forma invoice, the importer's papers and
 * the file; nothing Sila doesn't hold. The application itself stays the bank's form.
 */
export function creditDetails(st: Pick<State, "docs" | "orgs" | "papers">, s: Shipment): CreditRow[] {
  const pf = docOf(st, s, "PROFORMA");
  const imp = st.orgs[s.importer], exp = st.orgs[s.exporter];
  const il = paperOf(st, s.importer, "IL");
  const cur = (pf?.currency ?? s.currency ?? "").trim().toUpperCase();
  const n = (x: number) => b(fmtNum(x, "en"), fmtNum(x, "ar"), fmtNum(x, "ru"));
  const amount = (x: number) => b(fmtAmount(x, cur, "en"), fmtAmount(x, cur, "ar"), fmtAmount(x, cur, "ru")), price = (x: number) => b(fmtPrice(x, cur, "en"), fmtPrice(x, cur, "ar"), fmtPrice(x, cur, "ru"));
  const country = (c?: string) => (c ? COUNTRY[c] ?? b(c, c) : undefined);
  const rows: (CreditRow | undefined)[] = [];
  // the registration number as entered, with or without its "CR" or "ОГРН"; the taxpayer number the bank knows it by
  const cr = imp?.ids.cr?.replace(/^\s*(CR|ОГРН)[\s.:-]*/i, ""), inn = imp?.ids.customsCode?.replace(/^\s*ИНН[\s.:-]*/i, "");
  if (imp) rows.push({ k: b("Applicant", "طالب الاعتماد", "Приказодатель"), v: b([imp.name.en, cr && `OGRN ${cr}`, inn && `INN ${inn}`, il?.number && `import licence ${il.number}${il.validUntil ? ` (valid until ${fmtDate(il.validUntil, "en")})` : ""}`].filter(Boolean).join(" · "),
    [imp.name.ar, cr && `سجل تجاري ${cr}`, il?.number && `رخصة استيراد ${il.number}${il.validUntil ? ` (سارية حتى ${fmtDate(il.validUntil, "ar")})` : ""}`].filter(Boolean).join(" · "),
    [imp.name.ru ?? imp.name.en, cr && `ОГРН ${cr}`, inn && `ИНН ${inn}`, il?.number && `лицензия на импорт ${il.number}${il.validUntil ? ` (действует до ${fmtDate(il.validUntil, "ru")})` : ""}`].filter(Boolean).join(" · ")) });
  // the country once, where the city as entered already names it
  const place = (l: "en" | "ar" | "ru") => { const c = exp?.city?.[l], k = country(exp?.country)?.[l]; return [c, k && !(c ?? "").includes(k) ? k : undefined]; };
  if (exp) rows.push({ k: b("Beneficiary", "المستفيد", "Бенефициар"), v: b(listIn([exp.name.en, ...place("en")].filter(Boolean), "en", { and: false }), listIn([exp.name.ar, ...place("ar")].filter(Boolean), "ar", { and: false }), listIn([ruOf(exp.name), ...place("ru")].filter(Boolean), "ru", { and: false })) });
  // the beneficiary's bank, as its pro-forma states it: the bank the credit is advised to it through, and paid to
  if (pf?.payBank?.trim()) {
    const parts = (l: "en" | "ar" | "ru") => [pf.payBank!.trim(), pf.payBic?.trim() && `SWIFT ${pf.payBic.trim().toUpperCase()}`, pf.payAccount?.trim() && `${l === "en" ? "account" : "الحساب"} ${pf.payAccount.trim()}`].filter(Boolean).join(" · ");
    rows.push({ k: b("Beneficiary's bank (advising bank)", "بنك المستفيد (البنك المبلِّغ)", "Банк бенефициара (авизующий банк)"), v: b(parts("en"), parts("ar"), parts("ru")) });
  }
  if (pf?.total !== undefined) rows.push({ k: b("Amount", "المبلغ", "Сумма"), v: b(`${cur} ${amount(pf.total).en}, as the proforma invoice ${pf.number} states`, `${cur} ${amount(pf.total).ar}، كما في الفاتورة المبدئية ${pf.number}`, `${cur} ${ruOf(amount(pf.total))}, как указано в проформе-инвойсе ${pf.number}`) });
  // the goods as the proforma offers them; their codes and origin as the file has them (the proforma asks neither)
  (pf?.lines ?? []).forEach((l, i) => {
    const hs = l.hs || s.lines[i]?.hs, o = country(l.origin || s.lines[i]?.origin || s.origin.country);
    rows.push({ k: b("Goods", "البضاعة", "Товары"), v: b(`${l.desc.en}${hs ? ` · HS ${hs}` : ""} · ${n(l.qty).en} ${l.unit} at ${cur} ${price(l.unitPrice).en}${o ? ` · origin ${o.en}` : ""}`,
      `${l.desc.ar}${hs ? ` · رمز ${hs}` : ""} · ${n(l.qty).ar} ${unitIn(l.unit, "ar")} بسعر ${cur} ${price(l.unitPrice).ar}${o ? ` · المنشأ ${o.ar}` : ""}`, `${ruOf(l.desc)}${hs ? ` · ТН ВЭД ${hs}` : ""} · ${ruOf(n(l.qty))} ${l.unit} по ${cur} ${ruOf(price(l.unitPrice))}${o ? ` · происхождение ${ruOf(o)}` : ""}`) });
  });
  const term = termOf(st, s);
  if (term) rows.push({ k: b("Delivery terms", "شرط التسليم", "Условия поставки"), v: fragment(msg("credit.creditDetails.2", { term: { code: `${term}` } })) });
  const from = country(s.origin.from ?? s.origin.country), to = POSTS[s.post]?.name;
  // with the day the goods are planned to leave: the latest shipment date the applicant gives falls on or after it
  rows.push({ k: b("Shipment", "الشحن", "Отгрузка"), v: fragment(msg("credit.creditDetails.3", { travelsBy: { text: travelsBy(s) }, from: { text: from ?? { en: "", ar: "", ru: "" } }, to: { text: to ?? { en: "", ar: "", ru: "" } }, etd: { date: s.etd }, to2: { key: to ? "yes" : "no" }, from2: { key: from ? "yes" : "no" } })) });
  // the insurance, where the credit carries no insurance document: the applicant's own cover, or the seller's risk to
  // the destination under the D rules
  const t = termsOf(term);
  if (t?.insures !== "seller") rows.push({ k: b("Insurance", "التأمين", "Страхование"), v: t?.transitRisk === "seller"
    ? b("None in the credit: the beneficiary carries the risk to the destination", "لا تأمين في الاعتماد: يتحمّل المستفيد المخاطر حتى الوجهة", "В аккредитиве нет: риск до места назначения несет бенефициар")
    // the applicant insures, the bank asking for the policy in its favour (the goods are its security); under Murabaha the
    // goods are the bank's while it owns them, insured for it (AAOIFI SS 8, 3/2/6–3/2/7; the owner, 3 November)
    : (() => {
      const who = b(imp?.short.en ?? "the applicant", imp?.short.ar ?? "طالب الاعتماد", (imp ? ruOf(imp.short) : "приказодатель")), bk = s.bank ? st.orgs[s.bank]?.short : undefined;
      if (financingKind(s) === "murabaha") return bk
        ? renderBi(msg("credit.creditDetails.4", { who: { text: who }, bk: { text: bk } }))
        : renderBi(msg("credit.creditDetails.5", { who: { text: who } }));
      return bk ? renderBi(msg("credit.creditDetails.6", { who: { text: who }, bk: { text: bk } }))
        : renderBi(msg("credit.creditDetails.7", { who: { text: who } }));
    })() });
  // what the credit usually calls for from the beneficiary, presented after shipment (the applicant ticks them on its
  // bank's form), each with its term: the transport document made out to the issuing bank, which so holds the goods
  // until paid; under CIF or CIP the insurance certificate for 110% (UCP 600, Art. 28). Not what the bank needs now.
  const bank = s.bank ? st.orgs[s.bank]?.short : undefined;
  const bill = s.mode === "sea" && s.billKind !== "swb";
  const rule = incotermOf(term).rule;
  const call = (d: DocType, i: number): Bi => {
    const name = b(i ? lowerFirst(docOn(s, d).en) : docOn(s, d).en, docOn(s, d).ar, i ? lowerFirst(ruOf(docOn(s, d))) : ruOf(docOn(s, d)));
    // a bill to the issuing bank's order, as practice words it: its freight marking from who pays the carriage under the
    // delivery terms (C and D rules: prepaid; E and F: collect), and the applicant as the party the carrier notifies
    // (ISBP 821 E25-E26; B1, 8 Nov: the line gave neither)
    if (TRANSPORT.includes(d) && bank) return bill
      ? (() => {
        // (a charter party bill marks its freight as the charter party says: "freight payable as per charter party")
        const paid = s.bulk && termsOf(term)?.carriage !== "seller" ? b("marked freight payable as per charter party", "مؤشراً عليه أن أجرة الشحن تُدفع وفق مشارطة الإيجار", "с отметкой «фрахт оплачивается согласно чартеру»")
          : term ? (termsOf(term)?.carriage === "seller" ? b("marked freight prepaid", "مؤشراً عليه أن أجرة الشحن مدفوعة مقدماً", "с отметкой «фрахт оплачен»") : b("marked freight collect", "مؤشراً عليه أن أجرة الشحن تُدفع عند الوصول", "с отметкой «фрахт оплачивается в порту назначения»")) : undefined;
        const notify = b(`notify ${imp?.short.en ?? "the applicant"}`, `مع إخطار ${imp?.short.ar ?? "طالب الاعتماد"}`, `уведомить ${imp ? ruOf(imp.short) : "приказодателя"}`);
        return b(listIn([`${name.en} to the order of ${bank.en}`, paid?.en, notify.en].filter(Boolean), "en", { and: false }), listIn([`${name.ar} لأمر ${bank.ar}`, paid?.ar, notify.ar].filter(Boolean), "ar", { and: false }), listIn([`${ruOf(name)} приказу ${ruOf(bank)}`, paid ? ruOf(paid) : undefined, ruOf(notify)].filter(Boolean), "ru", { and: false }));
      })()
      : b(`${name.en} consigned to ${bank.en}, ${imp?.short.en ?? "the applicant"} notified`, `${name.ar} باسم ${bank.ar} مرسلاً إليه، مع إخطار ${imp?.short.ar ?? "طالب الاعتماد"}`, `${ruOf(name)}, грузополучатель — ${ruOf(bank)}, уведомляемая сторона — ${imp ? ruOf(imp.short) : "приказодатель"}`);
    if (d === "INSCERT") return fragment(msg("credit.creditDetails.8", { v: { text: name }, cIF: { code: `${rule || "CIF"}` } }));
    // the commercial invoice giving what stands for the certificate of origin and the packing list at customs (Customs
    // Instruction 43/2024), but what the credit calls for itself
    if (d === "INV") {
      const own = creditCallsFor(st, s), what = [...(own.includes("COO") ? [] : [b("each line's origin", "منشأ كل بند", "происхождение каждой позиции")]),
        ...(own.includes("PL") || own.includes("WEIGHT") ? [] : [b("each line's packages, net and gross weight, and the shipping marks", "طرود كل بند ووزنه الصافي والقائم، وعلامات الشحن", "места, вес нетто и брутто каждой позиции, а также маркировка")])];
      return what.length ? b(`${name.en} stating ${listIn(what.map((x) => x.en), "en")}`, `${name.ar} تذكر ${listIn(what.map((x) => x.ar), "ar")}`, `${ruOf(name)} с указанием: ${listIn(what.map((x) => ruOf(x)), "ru")}`) : name;
    }
    return name;
  };
  // an eBL is presented electronically: the credit says so in its rules (eUCP 2.1), or the bank may want paper
  if (s.billKind === "ebl") rows.push({ k: b("Applicable rules (field 40E)", "القواعد المطبّقة (الحقل 40E)", "Применимые правила (поле 40E)"),
    v: b("EUCP LATEST VERSION: the eBL is presented electronically", "EUCP LATEST VERSION: يُقدَّم سند الشحن الإلكتروني إلكترونياً", "EUCP LATEST VERSION: eBL представляется в электронном виде") });
  const calls = creditCallsFor(st, s).map(call);
  rows.push({ k: b("Documents to call for", "المستندات التي يطلبها الاعتماد", "Документы к требованию"), v: b(`${exp?.short.en ?? "The beneficiary"} presents them after shipment: ${calls.map((x) => x.en).join("; ")}`,
    `يقدّمها ${exp?.short.ar ?? "المستفيد"} بعد الشحن: ${calls.map((x) => x.ar).join("؛ ")}`, `${exp ? ruOf(exp.short) : "Бенефициар"} представляет их после отгрузки: ${calls.map((x) => ruOf(x)).join("; ")}`) });
  return rows.filter((r): r is CreditRow => !!r);
}
