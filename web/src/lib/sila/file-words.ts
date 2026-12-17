import { countOf, msg, renderBi, counted, fragment } from "./msg";
import { type Bi, listBi, listIn, upperFirst, ruOf, lowerFirstRu } from "../i18n";
import { fmtHome, relDays } from "../format";
import { agencyWhen, forAgency } from "./agency";
import { answersCall, bankCalls, creditConfirmed, creditOf, lastToPresent } from "./bank";
import { customsAt, DECL_STATE, incotermOf, itemsNamed, POSTS, overland } from "./catalog";
import { agentOf, customsSide, declarationOf, declStage, hasArrived, isOpen, orderOf, postNotice, preparable, releaseOf, rowSender, sharedWithCustoms, sharesOnAccept } from "./engine";
import { eblHolderOf, eblLive, originalsRecord, originalsToReturn, originalsTracking, originalsWhere } from "./bills";
import { govName } from "./law";
import { atCustoms, bankCredit, bankHolds, bankKeepsGoods, canAskImporter, closeDeletes, creditStands, payKey, releaseTargets, type Actor } from "./policy";
import { FILE_UI } from "./file-ui";
import { T_SAILING_UI } from "./trade-ui";
import { brokerAskWords } from "./checklist-words";
import { partyLabel } from "./plan";
import { commercialSet, seesDoc, usersOf } from "./view";
import type { ChecklistItem, Doc, DocType, Shipment, State } from "./types";
import { fileTitle } from "./titles";
import { brokerAwaited, brokerLeft, clearanceNaming, clearanceOf, clearanceParty, namedBroker, orderAnswer, orderChange } from "./stage";
import { amendmentOf, amendmentState, cancelOutcome, creditCancelled, holdingBank, paidAbroad } from "./money";

// What the importer's (and its broker's) view of a file says (file-view.tsx), as functions of the file and of who reads
// it: the screen lays these out and composes none of its own (the owner, 5 November). The walks call them at every step
// and hold them to what the file says (server/test/journeys.test.ts).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi = b("")): Bi => (id && st.orgs[id]?.short) || or;

/** An earlier version among the file's other documents: what replaced it, or the credit it stays in force as. A credit
 * stays in force until the beneficiary accepts its amendment (UCP 600, Art. 10 (c)). */
export function versionNote(n: Doc): Bi {
  const am = n.type === "LC" ? amendmentOf(n) : undefined;
  return am && amendmentState(n) === "rejected" ? renderBi(msg("fileWords.versionNote.1", { no: { code: `${am.no}` }, version: { code: `${n.version}` } }))
    : am && amendmentState(n) === "pending" ? renderBi(msg("fileWords.versionNote.2", { no: { code: `${am.no}` }, version: { code: `${n.version}` } }))
    : renderBi(msg("fileWords.versionNote.3", { version: { code: `${n.version}` } }));
}

/** The agencies that approve these goods and see a shared file too. */
const agenciesFor = (st: Pick<State, "orgs" | "docs">, s: Shipment) => Object.values(st.orgs).filter((o) => o.kind === "agency" && forAgency(st, s, o));

/**
 * The customs card (file-view.tsx CustomsCard): where the file stands with customs (said only to whoever doesn't hold the
 * switch), the post, how often customs opened it, the agencies that see it, and what goes with it when it is shared.
 * `share`: the documents in now that go with sharing it.
 */
export function customsCardWords(st: Pick<State, "orgs" | "docs">, s: Shipment, { canShare, share, now }: { canShare: boolean; share?: { docs: string[] }; now: number }) {
  const post = POSTS[s.post], views = customsSide(s).views, agencies = agenciesFor(st, s), set = commercialSet(s), arrived = hasArrived(s);
  const last = views[views.length - 1]?.at;
  // what turning it on sends, while it is off (on, or on once the broker accepts, the switch says what customs sees)
  const sends = sharesOnAccept(s) ? [] : [...new Set((share?.docs ?? []).map((d) => st.docs[d].type))];
  return {
    status: canShare ? undefined : atCustoms(s) ? b("Sent to customs", "Направлено в таможню") : sharedWithCustoms(s) ? renderBi(msg("fileWords.customsCardWords.1", { set: { text: set } })) : b("Not sent to customs", "Не направлено в таможню"),
    // (the review before arrival said while it can still come)
    // (goods of the Union have no post: customs as a body, QA CW-06)
    post: post?.pilot && !arrived ? fragment(msg("fileWords.customsCardWords.2", { post: { text: post.customs } })) : post?.customs ?? customsAt(s.post),
    viewed: last ? b(`${countOf("time", views.length).en}, last ${relDays(last, "en", now)}`, `${ruOf(countOf("time", views.length))}, последний раз ${relDays(last, "ru", now)}`) : b("not yet", "еще не просматривалось"),
    // an agency gets the file at its own milestone, later than the post: when, for each one it hasn't reached
    agencyWhen: sharedWithCustoms(s) ? agencies.filter((o) => !customsSide(s).agencies?.includes(o.id)).map(agencyWhen) : [],
    alsoSeen: atCustoms(s) && agencies.length && !canShare ? b(`Also seen${arrived ? "" : " before arrival"} by ${listIn(agencies.map((o) => govName(o).en), "en")}, for ${agencies.length > 1 ? "their" : "its"} release of the goods`, `Также ${arrived ? "видят" : "видят до прибытия"}: ${listIn(agencies.map((o) => ruOf(govName(o))), "ru")} — для своих решений, необходимых для выпуска товаров`) : undefined,
    // what goes with it: the documents in now that the post and the agencies use
    theySee: sends.length ? renderBi(msg("file.switchSends", { docs: { list: sends.map((t) => ({ docType: t })) }, how: { key: s.autoRelease ? "auto" : "other" } }), { s, st }) : undefined };
}

/** The importer's switch for customs seeing the file before arrival (file-view.tsx CustomsSwitch): who sees it, where it
 * stands, and what stopping means, said before it does. */
/** How many days before the goods arrive the post's customs asks to see a file, as its head set it (none set: nothing).
 * Customs reads a file sent later as sent late (signals.ts). */
export const noticeAskedWords = (customs: Bi, n: number): Bi => renderBi(msg("file.customsSeesBefore", { customs: { text: customs }, n: { n } }));

export function customsSwitchWords(st: Pick<State, "orgs" | "docs" | "posts">, s: Shipment, org: string) {
  // consented as the file opened, with its broker still to accept: it goes to customs as they do
  const pending = !sharedWithCustoms(s) && !!sharesOnAccept(s), arrived = hasArrived(s);
  const agencies = agenciesFor(st, s).map(govName);
  // the declaration the broker files: the importer's broker's, or, to the broker, its own
  const decl = org === s.importer ? b("your broker's declaration", "декларация вашего таможенного представителя") : org === s.broker ? b("your declaration", "ваша декларация") : b("the broker's declaration", "декларация таможенного представителя");
  const all = [customsAt(s.post), ...agencies];
  const who = listBi(all);
  // (customs alone is one body: it sees the file and the documents it uses; with the agencies, they see it: manual runs
  // M1 F4 and M5 F46 read "Customs at the Big Port of Saint Petersburg see it")
  const one = all.length === 1, see = one ? "sees" : "see", they = one ? "it uses" : "they use", them = one ? "it" : "them";
  // the notice the post asks, while the goods are still to come and the file goes to customs
  const days = postNotice(st, s.post);
  return {
    pending,
    notice: days && !arrived && (sharedWithCustoms(s) || pending) ? noticeAskedWords(customsAt(s.post), days) : undefined,
    state: sharedWithCustoms(s) && !atCustoms(s)
      // (documents the importer sends itself reach them when it sends them, not as they come in)
      ? s.autoRelease ? b(`${who.en} ${see} it from the supplier's invoice, with the documents ${they}. Turn off to stop.`, `${ruOf(who)} ${one ? "видит" : "видят"} досье с момента поступления инвойса поставщика, вместе с документами, нужными для проверки. Чтобы закрыть доступ, выключите переключатель.`)
      : b(`${who.en} ${see} it once you send ${them} the documents ${they}. Turn off to stop.`, `${ruOf(who)} ${one ? "видит" : "видят"} досье, как только вы направите документы, нужные для проверки. Чтобы закрыть доступ, выключите переключатель.`)
      : sharedWithCustoms(s) ? b(`${who.en} ${see} it and the documents ${they}. Turn off to stop.`, `${ruOf(who)} ${one ? "видит" : "видят"} досье и документы, нужные для проверки. Чтобы закрыть доступ, выключите переключатель.`)
      : pending ? s.autoRelease ? b(`Once the broker accepts, ${who.en} ${see} it from the supplier's invoice, with the documents ${they}. Turn off to stop.`, `Когда таможенный представитель примет поставку, ${ruOf(who)} ${one ? "будет" : "будут"} видеть досье с момента поступления инвойса поставщика, вместе с документами, нужными для проверки. Чтобы закрыть доступ, выключите переключатель.`)
      : b(`Once the broker accepts, ${who.en} ${see} it when you send ${them} the documents ${they}. Turn off to stop.`, `Когда таможенный представитель примет поставку, ${ruOf(who)} ${one ? "увидит" : "увидят"} досье, как только вы направите документы, нужные для проверки. Чтобы закрыть доступ, выключите переключатель.`)
      : renderBi(msg("fileWords.customsSwitchWords.1", { decl: { text: decl } })),
    // (and, the goods not in yet, the review before they arrive goes with it)
    stop: pending || !atCustoms(s) ? b(`${who.en} won't see the file${arrived ? "" : ", and can't review it before the goods arrive"}. You can turn it back on at any time.`, `${ruOf(who)} не ${one ? "увидит" : "увидят"} досье${arrived ? "" : ` и не ${one ? "сможет" : "смогут"} проверить его до прибытия товаров`}. Вы можете снова включить доступ в любое время.`)
      : b(`${who.en} stop seeing the file and its documents now${arrived ? "" : ", and can't review it before the goods arrive"}. You can turn it back on at any time.`, `${ruOf(who)} сразу ${one ? "теряет" : "теряют"} доступ к досье и его документам${arrived ? "" : ` и не ${one ? "сможет" : "смогут"} проверить его до прибытия товаров`}. Вы можете снова включить доступ в любое время.`) };
}

/** The parties card (file-view.tsx PartiesCard): what is waiting to be sent on, and what each party still owes. */
export const waitingWords = (n: number): Bi | undefined => (n ? fragment(msg("fileWords.customsSwitchWords.2", { count: counted("document", n) })) : undefined);
export function partyOwesWords(st: Pick<State, "orgs">, s: Shipment, o: string): Bi {
  const owed = s.checklist.filter((i) => rowSender(s, i) === o && isOpen(i));
  if (owed.length) { const names = itemsNamed(s, owed); return b(names.map((x) => x.en).join(" · "), names.map((x) => ruOf(x)).join(" · ")); }
  // (the party arranging the clearance owes the broker's name, not a document)
  if (o === clearanceParty(s)) {
    if (clearanceNaming(s)) { const n = short(st, namedBroker(s)); return renderBi(msg("fileWords.partyOwesWords.1", { n: { text: n } })); }
    return s.broker || brokerAwaited(s) ? b("Nothing to name: the shipment has its broker", "Таможенный представитель по поставке уже определен") : b("Names the customs broker", "Указывает таможенного представителя");
  }
  return b("All in", "Все получено");
}
/** A party reached by a link: whether it opened it, whether Sila e-mailed it, and the link to see what it sees. */
export function partyLinkWords(st: Pick<State, "orgs">, r: { to: string; opened?: string; sent?: string; undelivered?: string }, now: number) {
  const n = short(st, r.to);
  return {
    opened: r.opened ? b(`Opened ${relDays(r.opened, "en", now)}`, `Ссылка открыта ${relDays(r.opened, "ru", now)}`) : b("Not opened yet", "Ссылка еще не открыта"),
    // only what Sila itself sent: an e-mail from the importer's own mailbox, Sila can't see
    emailed: r.undelivered ? renderBi(msg("fileWords.partyLinkWords.3")) : r.sent ? b(`E-mailed by Sila ${relDays(r.sent, "en", now)}`, `Sila направила письмо ${relDays(r.sent, "ru", now)}`) : b("Not e-mailed by Sila", "Sila письмо не направляла"),
    seesWhat: renderBi(msg("fileWords.partyLinkWords.1", { n: { text: n } })) };
}
/** How many of the documents a party uses it has been sent. */
export const sentCountWords = (n: number, of: number): Bi => fragment(msg("fileWords.partyLinkWords.2", { n: { code: `${n}` }, same: { code: `${of}` } }));

/** A paper bill sent back for correction once its originals were out (file-view.tsx OriginalsBackCard). */
export function originalsBackWords(st: Pick<State, "orgs">, s: Shipment) {
  const back = originalsToReturn(s);
  if (!back) return undefined;
  const to = short(st, back.to), n = originalsRecord(s)?.issued;
  return {
    title: renderBi(msg("fileWords.originalsBackWords.1", { to: { text: to } })),
    body: renderBi(msg("fileWords.originalsBackWords.2", { n: { code: n ? `${n}` : "" } })) };
}

/** The file's overview rows that say something of where it stands (file-view.tsx Overview). */
export function overviewWords(st: Pick<State, "orgs" | "docs">, s: Shipment, org?: string) {
  const k = creditOf(st, s), o = originalsRecord(s), d = declarationOf(s), order = orderOf(s), seller = short(st, s.exporter);
  // where the originals are, as the one answer every screen reads (bills.ts originalsAt), else how they travel
  const where = org ? originalsWhere(st as Parameters<typeof originalsWhere>[0], s, org) : undefined;
  // the courier and its tracking number while they are on their way (bills.ts originalsTracking)
  const track = originalsTracking(st as Parameters<typeof originalsTracking>[0], s) ?? "";
  return {
    // (a credit the bank recorded cancelled says so: the cancelled file's key facts still read "Expires 15 Dec 2026",
    // audit of 15 November)
    creditExpires: creditCancelled(s) ? renderBi(msg("fileWords.overviewWords.1", { at: { date: cancelOutcome(s)!.at } }))
      : k?.expiry ? renderBi(msg("fileWords.overviewWords.2", { expiry: { date: lastToPresent(st as never, s).expiry! } })) : undefined,
    originals: !o ? undefined : o.how === "telex" ? b("Telex release: none needed", "Телекс-релиз: оригиналы не нужны")
      : b(`${where?.en ?? (o.how === "bank" ? "Through the banks" : "By courier")}${o.issued ? ` · ${o.issued} issued` : ""}${track ? ` · ${track}` : ""}`, `${where ? ruOf(where) : (o.how === "bank" ? "Через банки" : "Курьером")}${o.issued ? ` · выдано оригиналов: ${o.issued}` : ""}${track ? ` · ${track}` : ""}`),
    // the declaration's number in the customs system: filed, then released (the owner, 2 November)
    // (under the declaration's row: the goods released, said as such; run I)
    declaration: releaseOf(s) ? renderBi(msg("fileWords.overviewWords.3", { on: { date: releaseOf(s)!.on } }))
      : !d.tempNo ? undefined : renderBi(msg("fileWords.overviewWords.7", { filedAt: { date: d.filedAt } })),
    accepted: order && orderAnswer(s) === "accepted" ? order.sent
      ? fragment(msg("fileWords.overviewWords.4", { seller: { text: seller }, at: { date: order.at } }))
      : fragment(msg("fileWords.overviewWords.5", { seller: { text: seller }, at: { date: order.at } })) : undefined,
    // a change to the order put to the supplier: the order stands as accepted until it answers
    change: orderChange(s) ? renderBi(msg("fileWords.overviewWords.6", { seller: { text: seller }, at: { date: orderChange(s)!.at } })) : undefined };
}

/** The duty as the file's estimate has it, where there is some: paid by the supplier under DDP, or the figure. None is
 * said as the declaration sheet says it, with its reason (filing.ts dutySaid). */
export function dutyAboutWords({ rub, inPrice }: { rub: number; inPrice: boolean }): Bi {
  const f = b(fmtHome(rub, "en", true), fmtHome(rub, "ru", true));
  return inPrice ? fragment(msg("fileWords.dutyAboutWords.1", { f: { text: f } })) : fragment(msg("fileWords.dutyAboutWords.2", { f: { text: f } }));
}

/**
 * The file's broker, for the importer (file-view.tsx Overview): asked (the file goes to it once it accepts), named by the
 * party arranging the clearance (its appointment to sign), registered, or invited; or the party that names it.
 * `asked`: the broker was asked and its answer is to come (policy.ts brokerAsked).
 */
export function brokerLineWords(st: Pick<State, "orgs">, s: Shipment, asked: boolean): Bi {
  const awaited = brokerAwaited(s) ? st.orgs[brokerAwaited(s)!] : undefined, by = clearanceParty(s), byName = short(st, by);
  if (awaited) {
    // (the answer still to come is the page's lead: "Waiting for … to accept the file", plan.ts; said once)
    if (asked) return fragment(msg("fileWords.brokerLineWords.1", { awaited: { text: awaited.short } }));
    if (awaited.member && namedBroker(s) === awaited.id) return b(`${awaited.short.en}, named by ${byName.en}: sign its appointment`, `${ruOf(awaited.short)} (указан компанией ${ruOf(byName)}): подпишите назначение`);
    return awaited.member ? fragment(msg("fileWords.brokerLineWords.2", { awaited: { text: awaited.short } })) : fragment(msg("fileWords.brokerLineWords.3", { awaited: { text: awaited.short } }));
  }
  // the clearance left to another party, which names the broker
  if (clearanceOf(s) && !clearanceNaming(s)) return b(`${byName.en} names it`, `Указывает компания ${ruOf(byName)}`);
  // (the broker whose appointment ended: the file was in its hands, "not chosen yet" read as if none ever was; by-hand
  // review of 30 November)
  const left = brokerLeft(s);
  if (left) return fragment(msg("fileWords.brokerLineWords.5", { n: { text: short(st, left.org) }, at: { date: left.at } }));
  return b("Not chosen yet", "Еще не выбран");
}
/** Another broker asked to take the file on: it goes to that one once it accepts. */
export const brokerMovingWords = (n: Bi): Bi => fragment(msg("fileWords.brokerLineWords.4", { n: { text: n } }));

/** The broker window (file-view.tsx BrokerModal): its title, the brokerage the party arranging the clearance named, the
 * invitation sent by e-mail, and the supplier delivering under a D term. */
export function brokerModalWords(st: Pick<State, "orgs">, s: Shipment, { changing, named, invited }: { changing: boolean; named: boolean; invited?: string }) {
  const by = clearanceParty(s), byName = short(st, by), rule = incotermOf(s.incoterm).rule;
  return {
    title: changing ? renderBi(msg("fileWords.brokerModalWords.1", { id: { code: `${s.id}` } })) : renderBi(msg("fileWords.brokerModalWords.2", { id: { code: `${s.id}` } })),
    named: named && by ? b(`Named by ${byName.en}: sign its appointment. This shipment goes to it once it accepts`, `Таможенного представителя указала компания ${ruOf(byName)}: подпишите его назначение. Поставка перейдет к нему, когда он ее примет`) : undefined,
    // (a broker the importer appointed already: its appointment covers the shipment, nothing to sign)
    namedYours: named && by ? b(`Named by ${byName.en}, and your broker already: this shipment goes to it once it accepts`, `Таможенного представителя указала компания ${ruOf(byName)}, он уже назначен вами: поставка перейдет к нему, когда он ее примет`) : undefined,
    invited: invited ? renderBi(msg("fileWords.brokerModalWords.3", { invited: { code: `${invited}` } })) : undefined,
    supplier: supplierClearsWords(rule) };
}

/**
 * The supplier arranging the clearance, where the terms are a D rule (the importer's form and the broker window). Under
 * DDP the seller clears the goods for import and pays the duty; under DAP and DPU import clearance is the buyer's
 * (Incoterms 2020 B7): the supplier's forwarder clears them as a service, the importer stays the importer of record and
 * pays the duty (the owner, 8 November).
 */
export const supplierClearsWords = (rule: string): Bi => /^(DAP|DAT|DPU)\b/i.test(rule)
  ? b("Your supplier's forwarder clears the goods for you, and names the broker. You remain the importer and pay the duty", "Экспедитор вашего поставщика оформляет товары от вашего имени и указывает таможенного представителя. Вы остаетесь импортером и уплачиваете пошлину")
  : renderBi(msg("fileWords.brokerModalWords.4", { rule: { code: `${rule}` } }));

/** Correcting the file's details (file-view.tsx DetailsModal): what is fixed and why, and the choices that name the file. */
export function amendWords(st: Pick<State, "orgs" | "docs">, s: Shipment, { rule, place }: { rule: string; place?: string }) {
  const seller = short(st, s.exporter, b("the supplier", "поставщик")), agent = short(st, s.agent);
  return {
    seaOnly: renderBi(msg("fileWords.amendWords.1", { rule: { code: `${rule}` } })),
    // the order the supplier accepted changes only as it agrees
    toSupplier: renderBi(msg("fileWords.amendWords.2", { seller: { text: seller } })),
    place: place ? renderBi(msg("fileWords.amendWords.3", { place: { code: `${place}` } })) : b("Its place, if the contract names it", "Названное место, если оно указано в контракте"),
    agentStays: overland(s.mode) ? undefined : renderBi(msg("fileWords.amendWords.4", { agentOf: { text: agentOf(st, s) }, agent: { text: agent } })) };
}
/** A credit the importer already drew under on another file, offered for this one. */
export const creditDrawWords = (k: { ref: string; file: string }): Bi => renderBi(msg("fileWords.amendWords.5", { ref: { code: `${k.ref}` }, file: { code: `${k.file}` } }));

/**
 * Closing a file (file-view.tsx CloseModal): deleted when nobody else worked on it, else cancelled with a reason. It stays
 * open while a bank holds its documents, while its eBL is live (title to goods on board), and while its credit stands
 * until cancelled with the beneficiary's agreement (UCP 600 Art. 10(a)), as the server holds it.
 */
export function closeOf(st: State, s: Shipment, a: Actor) {
  const deletes = closeDeletes(st, s, a);
  const bank = !deletes && bankHolds(st, s) ? s.bank : undefined;
  // (goods consigned to a bank it hasn't released: it holds them for the seller, the file stays open until it records
  // them released; owner, 13 November)
  const goods = !deletes && !bank && bankKeepsGoods(st, s) ? holdingBank(s) : undefined;
  const live = !deletes && !bank && !goods ? eblLive(st, s) : undefined;
  const credit = !deletes && !bank && !goods && creditStands(st, s) ? creditOf(st, s) : undefined;
  // (money gone abroad: what became of it is said as the file is cancelled, QA CF-09)
  return { deletes, bank, goods, holder: eblHolderOf(live), credit, byImporter: a.org === s.importer, paid: !deletes && paidAbroad(s) };
}
export function closeWords(st: State, s: Shipment, a: Actor) {
  const c = closeOf(st, s, a), k = c.credit, seller = short(st, s.exporter, b("the supplier", "поставщик"));
  const issuer = k ? short(st, st.docs[k.doc]?.submittedBy, b("your bank", "ваш банк")) : b(""), importer = short(st, s.importer, b("the importer", "импортер"));
  const bank = short(st, c.bank, b("The bank", "Банк")), holder = c.holder === a.org ? undefined : short(st, c.holder, b("Its holder", "Держатель"));
  return {
    title: renderBi(msg("fileWords.closeWords.1", { id: { code: `${s.id}` } })),
    button: k ? renderBi(msg("fileWords.closeWords.2", { issuer: { text: issuer } })) : b("Close the file", "Закрыть досье"),
    body: c.deletes ? b("Nobody else has worked on this file yet, so it is deleted: its documents, requests and messages go, and its links stop working. Your company's papers stay on your account. This can't be undone.", "Кроме вас, с этим досье еще никто не работал, поэтому оно будет удалено вместе с документами, запросами и сообщениями, а ссылки перестанут работать. Документы вашей компании останутся в вашей учетной записи. Это действие нельзя отменить.")
      : c.bank ? fragment(msg("fileWords.closeWords.3", { bank: { text: bank }, pay: { key: payKey(s) } }))
      : c.goods ? ((g: Bi) => fragment(msg("fileWords.closeWords.4", { g: { text: g }, seller: { text: seller } })))(short(st, c.goods, b("The bank", "Банк")))
      : c.holder !== undefined ? fragment(msg("fileWords.closeWords.5", { holder: { key: holder ? "yes" : "no" }, holder2: { text: holder ?? { en: "", ru: "" } } }))
      : k ? b(`Letter of credit ${k.ref} stands until it is cancelled with ${seller.en}'s agreement. ${c.byImporter ? `${issuer.en} sends the cancellation to the seller, and the file closes once the bank records the credit cancelled.` : `Only ${importer.en}, which applied for the credit, can ask ${issuer.en} to cancel it.`}`, `Аккредитив ${k.ref} действует, пока не будет аннулирован с согласия компании ${ruOf(seller)}. ${c.byImporter ? `${ruOf(issuer)} направляет продавцу запрос на аннулирование, и досье закрывается, когда банк отметит аккредитив аннулированным.` : `Только ${ruOf(importer)} как приказодатель по аккредитиву может попросить ${ruOf(issuer)} аннулировать его.`}`)
      : b("Others have already worked on this file, so it stays in everyone's records as cancelled, with your reason. Its requests stop working and everyone on it is told.", "С этим досье уже работали другие участники, поэтому оно сохранится у всех со статусом «Отменено» и указанной вами причиной. Запросы по нему перестанут действовать, все участники получат уведомление.") };
}

/** The file's history window. */
export const historyTitle = (s: Pick<Shipment, "id">): Bi => fileTitle(s, b("History", "История"));

/** Returning a document for correction: who sees the reason and sends a corrected version. */
/**
 * The dialog that asks for a correction (file-view.tsx): a credit's amendment, asked of its bank; under a credit, the
 * broker's request to the importer on a document presented to the bank (policy.ts canAskImporter); or the document
 * sent back to its sender.
 */
export function correctionAskWords(st: State, s: Shipment, a: Actor, it: ChecklistItem) {
  if (bankCredit(st, it)) return { kind: "amend" as const, title: FILE_UI.askForAnAmendment, button: FILE_UI.askForIt, hint: FILE_UI.yourBankSeesWhatYou, field: FILE_UI.theChangeToTheCredit };
  if (canAskImporter(st, a, s, it)) { const w = brokerAskWords(st, s, it, a.org); return { kind: "importer" as const, title: w.button, button: FILE_UI.askForIt, hint: w.hint, field: FILE_UI.whatNeedsCorrecting }; }
  return { kind: "return" as const, title: FILE_UI.returnForCorrection, button: FILE_UI.sendBack, hint: returnReasonWords(st, it, a.org), field: FILE_UI.whatNeedsCorrecting };
}
export function returnReasonWords(st: Pick<State, "orgs">, it: ChecklistItem, org: string): Bi {
  if (it.owner === org) return b("You see your reason on the checklist and send a corrected version.", "Причина будет указана в перечне документов, а вы направите исправленную версию.");
  const by = short(st, it.owner);
  return fragment(msg("fileWords.returnReasonWords.1", { by: { text: by } }));
}


/**
 * The declaration card's state and its line under it: before the broker prepares it, "Not ready" while documents are
 * still to come or to check; once everything it is made from is in and checked, ready to prepare from the sheet (Y7, 8
 * Nov: it kept saying it starts when every item is checked, every item being checked).
 */
export function declarationCardWords(s: Shipment): { label: Bi; note?: Bi } {
  if (declStage(s) !== "not_ready") return { label: DECL_STATE[declStage(s)].label };
  return preparable(s)
    ? { label: { en: "Ready to prepare", ru: "Можно готовить" }, note: { en: "Every document it is made from is in and checked: the broker prepares it from the sheet.", ru: "Все документы, на основе которых составляется декларация, получены и проверены: таможенный представитель готовит ее по проекту декларации." } }
    : { label: DECL_STATE.not_ready.label, note: { en: "Starts when every checklist item is checked.", ru: "Подготовка начнется, когда все документы перечня будут проверены." } };
}

/** Under a credit or a collection, the seller's document also reaches the buyer's bank, with the last of them. */
export const alsoToBankWords = (st: Pick<State, "orgs">, s: Pick<Shipment, "bank" | "payment">): Bi => {
  const bank = st.orgs[s.bank ?? ""]?.short ?? b(""), lc = s.payment === "lc";
  return renderBi(msg("fileWords.alsoToBank", { bank: { text: bank }, lc: { key: lc ? "yes" : "no" } }));
};
/** Whom a document goes to, and who sees it already. */
export const toPartiesWords = (names: Bi[]): Bi => renderBi(msg("fileWords.toParties", { names: { list: names.map((x) => ({ text: x })) } }));
export const seenByWords = (names: Bi[]): Bi => names.length ? renderBi(msg("fileWords.seenBy", { names: { list: names.map((x) => ({ text: x })) } })) : b("Not sent on yet", "Пока никому не направлен");

/** Documents sent on as they come in: to whom, and when customs (and the agencies) get theirs. */
// (customs' part a sentence of its own: "Customs from the supplier's invoice" read as a fragment, run L6 on Test, D452)
// (customs one body, "Customs gets them"; with the agencies, "Customs and the agencies get them": the walks of 15 November)
export const sentOnToWords = (who: string[], gov: "share" | "invoice" | "", govName: Bi): Bi => { const get = /\band\b/.test(govName.en) ? "get" : "gets"; return b(`To ${listIn(who, "en")}${gov === "share" ? `. ${govName.en} ${get} them once you share the file` : gov === "invoice" ? `. ${govName.en} ${get} them from the supplier's invoice on` : ""}`, `Кому: ${listIn(who, "ru")}${gov === "share" ? `. ${ruOf(govName)} ${/\band\b/.test(govName.en) ? "получат" : "получит"} их, после того как вы откроете доступ к досье` : gov === "invoice" ? `. ${ruOf(govName)} ${/\band\b/.test(govName.en) ? "получают" : "получает"} их с момента поступления инвойса поставщика` : ""}`); };
/** After the filing: the step the goods are at now, or what holds them. */
export const nowWords = (step: Bi): Bi => b(`Now: ${step.en.toLowerCase()}`, `Сейчас: ${lowerFirstRu(ruOf(step))}`);
export const heldByWords = (steps: Bi[]): Bi => b(`Held: ${listIn(steps.map((x) => x.en.toLowerCase()), "en", { and: false })}`, `Задержано: ${listIn(steps.map((x) => lowerFirstRu(ruOf(x))), "ru", { and: false })}`);
/** A party that sends the reader's documents for it, since when (some of them, or all). */
export const sendsForYouWords = (them: Bi, at: string, n?: number): Bi => n !== undefined
  ? renderBi(msg("fileWords.sendsForYou", { them: { text: them }, n: { n }, at: { date: at } }))
  : fragment(msg("fileWords.declarationCardWords.1", { them: { text: them }, at: { date: at } }));
/** Original bills that reached the reader: what, by which courier and reference, from whom. */
export const billsReachedWords = (what: Bi, from: string, sent?: { courier?: string; ref?: string }): Bi => b(
  `${upperFirst(what.en)}${sent?.courier ? `, sent by ${sent.courier}${sent.ref ? ` (${sent.ref})` : ""}` : ""}, reached you from ${from}.`, `${upperFirst(ruOf(what))}${sent?.courier ? `, отправленные курьерской службой ${sent.courier}${sent.ref ? ` (${sent.ref})` : ""},` : ""} получены вами. Отправитель: ${from}.`);
/** A question about a document of the file. */
export const aboutDocWords = (doc: Bi): Bi => renderBi(msg("fileWords.declarationCardWords.2", { doc: { text: doc, noun: true } }));
/** The container numbers, as the bill states them. */
/** The carrier's expected day, as the file's transport has it: at the border by road to a crossing, at the customs post by
 * road to one inland (the truck comes on to it under customs transit), else its arrival. */
export const expectedField = (s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "post">>): Bi =>
  s.mode !== "land" ? T_SAILING_UI.expectedToArriveCarrierS : s.post && POSTS[s.post]?.inland ? renderBi(msg("sailing.expectedAtPost")) : T_SAILING_UI.expectedAtTheBorderCarrier;
export const containersAsOnWords = (bill: Bi): Bi => b(`Container numbers, as on the ${bill.en}`, `Номера контейнеров, как указано в документе «${ruOf(bill)}»`);

/**
 * Who a document goes to as its sender signs it into the file, for the signing panel: the seller's under a credit or a
 * collection reach the buyer's bank with the last of them; the importer's own reach the parties that use it. Nothing for
 * anyone else's (it waits for the importer's release, docs/adr/0014).
 */
export function sharedWithWords(st: State, a: Actor, s: Shipment, type: DocType): { label: Bi; value: Bi }[] {
  if (a.org === s.exporter && s.bank && (s.payment === "lc" ? creditConfirmed(st, s) : s.payment === "cad") && bankCalls(st, s).some((t) => answersCall(t, type)))
    return [{ label: b("Also goes to", "Также направляется"), value: alsoToBankWords(st, s) }];
  if (a.org !== s.importer) return [];
  const targets = releaseTargets(st, a, s);
  const to = usersOf(st, s, type).filter((o) => targets.includes(o)).map((o) => partyLabel(st, s, o));
  return to.length ? [{ label: b("Then seen by", "Затем получают доступ"), value: listBi(to) }] : [];
}
/** Who, besides the importer, sees a document on the file. */
export const seenByOf = (st: State, s: Shipment, docId: string, a: Actor) => releaseTargets(st, a, s).filter((o) => seesDoc(st, s, o, docId));
