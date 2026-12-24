import { msg, renderBi } from "./msg";
import type { Bi } from "../i18n";
import { COUNTRY, PROFILE } from "./catalog";
import { filesWords, openFilesWords, sinceWords } from "./count-words";
import { openWith, partiesOf, stage } from "./engine";
import type { Me } from "./me";
import { appointmentSignedOnWords, invitedOnWords } from "./org-words";
import { PARTY } from "./parties";
import { canDropPartner, canSetContact, canEndMandate, canSetMandateSharing } from "./policy";
import { partnersName } from "./roles";

// A trading company's partners (trade/partners), as data: its brokers' appointments, each with where it stands and what
// can be done with it, and the companies its files share with it. The page lays them out with the signing and the
// invitations, and decides nothing.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export function partnersPage(me: Me) {
  const st = me.st, importer = me.org.profile === "importer";
  const mandates = st.mandates.filter((m) => m.importer === me.org.id);
  const files = st.shipments.filter((s) => partiesOf(s).includes(me.org.id));
  // a broker before (ended, or it declined), on Sila and not appointed or asked again since: appointed again from its row
  const again = (broker: string) => !!st.orgs[broker]?.member && !st.orgs[broker].suspended && !mandates.some((m) => m.broker === broker && m.state !== "ended");
  const others = [...new Set(files.flatMap((s) => partiesOf(s).filter((x) => x !== me.org.id && x !== s.broker)))].map((id) => st.orgs[id]).filter((o) => o && !o.removed)
    // (one the company took off its list stays off until a file with it is open again, the owner c39)
    .filter((o) => !me.org.dropped?.includes(o.id) || openWith(st, me.org.id, o.id).length > 0);
  return {
    title: partnersName(me.org),
    sub: importer ? b("Appointing a broker sends your company papers to it. You sign its appointment once, and it covers every shipment you give that broker.", "При назначении таможенного представителя ему направляются документы вашей компании. Вы подписываете назначение один раз, и оно охватывает каждую поставку, которую вы ему поручаете.")
      : b("The Russian companies you send documents to.", "Российские компании, которым вы направляете документы."),
    brokers: importer ? mandates.map((m) => {
      const o = st.orgs[m.broker];
      return {
        data: { mandate: m.id, broker: m.broker, state: m.state, member: !!o.member, share: m.shareWithCustoms,
          // (the latest appointment of a broker ended: appointed again from it)
          again: m.state === "ended" && again(m.broker) && [...mandates].reverse().find((x) => x.broker === m.broker)?.id === m.id,
          withdraw: m.state === "pending" || (m.state === "requested" && canEndMandate(m, me.actor)), sharing: m.state === "active" && canSetMandateSharing(m, me.actor) },
        licence: o.member ? renderBi(msg("partnersPage.partnersPage.1", { brokerLicence: { code: `${o.ids.brokerLicence ?? ""}` }, from: { text: sinceWords(m.from) } })) : undefined,
        open: m.state === "active" ? openFilesWords(files.filter((s) => s.broker === m.broker && stage(s) !== "declared" && stage(s) !== "cancelled").length) : undefined,
        badge: o.member ? { tone: (m.state === "active" ? "ok" : m.state === "ended" ? "neutral" : "warn") as "ok" | "neutral" | "warn",
          label: m.state === "active" ? b("Active", "Действует") : m.state === "requested" ? b("Waiting for its answer", "Ожидается ответ") : m.state === "pending" ? b("Pending", "Ожидается") : m.declined ? b("Declined", "Отказался") : b("Ended", "Прекращено") } : undefined,
        invited: !o.member && m.state === "pending" ? invitedOnWords(m.from) : !o.member && m.state === "requested" ? appointmentSignedOnWords(m.from) : undefined,
      };
    }) : undefined,
    partners: others.map((o) => ({
      data: { org: o.id, member: !!o.member },
      // its cross, «Убрать из списка»: shut, with why, while a file with it is still moving
      drop: canSetContact(st, me.actor) ? { may: canDropPartner(st, me.actor, o.id), why: canDropPartner(st, me.actor, o.id) ? undefined : b("A file with this company is still open", "С этой компанией есть незакрытое досье") } : undefined,
      kind: o.kind === "broker" ? PARTY.broker.name : o.profile ? PROFILE[o.profile] : o.kind === "carrier" ? (files.some((s) => s.agent === o.id) ? PARTY.agent.name : PARTY.line.name) : o.kind === "bank" ? PARTY.bank.name : undefined,
      country: COUNTRY[o.country] ?? b(o.country),
      files: filesWords(files.filter((s) => partiesOf(s).includes(o.id)).length),
    })),
  };
}
export type PartnersPage = ReturnType<typeof partnersPage>;
