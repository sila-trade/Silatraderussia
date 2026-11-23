import { type Bi, listBi } from "../i18n";
import { fmtMoney } from "../format";
import { COUNTRY, DOC, orderedAs, paymentOf, termsWords } from "./catalog";
import { dotted, lineName, lineOf } from "./tariff";
import { UI } from "./ui-words";
import { advanceWords } from "./acts-words";
import { creditOf } from "./bank";
import { collectionTermsWords } from "./bank-words";
import { isOpen, shipped, verifyAsk } from "./engine";
import { carriageWords } from "./mode-words";
import { KYB_NAME, KYB_STATUS, kybKeysOf, kybStatus, verifyOfferWords } from "./kyb";
import { eblRegisterWords, orderAnswerWords, orderChangeWords } from "./link-words";
import { givenOnWords } from "./screening-words";
import { advanceCard } from "./own-cards";
import { type Actor, canAnswerOrderChange, canConfirmPayment, canSetCollectionTerms, messageable, verifiedAsSupplier } from "./policy";
import type { Org, Shipment, State } from "./types";
import { docIn } from "./rows";
import { orderChange } from "./stage";
import { advanceReceivedOf } from "./money";

// A party's page cards (party-screen.tsx and its parts) that say where the file stands, as one reader sees them. The
// screens lay them out with their forms and decide nothing; the walks read the same with the page (file-page.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** Paid in advance (advance-payment.tsx): the importer's "I have paid", or the seller's confirm that the money arrived,
 * where the step leading the page isn't already the payment (`inStep`). */
export function partyAdvanceCard(st: State, s: Shipment, a: Actor, inStep: boolean): { title?: Bi; line: Bi; ask?: Bi } | undefined {
  if (s.payment !== "advance") return undefined;
  if (a.org === s.importer) return advanceCard(st, s, a, inStep);
  if (a.org !== s.exporter) return undefined;
  const w = advanceWords(st, s);
  // (once confirmed, one line)
  if (advanceReceivedOf(s)) return { line: w.confirmed! };
  if (!canConfirmPayment(st, s, a) || inStep) return undefined;
  const sent = s.checklist.find((i) => i.type === "SETTLE" && i.rule === "P-SETTLE" && docIn(i));
  // (the importer pays against the proforma: until it is in, that is what the seller sends first)
  if (!sent && s.checklist.some((i) => i.rule === "P-PROFORMA" && !docIn(i))) return undefined;
  return { title: w.title, line: w.where, ask: w.askReceived };
}
export type PartyAdvanceCard = NonNullable<ReturnType<typeof partyAdvanceCard>>;

/** How the goods travel, the supplier's to change before they ship (party-screen.tsx CarriageLine): in containers or in
 * bulk on a chartered vessel by sea, by road or under one multimodal bill from origin. */
export function carriageCard(st: State, s: Shipment) {
  const sea = s.mode === "sea" && (s.billKind ?? "paper") === "paper";
  if (shipped(s) || (s.payment === "lc" && creditOf(st, s)) || (!sea && s.mode !== "land")) return undefined;
  const w = carriageWords(sea, !!s.bulk, !!s.multimodal);
  const next: { bulk?: boolean; multimodal?: boolean } = sea ? { bulk: !s.bulk } : { multimodal: !s.multimodal };
  return { data: { next }, now: w.now, ask: w.ask, then: w.then };
}
export type CarriageCard = NonNullable<ReturnType<typeof carriageCard>>;

/** The seller's collection instruction to its collecting bank (bank-acts.tsx CollectionTerms), as it reads before it is
 * opened for a change: where it stands, and the instruction once given. */
export function collectionInstructionCard(st: State, s: Shipment, a: Actor) {
  if (a.org !== s.exporter || s.payment !== "cad") return undefined;
  const can = canSetCollectionTerms(st, s, a), k = s.collectionTerms;
  if (!can && !k) return undefined;
  const w = collectionTermsWords(st, s, { can });
  return { data: { can }, title: b("Collection instruction", "تعليمات التحصيل", "Инкассовое поручение"), sub: w.sub, line: k ? w.line : undefined };
}
export type CollectionInstructionCard = NonNullable<ReturnType<typeof collectionInstructionCard>>;

/** Its company verified (verify-company.tsx VerifyCompany): offered as one line where nothing asks it, else a card that
 * says where it stands (given and under review, or refused with the reasons) and what to do. `onLink`: a link's party,
 * addressed as a company. */
export function verifyCard(st: State, a: Actor, onLink = true) {
  const o = st.orgs[a.org], k = o?.kyb, ask = o ? verifyAsk(st, o) : undefined;
  if (!o || !verifiedAsSupplier(st, a) || !k || !ask) return undefined;
  const ta = (en: string, plural: string, one: string, ru?: string) => b(en, onLink ? plural : one, ru);
  const given = k.given;
  // given again since the reviewer rejected it: under review again
  const again = !!k.refused && !!given && given.at > k.refused.at;
  const refused = !!k.refused && !again;
  // a check the rules couldn't make from what was given says what to give instead
  const asked = !!given && kybKeysOf(o).some((x) => k.checks[x].state === "missing");
  if (ask === "offered" && !given) return { data: { offer: true, refused, again, given: !!given }, line: verifyOfferWords, act: ta("Verify your company", "وثّقوا شركتكم", "وثّق شركتكم", "Пройдите проверку компании") };
  return {
    data: { offer: false, refused, again, given: !!given },
    title: ta("Verify your company", "وثّقوا شركتكم", "وثّق شركتكم", "Пройдите проверку компании"),
    sub: refused ? ta("Sila couldn't verify your company. Correct what is below and give it again.", "تعذّر على صلة توثيق شركتكم. صحّحوا ما يلي وقدّموه مجدداً.", "تعذّر على صلة توثيق شركتكم. صحّح ما يلي وقدّمه مجدداً.", "Sila не удалось проверить вашу компанию. Исправьте указанное ниже и отправьте снова.")
      : given ? givenOnWords(given.at)
        : b("An electronic bill of lading passes only between verified companies: your registry extract and who signs for the company.", "لا ينتقل سند الشحن الإلكتروني إلا بين شركات موثّقة: مستخرج سجلكم التجاري والمفوض بالتوقيع.", "Электронный коносамент передается только между проверенными компаниями: выписка из реестра и сведения о том, кто подписывает от имени компании."),
    reasons: refused ? k.refused!.reasons : [],
    act: !given || refused || asked ? (given ? ta("Give it again", "قدّموه مجدداً", "قدّمه مجدداً", "Отправить снова") : ta("Give the details", "قدّموا البيانات", "قدّم البيانات", "Указать данные")) : undefined,
  };
}
export type VerifyCard = NonNullable<ReturnType<typeof verifyCard>>;

/** Registering before the eBL reaches this party (party-screen.tsx AccountCard): a bank's account is opened by Sila's
 * team; any other company registers here. */
export function eblAccountCard(s: Shipment, o?: Org) {
  if (!o) return undefined;
  return o.kind === "bank"
    ? { data: { bank: true }, title: b("An account for the electronic bill of lading", "حساب لسند الشحن الإلكتروني", "Учетная запись для электронного коносамента"),
      line: b("This shipment's transport document is an electronic bill of lading (eBL): it is held and passed only between companies with an account on Sila. Sila's team opens a bank's account: get in touch at ", "سند شحن هذه الشحنة إلكتروني: لا يُحمل ولا ينتقل إلا بين شركات لها حساب في صلة. يفتح فريق صلة حسابات البنوك: تواصلوا معنا على ", "Транспортный документ этой поставки — электронный коносамент (eBL): он хранится и передается только между компаниями, имеющими учетную запись в Sila. Учетную запись банка открывает команда Sila: напишите на "),
      after: b(". Send your documents meanwhile.", ". وأرسلوا مستنداتكم في الأثناء.", ". Пока отправляйте свои документы.") }
    : { data: { bank: false }, title: b("Register for the electronic bill of lading", "سجّلوا لسند الشحن الإلكتروني", "Зарегистрироваться для электронного коносамента"), line: eblRegisterWords(s, o.id), after: undefined };
}
export type EblAccountCard = NonNullable<ReturnType<typeof eblAccountCard>>;

/** Working from an account instead of a link (party-screen.tsx AccountLine): optional; a bank's opened by Sila's team. */
export function accountLineCard(o?: Org) {
  if (!o) return undefined;
  return o.kind === "bank"
    ? { data: { bank: true }, title: b("Work from an account", "اعملوا من حساب", "Работать из учетной записи"), line: b("Sila's team opens a bank's account. Get in touch: ", "يفتح فريق صلة حسابات البنوك. تواصلوا معنا: ", "Учетную запись банка открывает команда Sila. Напишите: ") }
    : { data: { bank: false }, title: b("Work from an account (optional)", "اعملوا من حساب (اختياري)", "Работать из учетной записи (необязательно)"), line: b("Every file you're named on, in one place, instead of a link for each.", "كل ملف سُمّيتم فيه في مكان واحد، بدل رابط لكل منها.", "Все досье, в которых вы указаны, в одном месте, а не по ссылке на каждое.") };
}
export type AccountLineCard = NonNullable<ReturnType<typeof accountLineCard>>;

/** How Sila knows a supplier's company, and the accounts it added since (kyb.tsx OwnChecks). */
export function ownChecksCard(st: State, org: string) {
  const o = st.orgs[org];
  if (!o?.kyb) return undefined;
  return {
    data: { status: kybStatus(o) },
    title: b("Your company on Sila", "شركتكم في صلة", "Ваша компания в Sila"),
    status: KYB_STATUS[kybStatus(o)],
    checks: kybKeysOf(o).map((k) => ({ data: { key: k }, name: KYB_NAME[k], source: o.kyb!.checks[k].source })),
    accounts: (o.kyb.accounts ?? []).map((x) => ({ data: { id: x.id }, source: x.check.source })),
  };
}
export type OwnChecksCard = NonNullable<ReturnType<typeof ownChecksCard>>;

/** The party's messages on the file (party-screen.tsx PartyMessages): whom it may write to, whoever asked it here first.
 * A bank talks with that customer alone; the others also with the buyer and its broker, and the seller with the
 * forwarder it booked the carriage through. */
export function messagesCard(st: State, s: Shipment, org: string, asker?: string) {
  const o = st.orgs[org];
  const mine = st.messages.filter((m) => m.shipment === s.id && (m.to === org || m.from === org));
  const wrote = [...mine].reverse().map((m) => (m.from === org ? m.to : m.from));
  const bank = o?.kind === "bank";
  const sellers = s.forwarder ? [s.exporter, s.forwarder].filter((x) => x !== org && [s.exporter, s.forwarder].includes(org)) : [];
  const first = asker && st.orgs[asker] ? asker : s.importer;
  // (only those Sila takes a message to, policy.ts messageable; and whoever wrote, whose conversation stays)
  const parties = [...new Set([...[first, ...(bank ? [] : [s.importer, ...(s.broker ? [s.broker] : []), ...sellers])].filter((id) => messageable(st, org, id, s)), ...wrote])].filter((id) => id !== org && st.orgs[id]);
  return { data: { parties, first }, title: b("Messages", "الرسائل", "Сообщения") };
}
export type MessagesCard = ReturnType<typeof messagesCard>;

/** The order to answer (party-screen.tsx OrderAnswer): the buyer and its papers, the deal, the goods and the documents
 * the supplier will be asked for, and how it answers. */
export function orderAnswerCard(st: State, s: Shipment) {
  const w = orderAnswerWords(st, s), o = st.orgs[s.importer];
  // (a city that names its country already, "Saint Petersburg Industrial, Russia", isn't followed by it again)
  const land = o && COUNTRY[o.country] && !o.city.en.endsWith(COUNTRY[o.country].en) ? COUNTRY[o.country] : undefined;
  const id = (x?: string) => (x ? b(x, x) : undefined);
  const place = o ? listBi([id(o.address?.street), id(o.address?.postCode), o.city, land].filter((x): x is Bi => !!x?.en), { and: false }) : undefined;
  // (the order is its supplier's: its goods only, and the approximate value the importer gave only where the file has
  // no other supplier's goods, the value being the whole shipment's; manual run M8 F75)
  const own = s.lines.filter((l) => !l.part || l.part === 1), alone = own.length === s.lines.length;
  const estimate = alone ? own.filter((l) => l.estimate).reduce((n, l) => n + l.value, 0) : 0, pay = paymentOf(s);
  // (the pro-forma first: it is asked first, the rest once it is in)
  const mine = s.checklist.filter((i) => i.owner === s.exporter && isOpen(i)).sort((x, y) => Number(y.type === "PROFORMA") - Number(x.type === "PROFORMA"));
  const rows: { label: Bi; value?: Bi; note?: Bi; ltr?: boolean }[] = [
    { label: b("Buyer", "المشتري", "Покупатель"), value: o?.name, note: o?.verified === "verified" ? b(" · verified by Sila", " · وثّقتها صلة", " · проверено Sila") : undefined },
    { label: b("Registered address", "العنوان المسجّل", "Юридический адрес"), value: place },
    { label: DOC.CR.name, value: id(o?.ids.cr), ltr: true },
    { label: DOC.IL.name, value: id(o?.ids.importLicence), ltr: true },
    { label: b("Terms", "الشروط", "Условия"), value: termsWords(s) },
    { label: b("Payment", "الدفع", "Оплата"), value: pay?.name },
    { label: b("Route", "المسار", "Маршрут"), value: w.route },
    { label: b("Approximate value", "القيمة التقريبية", "Приблизительная стоимость"), value: estimate > 0 ? b(fmtMoney(estimate, s.currency, "en"), fmtMoney(estimate, s.currency, "ar"), fmtMoney(estimate, s.currency, "ru")) : undefined, ltr: true },
  ];
  return {
    ...w,
    read: b("Read it, then accept it or decline it. Your documents are asked once you accept.", "اقرؤوه ثم اقبلوه أو اعتذروا عنه. وتُطلب منكم مستنداتكم بعد قبوله.", "Прочитайте, затем примите или отклоните. Ваши документы запрашиваются после принятия."),
    rows: rows.filter((r) => !!r.value?.en),
    goods: { label: b("Goods", "البضاعة", "Товары"), lines: own.map((l) => { const kw = lineOf(l.hs); return { code: dotted(l.hs), name: kw ? lineName(kw) : l.desc }; }) },
    docs: mine.length ? { label: b("Your documents", "مستنداتكم", "Ваши документы"), value: listBi(mine.map((i) => orderedAs(s, i)), { things: true, and: false }) } : undefined,
    acts: { accept: b("Accept the order", "اقبلوا الطلب", "Принять заказ"), decline: UI.declineIt, confirm: b("Decline the order", "اعتذروا عن الطلب", "Отклонить заказ"), cancel: UI.cancel },
  };
}
export type OrderAnswerCard = ReturnType<typeof orderAnswerCard>;

/** A change to the accepted order, put to the supplier (party-screen.tsx OrderChange): what changed, and how it answers. */
export function orderChangeCard(st: State, s: Shipment, a: Actor) {
  const ch = orderChange(s) && canAnswerOrderChange(s, a) ? orderChange(s) : undefined;
  return {
    ...orderChangeWords(st, s),
    lines: ch?.lines ?? [],
    acts: { accept: b("Accept the change", "اقبلوا التغيير", "Принять изменение"), decline: UI.declineIt, confirm: b("Decline the change", "اعتذروا عن التغيير", "Отклонить изменение"), cancel: UI.cancel },
  };
}
export type OrderChangeCard = ReturnType<typeof orderChangeCard>;
