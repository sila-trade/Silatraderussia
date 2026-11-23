import { msg, renderBi, counted, fragment } from "./msg";
import { type Bi, ruOf } from "../i18n";
import { refusal } from "./actions";
import { heldBy } from "./bank";
import { byHand } from "./parties";
import type { Doc, EblElsewhere, EblStep, OtherPlatformParty, Shipment, State } from "./types";
import { billAmendAsked, billAmendText, billIssuedOnce, billShipper, billStage, eblHolderOf, eblOf, eblStage, eblSurrender } from "./bills";

// What an eBL's title says (paper.tsx EblTitle): who holds it, every step it passed through, and what its holder can do,
// as functions of the eBL and of the file (the owner, 5 November: every sentence about a file is a function in the core,
// the screens lay it out). The walks call them at every step (server/test/journeys.test.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const nameOf = (st: Pick<State, "orgs">, id: string): Bi => st.orgs[id]?.short ?? b(id, id);

/** The bill's consignee box as the bill writes it: a bill to order "To the order of" the party named, or "To order" blank
 * (as on the draft the shipper approved, bill.tsx); a straight bill the consignee itself (R22b). */
export function consigneeBox(st: Pick<State, "orgs">, doc: Pick<Doc, "consignee" | "ebl">): Bi | undefined {
  const o = doc.consignee ? st.orgs[doc.consignee]?.name ?? b(doc.consignee, doc.consignee) : undefined;
  if (eblOf(doc)?.form === "to_order") return o ? renderBi(msg("ebl.consigneeBox.1", { o: { text: o } })) : b("To order", "لأمر", "Приказу");
  return o;
}

/** One step of the eBL's chain, in words. `i`: its place in the chain (a bill to a named party's order goes to that party by
 * hand, unendorsed, and is endorsed from there on: parties.ts byHand, as the step was taken). */
export function eblStepWords(st: Pick<State, "orgs">, doc: Doc, x: EblStep, i: number): Bi {
  const e = eblOf(doc)!, by = nameOf(st, x.by), to = nameOf(st, x.to), ref = x.ref ? ` (${x.ref})` : "", note = x.note ? `: ${x.note}` : "";
  switch (x.kind) {
    case "issued": return renderBi(msg("ebl.eblStepWords.1", { by: { text: by }, to: { text: to } }));
    // (a straight eBL passes to the consignee it names unendorsed: transferred)
    case "endorsed": return e.form === "straight" ? renderBi(msg("ebl.eblStepWords.2", { by: { text: by }, to: { text: to }, ref: { code: `${ref}` } }))
      : byHand({ form: e.form, steps: e.steps.slice(0, i) }, doc.consignee) ? renderBi(msg("ebl.eblStepWords.3", { by: { text: by }, to: { text: to }, ref: { code: `${ref}` } }))
      : renderBi(msg("ebl.eblStepWords.4", { by: { text: by }, to: { text: to }, ref: { code: `${ref}` } }));
    case "returned": return renderBi(msg("ebl.eblStepWords.5", { by: { text: by }, to: { text: to }, ref: { code: `${ref}` }, note: { code: `${note}` } }));
    case "surrendered": return x.platform
      ? !x.code ? renderBi(msg("ebl.eblStepWords.16", { by: { text: by }, party: { code: `${x.party ?? ""}` }, platform: { code: `${x.platform}` } }))
        : x.code === "RECE" || x.code === "DUPE" ? renderBi(msg("history.eblAnswered.surrendered", { name: { code: `${x.party ?? ""}` }, platform: { code: `${x.platform}` } }))
        : renderBi(msg("ebl.eblStepWords.6", { platform: { code: `${x.platform}` }, code: { text: refusal(x.code) }, to: { text: to } }))
      : x.code === "SREQ" ? renderBi(msg("ebl.eblStepWords.7", { to: { text: to } }))
      : x.code === "SURR" ? fragment(msg("ebl.eblStepWords.8", { by: { text: by } }))
      : x.code === "SREJ" ? fragment(msg("ebl.eblStepWords.9", { by: { text: by }, note: { code: `${note}` } }))
      : renderBi(msg("ebl.eblStepWords.10", { by: { text: by }, to: { text: to } }));
    case "paper": return x.code === "AREQ" ? renderBi(msg("ebl.eblStepWords.11", { to: { text: to } }))
      : x.code === "SURR" ? fragment(msg("ebl.eblStepWords.12", { by: { text: by } }))
      : x.code === "SREJ" ? fragment(msg("ebl.eblStepWords.13", { by: { text: by }, note: { code: `${note}` } }))
      : renderBi(msg("ebl.eblStepWords.14", { by: { text: by, owns: true } }));
    case "amended": return renderBi(msg("ebl.eblStepWords.15", { by: { text: by }, note: { code: `${note}` } }));
    case "received": return b(`Received by ${to.en} from ${x.platform ?? "another platform"}`, `استلمها ${to.ar} من ${x.platform ?? "منصة أخرى"}`, `Получен: ${ruOf(to)}, с платформы ${x.platform ?? "другой платформы"}`);
    case "transferred": return !x.code ? renderBi(msg("ebl.eblStepWords.18", { by: { text: by }, party: { code: `${x.party ?? ""}` }, platform: { code: `${x.platform ?? ""}` } }))
      : x.code === "RECE" || x.code === "DUPE" ? renderBi(msg("ebl.eblStepWords.19", { party: { code: `${x.party ?? ""}` }, platform: { code: `${x.platform ?? ""}` } }))
      : renderBi(msg("ebl.eblStepWords.20", { platform: { code: `${x.platform ?? ""}` }, code: { text: refusal(x.code) }, to: { text: to } }));
  }
}

/** A transaction on another platform, before the eBL came to Sila, in words. */
const VERB: Record<string, [string, string, string]> = {
  ISSUE: ["Issued", "أصدرها", "Выпущен"], TRANSFER: ["Transferred", "نقلها", "Передан"], ENDORSE: ["Endorsed", "ظهّرها", "Индоссирован"], ENDORSE_TO_ORDER: ["Endorsed to order", "ظهّرها لأمر", "Индоссирован приказу"], BLANK_ENDORSE: ["Endorsed in blank", "ظهّرها على بياض", "Бланковый индоссамент"],
  SIGN: ["Signed", "وقّعها", "Подписан"], SURRENDER_FOR_DELIVERY: ["Surrendered for delivery", "سلّمها لاستلام البضاعة", "Сдан для выдачи груза"], SURRENDER_FOR_AMENDMENT: ["Surrendered for amendment", "سلّمها للتعديل", "Сдан для изменения"], SACC: ["Surrender accepted", "قُبل التسليم", "Сдача принята"], SREJ: ["Surrender refused", "رُفض التسليم", "В сдаче отказано"],
};
export function eblElsewhereWords(h: EblElsewhere): Bi {
  const [en, ar, ru] = VERB[h.action] ?? [h.action, h.action, h.action];
  return b(`${en} by ${h.by}${h.to ? ` to ${h.to}` : ""} · ${h.on}`, `${ar} ${h.by}${h.to ? ` إلى ${h.to}` : ""} · ${h.on}`, `${ru}: ${h.by}${h.to ? ` → ${h.to}` : ""} · ${h.on}`);
}

/**
 * The eBL's title card: where it stands (who holds it, surrendered, asked of whom, on its way to or held on another
 * platform, switched to paper), its form, where it was issued, and the steps before Sila.
 */
export function eblTitleWords(st: Pick<State, "orgs" | "bankSets">, doc: Doc, ship?: Shipment) {
  const e = eblOf(doc)!, name = (id: string) => nameOf(st, id), stage = eblStage(doc), holder = eblHolderOf(doc)!;
  // what the holder asked, and of whom (an eBL issued into Sila by the carrier's system: that carrier)
  const asked = eblSurrender(doc);
  const to = e.dcsa?.to;
  return {
    state: stage === "active" ? (ship ? heldBy(st, ship, holder) : renderBi(msg("ebl.eblTitleWords.1", { holder: { text: name(holder) } })))
      : stage === "surrendered" ? renderBi(msg("ebl.eblTitleWords.2", { holder: { text: name(holder) } }))
      : asked ? (asked.why === "paper" ? renderBi(msg("ebl.eblTitleWords.3", { to: { text: name(asked.to) } })) : renderBi(msg("ebl.eblTitleWords.4", { to: { text: name(asked.to) } })))
      : stage === "transferring" ? b(`On its way to ${to?.name ?? ""} on ${to?.platform ?? ""}`, `في طريقها إلى ${to?.name ?? ""} على ${to?.platform ?? ""}`, `Направлен держателю ${to?.name ?? ""} на платформе ${to?.platform ?? ""}`)
      : stage === "elsewhere" ? b(`Held by ${to?.name ?? ""} on ${to?.platform ?? "another platform"}`, `لدى ${to?.name ?? ""} على ${to?.platform ?? "منصة أخرى"}`, `У держателя ${to?.name ?? ""} на платформе ${to?.platform ?? "другой платформе"}`)
      : b("Switched to paper", "حُوّلت إلى ورقية", "Переведен на бумажный носитель"),
    form: e.form === "to_order" ? b("to order", "لأمر", "приказу") : b("straight", "لاسم محدد", "именной"),
    issuedOn: renderBi(msg("ebl.eblTitleWords.5", { platform: { text: e.platform } })),
    before: (n: number) => renderBi(msg("ebl.eblTitleWords.6", { count: counted("step", n) })),
  };
}

/**
 * What the eBL's holder can do with it, and through whom (paper.tsx EblTitle): surrender it for delivery (to the carrier's
 * agent in Kuwait, which accepts it and issues the delivery order; with no agent on the file, or one not on Sila, to the
 * line that issued it; issued into Sila by a connected carrier, to that carrier, which decides in its own system), or ask
 * for paper originals in its place. Issued on another platform, both go through there.
 * `agent`: whom a surrender goes to (parties.ts surrenderee); `reach`: the carrier on another platform Sila reaches.
 */
export function eblHolderWords(st: Pick<State, "orgs">, doc: Doc, ship: Shipment, { agent, reach }: { agent?: string; reach?: OtherPlatformParty }) {
  const e = eblOf(doc)!, name = (id: string) => nameOf(st, id);
  // an eBL passes only between companies on Sila: with the file's agent not on it, the surrender goes to the line
  const unregistered = !!ship.agent && !st.orgs[ship.agent]?.member;
  return {
    elsewhere: reach ? { button: renderBi(msg("ebl.eblHolderWords.1", { reach: { code: `${reach.name}` } })), body: renderBi(msg("ebl.eblHolderWords.2", { platform: { code: `${reach.platform}` } })) } : undefined,
    through: renderBi(msg("ebl.eblHolderWords.3", { platform: { text: e.platform } })),
    surrender: e.dcsa?.api ? fragment(msg("ebl.eblHolderWords.4", { carrier: { text: name(e.carrier) } }))
      : agent && unregistered ? fragment(msg("ebl.eblHolderWords.5", { agent: { text: name(ship.agent!) }, agent2: { text: name(agent) } }))
      : agent && agent === e.carrier ? renderBi(msg("ebl.eblHolderWords.6", { doc: { docType: "DO" }, agent: { text: name(agent) } }))
      : agent ? fragment(msg("ebl.eblHolderWords.7", { doc: { docType: "DO" }, agent: { text: name(agent) } }))
      : b("Name the carrier's agent in Kuwait on this file first.", "أضيفوا وكيل الناقل في الكويت إلى هذا الملف أولاً.", "Сначала укажите в этом досье агента перевозчика в России."),
    paper: fragment(msg("ebl.eblHolderWords.8", { carrier: { text: name(e.carrier) } })),
    amendAsked: billAmendAsked(ship) ? renderBi(msg("history.askAmendment.1", { trim: { code: `${billAmendText(ship)}` } })) : undefined,
    signTitle: (act: "surrender" | "paper") => act === "surrender" ? renderBi(msg("ebl.eblHolderWords.10", { id: { code: `${ship.id}` } })) : renderBi(msg("ebl.eblHolderWords.11", { id: { code: `${ship.id}` } })),
  };
}

// Sending an eBL to a party on another platform (send-elsewhere.tsx), and the carrier's bills (titles.tsx).
/** The other platform doesn't know the code given. */
export const unknownCodeWords = (platform: string): Bi => fragment(msg("ebl.eblHolderWords.12", { platform: { code: `${platform}` } }));
/** The name the other platform gives the code. */
export const namesCodeWords = (platform: string, party: string): Bi => fragment(msg("ebl.eblHolderWords.13", { platform: { code: `${platform}` }, party: { code: `${party}` } }));
export const sendToWords = (party: string): Bi => renderBi(msg("ebl.eblHolderWords.14", { party: { code: `${party}` } }));
export const sendEblTitleWords = (id: string, party: string, platform: string): Bi => renderBi(msg("ebl.eblHolderWords.15", { id: { code: `${id}` }, party: { code: `${party}` }, platform: { code: `${platform}` } }));

/** A bill the carrier is to issue, in one line: the shipper, an eBL, and where its draft stands. */
export function toIssueWords(st: Pick<State, "orgs">, s: Pick<Shipment, "exporter" | "billKind" | "bl">): Bi {
  const shipper = nameOf(st, billShipper(s) ?? s.exporter), stage = billStage(s);
  const ebl = s.billKind === "ebl" ? b(" · eBL", " · سند شحن إلكتروني", " · электронный коносамент") : b("", "");
  const st8 = stage && !billIssuedOnce(s) ? (stage === "approved" ? b("draft approved", "المسودة معتمدة", "проект одобрен") : stage === "checking" ? b("draft with the shipper", "المسودة لدى الشاحن", "проект у грузоотправителя")
    : stage === "changes" ? b("changes asked by the shipper", "طلب الشاحن تعديلات", "грузоотправитель запросил изменения") : b("draft", "مسودة", "проект")) : undefined;
  return renderBi(msg("ebl.toIssueWords.1", { shipper: { text: shipper }, ebl: { text: ebl }, st8: { text: st8 ?? { en: "", ar: "", ru: "" } }, st82: { key: st8 ? "yes" : "no" } }));
}
/** Where an issued eBL is now: with its holder, being surrendered, surrendered, switched to paper, or on another platform. */
export function eblWhereWords(st: Pick<State, "orgs">, d: Pick<Doc, "ebl">): Bi {
  const n = (id?: string) => nameOf(st, id ?? ""), stage = eblStage(d), holder = eblHolderOf(d), asked = eblSurrender(d);
  if (stage === "active") return fragment(msg("ebl.eblWhereWords.1", { holder: { text: n(holder) } }));
  if (asked) return fragment(msg("ebl.eblWhereWords.3", { paper: { key: asked.why === "paper" ? "yes" : "no" }, holder: { text: n(holder) }, to: { text: n(asked.to) } }));
  if (stage === "surrendered") return fragment(msg("ebl.eblWhereWords.2", { holder: { text: n(holder) } }));
  return stage === "paper" ? b("switched to paper", "حُوّلت إلى ورقية", "переведен на бумагу") : b("on another platform", "على منصة أخرى", "на другой платформе");
}
/** An eBL in the importer's documents: who issued it (or the platform it came from), and the vessel. */
export const issuedByVesselWords = (issuer: string, vessel?: string): Bi => renderBi(msg("ebl.issuedByVesselWords.1", { issuer: { code: `${issuer}` }, vessel: { code: `${vessel ?? ""}` } }));
export const fromPlatformVesselWords = (platform: string, vessel?: string): Bi => renderBi(msg("ebl.fromPlatformVesselWords.1", { platform: { code: `${platform}` }, vessel: { code: `${vessel ?? ""}` } }));
