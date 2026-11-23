import { arrivalCome } from "./engine";
import { termsWords } from "./catalog";
import type { Bi } from "../i18n";
import { homeDay } from "../format";
import { agenciesOn } from "./env";
import { appointmentAskedWords, askedBriefWords, askedLine } from "./requests-words";
import { approvalsOf, lineName, lineOf } from "./tariff";
import type { Asked, Mandate, Me, State } from "./types";
import { askedBrief } from "./view";
import type { PageBlock } from "./page";
import { listBi, ruOf } from "../i18n";
import { msg, renderBi, fragment } from "./msg";
import { brokerAskedOn, brokerAwaited, isCancelled } from "./stage";

// The broker's requests (broker/requests/page.tsx), as the brokerage reads them: the shipments its clients asked it to
// take on, the appointments importers signed with the shipments each was signed for, and the importers that invited it
// and sign next. The screen lays them out and decides nothing; the walks read the same with the page that draws it (page.ts), so the same
// scenario reads the same, for every brokerage (the owner, 5 November). Records are under `data`.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** The shipments asked of a brokerage that aren't its own yet (the real product hands them over as `asked`). */
export const askedOf = (st: State, broker: string): Asked[] => st.asked ?? st.shipments.filter((s) => brokerAwaited(s) === broker && s.broker !== broker && !isCancelled(s) && (!!brokerAskedOn(s) || !s.broker)).map((s) => askedBrief(st, s));
/** A brokerage's requests: the appointments importers signed that it hasn't answered, each with the shipments it was
 * signed for. */
export function requestsOf(st: State, broker: string): { m: Mandate; files: Asked[] }[] {
  const asked = askedOf(st, broker).filter((x) => !x.askedAt);
  return st.mandates.filter((m) => m.broker === broker && m.state === "requested").sort((x, y) => y.from.localeCompare(x.from))
    .map((m) => ({ m, files: asked.filter((x) => x.importer === m.importer) }));
}
/**
 * The shipments the brokerage's clients asked it to take on, each for its answer: the goods that arrive first (or
 * arrived) first, as a declaration is filed before arrival; those with no arrival yet last; the latest asked first among
 * the same day (W6: thirty asked at once read latest first, a file whose goods had arrived came eighth).
 */
export const shipmentsAskedOf = (st: State, broker: string) => askedOf(st, broker).filter((x) => !!x.askedAt)
  .sort((x, y) => (x.eta ? homeDay(x.eta) : "9999-12-31").localeCompare(y.eta ? homeDay(y.eta) : "9999-12-31") || y.askedAt!.localeCompare(x.askedAt!));
/** The appointments a brokerage was invited to that wait for the importer's signature, before the brokerage answers them. */
export const invitationsOf = (st: State, broker: string) =>
  st.mandates.filter((m) => m.broker === broker && m.state === "pending" && m.invitedBy !== broker && st.orgs[m.importer]?.member).sort((x, y) => y.from.localeCompare(x.from));

/** The brokerage's requests page for `broker`. */
export function requestsCard(st: State, broker: string) {
  const row = (x: Asked, client: boolean) => ({ data: { x }, title: fragment(msg("notice.createShipment.2", { file: { code: `${x.id}` }, goods: { text: x.goods } })), line: askedLine(st, x, client) });
  return {
    shipments: shipmentsAskedOf(st, broker).map((x) => row(x, true)),
    appointments: requestsOf(st, broker).map(({ m, files }) => ({
      data: { m }, sub: appointmentAskedWords(m.from),
      files: files.map((x) => row(x, false)),
      none: files.length ? undefined : b("No shipment yet. Its shipments reach you once you accept.", "لا شحنة بعد، وتصلكم شحناته عند قبولكم.", "Поставок пока нет. Поставки клиента поступят к вам после принятия."),
      consent: m.shareWithCustoms ? b("It consents to sending its files to customs before arrival.", "يوافق على إرسال ملفاته إلى الجمارك قبل الوصول.", "Клиент согласен направлять свои досье в таможню до прибытия.") : b("Its files aren't sent to customs before arrival.", "لا تُرسل ملفاته إلى الجمارك قبل الوصول.", "Досье клиента не направляются в таможню до прибытия."),
    })),
    invites: invitationsOf(st, broker).map((m) => ({ data: { m }, line: b("It invited you as its customs broker and signs your appointment next. You accept or decline it once it has.", "دعاكم مخلّصاً جمركياً له، ويوقّع تفويضكم تالياً، وتقبلونه أو تعتذرون عنه بعد توقيعه.", "Клиент пригласил вас как своего таможенного представителя и подпишет ваше назначение. После этого вы его примете или отклоните.") })),
  };
}

/** A shipment asked of the brokerage, in brief, to answer it from (broker/requests/page.tsx Brief): who and from where,
 * the route and dates, the terms, the goods by their tariff lines and the approvals they need, the documents and who
 * sends each, and whether customs sees the file before arrival. */
export function briefCard(st: State, x: Asked, now: number) {
  const w = askedBriefWords(st, x, homeDay(now));
  const codes = [...new Set((x.lines ?? []).map((l) => l.hs))];
  const approvals = codes.length ? approvalsOf(codes) : undefined;
  const name = (id: string) => st.orgs[id]?.short ?? b(id, id);
  return {
    title: w.title,
    // (the terms of sale as the contract gives them, a foreign place as written: data, as a name is)
    rows: ([
      { label: b("Client", "العميل", "Клиент"), value: name(x.importer) },
      { label: b("Supplier", "المورد", "Поставщик"), value: w.supplier },
      { label: b("Route", "المسار", "Маршрут"), value: w.route },
      { label: b("Dates", "المواعيد", "Даты"), value: w.dates },
      { label: b("Terms", "الشروط", "Условия"), data: { terms: x.incoterm ? termsWords(x) : undefined } },
      { label: b("Approvals", "الموافقات", "Разрешения"), value: approvals && agenciesOn() ? (approvals.length ? b(approvals.map((a) => a.en).join(" · "), approvals.map((a) => a.ar).join(" · "), approvals.map((a) => ruOf(a)).join(" · ")) : b("None needed", "لا تحتاج إلى موافقات", "Не требуются")) : undefined },
      // (once the goods are in, the review before arrival is past: nothing to say of it)
      { label: b("Customs before arrival", "الجمارك قبل الوصول", "Таможня до прибытия"), value: arrivalCome(x.eta, now) ? undefined : w.customs },
    ] as { label: Bi; value?: Bi; data?: { terms?: Bi } }[]).filter((r) => !!(r.value?.en || r.data?.terms?.en)),
    goods: (x.lines ?? []).map((l) => { const kw = lineOf(l.hs); return { data: { hs: l.hs }, name: kw ? lineName(kw) : l.desc }; }),
    docs: (x.docs ?? []).map((d) => ({ data: { owner: d.owner }, who: d.who ?? name(d.owner), items: listBi(d.items, { and: false, things: true }) })),
    // (when they reach the broker: once it accepts, or as the importer sends them on)
    docsReach: renderBi(msg("brief.docsReach", { how: { key: x.sentOn ? "sentOn" : "other" }, org: { org: x.importer } }), { st }),
  };
}

// The importer's side: brokerages waiting for its signature (components/sila/appoint.tsx).
/**
 * Brokerages the importer invited that have registered since: their appointment waits for the importer's signature,
 * and the files waiting for them go to them as it is signed.
 */
export const toAppoint = (me: Pick<Me, "st" | "org">) => me.org.profile !== "importer" ? [] : me.st.mandates.filter((m) => m.importer === me.org.id && m.state === "pending" && me.st.orgs[m.broker]?.member);
/** The files waiting for a brokerage the importer invited. */
export const waitingFor = (me: Pick<Me, "st" | "org">, broker: string) => me.st.shipments.filter((s) => s.importer === me.org.id && brokerAwaited(s) === broker && !s.broker && !isCancelled(s));
/** Brokerages to sign with no file waiting for them (one waiting for a file shows under that file instead). */
export const toAppointAlone = (me: Pick<Me, "st" | "org">) => toAppoint(me).filter((m) => !waitingFor(me, m.broker).length);

/**
 * The brokerage's requests page (broker/requests/page.tsx) as data (page.ts): the shipments its clients asked it to take
 * on, each appointment an importer signed with the shipments it was signed for, the importers that invited it and sign
 * next; and what the page says when there is nothing to answer. The page draws it and carries the answers.
 */
export function requestsPage(st: State, broker: string): PageBlock[] {
  const c = requestsCard(st, broker);
  const row = (r: (typeof c.shipments)[number]): NonNullable<PageBlock["rows"]>[number] => ({ kind: r.data.x.mode, key: r.data.x.id, heading: r.title, line: r.line });
  return [
    { id: "shipments asked", shown: c.shipments.length > 0, title: b("Shipments from your clients", "شحنات من عملائكم", "Поставки ваших клиентов"), rows: c.shipments.map(row), act: true },
    ...c.appointments.map(({ data: { m }, sub, files, none, consent }): PageBlock => ({ id: "an appointment", key: m.importer, shown: true, title: st.orgs[m.importer]?.name, line: sub, rows: files.map(row), text: [...(none ? [none] : []), consent], act: true })),
    { id: "no requests", shown: !c.appointments.length && !c.invites.length && !c.shipments.length, title: b("No requests", "لا طلبات", "Запросов нет"), line: b("A client's shipment or an importer's appointment shows here for your answer.", "تظهر هنا شحنة العميل أو تفويض المستورد لتجيبوا عنه.", "Здесь для вашего ответа появляются поставка клиента или назначение от импортера.") },
    { id: "invites", shown: c.invites.length > 0, title: b("Waiting for the client's signature", "بانتظار توقيع العميل", "Ожидает подписи клиента"), rows: c.invites.map(({ data: { m }, line }) => ({ key: m.importer, heading: st.orgs[m.importer]?.name ?? b("", ""), line })) },
  ];
}
