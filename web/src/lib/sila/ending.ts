import { msg, renderBi, fragment } from "./msg";
import { spellOut, spelled } from "./spell";
import type { Bi } from "../i18n";
import { kwDay } from "../format";
import { afterFilingOn, agenciesAct, clock } from "./env";
import { deciders, decisionOf, finalAt, isRefusal, outcomeAt } from "./agency";
import { DESK } from "./desk";
import { type Cite, cite } from "./law";
import { addDays, isDeclared, hasArrived } from "./engine";
import { lineOf } from "./tariff";
import type { Outcome, Shipment, State } from "./types";

// What follows the declaration, to the goods free to sell (docs/build/STAGE-B-PLAN.md §4.3, decided 26 October): each
// body's decision, customs' release (the duty paid in the customs system with it: Sila only estimates it, before the
// filing) and the gate pass, delivery, then the holds that outlast the release and the dated obligations of the bodies
// that act once the goods are here. Each step is recorded with the reference the body or system gave it. A body decides in its own system, and Sila is not its platform: the broker or the importer
// records its decision from its notice, and a body that works on Sila may record it first on its desk. Nothing waits on
// a body acting on Sila, and what a decision means (a hold after it) is the body's law, whoever recorded it. Nothing
// here decides: the file says where the goods stand.

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string): Bi => ({ en: spellOut(en), ar });

/** What the broker or the importer may record of a body's decision or hold, from its notice. */
export type Recorded = "released" | "refused" | "temporary";
/** A step recorded on the file by the broker or the importer, with the reference it has in the system that gave it. */
export type StepRecord = { ref?: string; on: string; by: string; org: string; at: string; kind?: Recorded; note?: string };

/**
 * A step of the ending. `who`: whose to record. `state`: done; `now`, the one in hand; `held`, waiting on a body's
 * next decision in its own system, recorded from its notice when it comes; `later`. `keep`: a standing obligation that doesn't hold the goods (CITRA's records).
 */
export type EndStep = {
  id: string;
  name: Bi; done: Bi;
  who: "broker" | "importer";
  state: "done" | "now" | "held" | "later";
  rec?: { ref?: string; on: string; by?: string; org?: string; what?: Bi };
  due?: string;
  hint?: Bi;
  cite?: Cite[];
  keep?: true;
  /** a body's decision or hold: what its notice may say, in its own terms, as the broker or the importer records it */
  says?: { kind: Recorded; name: Bi }[];
  /** a body's decision: the body (its authority) and, where it works on Sila, its agency */
  body?: string; org?: string;
};

/** The day `n` working days after `iso`, Kuwait's weekend being Friday and Saturday (public holidays aren't modelled). */
export function workingDaysAfter(iso: string, n: number): string {
  let d = iso, left = n;
  while (left > 0) { d = addDays(d, 1); const wd = new Date(kwDay(d)).getUTCDay(); if (wd !== 5 && wd !== 6) left--; }
  return d;
}

/** The steps the broker or the importer may record (a body's decision as `decision:<body>`, its hold as `hold:<body>`). */
export const RECORDED = ["gate", "delivered", "deposit", "antiquity"] as const;
export const recordable = (step: string) => (RECORDED as readonly string[]).includes(step) || step.startsWith("decision:") || step.startsWith("hold:");
const REFUSED = { kind: "refused" as const, name: b("Refused", "مرفوضة") };

const numbersOn = (s: Shipment) => new Set(s.lines.flatMap((l) => lineOf(l.hs)?.agencies ?? []));
/** a release kind: the body lets the goods go (under undertaking, or to the licensed warehouse, they stay held after) */
const lets = (k?: Outcome) => !!k && ["released", "temporary", "circulation"].includes(k);

/**
 * The file's ending, in order, from the declaration on. Empty before the declaration is approved. The broker's and the
 * importer's records are on `s.after`; the declaration's own (the duty, the release, the disposal) on `s.declaration`.
 */
export function endingOf(st: Pick<State, "docs" | "orgs" | "people">, s: Shipment, now = clock()): EndStep[] {
  // (none in the MVP: the file's part ends with the declaration filed in the customs system)
  if (!afterFilingOn() || !isDeclared(s) || s.cancelled) return [];
  const d = s.declaration, after = s.after ?? {};
  const filed = d.state !== "approved";
  const out: EndStep[] = [];
  const rec = (r?: StepRecord) => (r ? { ref: r.ref, on: r.on, by: r.by, org: r.org } : undefined);
  /** refused goods: re-exported or destroyed, filed in the customs system, never released or free to sell */
  const disposal = (): EndStep => ({ id: "disposal", name: b("Re-export or destruction", "إعادة التصدير أو الإتلاف"), done: d.disposal?.how === "destroy" ? b("Destroyed under customs' supervision", "أُتلفت تحت إشراف الجمارك") : b("Re-export declared", "قُدّم بيان إعادة التصدير"),
    who: "broker", state: d.disposal ? "done" : "now", rec: d.disposal ? { ref: d.disposal.ref, on: d.disposal.on, by: d.disposal.by, org: d.disposal.org } : undefined,
    hint: b("Filed in the customs system, within the time the body gives", "تُقدَّم في النظام الجمركي خلال المهلة التي تحددها الجهة") });

  // each body's decision, in its own system (decisionOf)
  const bodies = deciders(st, s);
  const decisions = new Map(bodies.map((x) => [x.id, decisionOf(st, s, x)]));
  let refused: EndStep | undefined;
  for (const x of bodies) {
    const r = decisions.get(x.id), k = r?.kind, name = x.name;
    const what = k ? outcomeAt(x.id, k) : undefined;
    const refusal = !!k && isRefusal(k);
    // decided: it let the goods go (under undertaking, or to the licensed warehouse, a hold follows), or refused them; a
    // hold in quarantine, a treatment or a re-test keeps them held until its next decision
    const done = !!k && (lets(k) || refusal || finalAt(x.id, k));
    // (a desk may record its own first only where agencies act on Sila)
    const atDesk = agenciesAct() && !!x.org && s.customs.shared && !!s.customs.agencies?.includes(x.org.id);
    const step: EndStep = {
      id: `decision:${x.id}`, body: x.id, org: x.org?.id, who: "broker",
      name: spelled(fragment(msg("ending.endingOf.1", { v: { text: name } }))), done: b(`${name.en}: ${what?.en ?? ""}`, `${name.ar}: ${what?.ar ?? ""}`),
      state: done ? "done" : k ? "held" : filed ? "now" : "later",
      rec: r ? { ref: r.ref, on: r.on, by: r.by, org: r.org, what } : undefined,
      // a release under undertaking where its law has one
      says: [{ kind: "released", name: outcomeAt(x.id, "released") }, ...(DESK[x.id]?.outcomes.temporary ? [{ kind: "temporary" as const, name: outcomeAt(x.id, "temporary") }] : []), REFUSED],
      hint: atDesk ? spelled(renderBi(msg("ending.endingOf.2", { v: { text: name } })))
        : b("Recorded from its notice, with its reference", "يُسجَّل من إشعارها بمرجعه"),
    };
    out.push(step);
    if (refusal) refused = step;
  }

  // refused: the goods are re-exported or destroyed, not released
  if (refused) {
    out.push(disposal());
    return out;
  }

  // customs releases once every body has let the goods go (the duty is paid in the customs system, part of its release)
  const decided = out.filter((x) => x.id.startsWith("decision:")).every((x) => x.state === "done");
  const released = !!d.release;
  out.push({ id: "release", name: b("Customs release", "إفراج الجمارك"), done: b("Released by customs", "أفرجت الجمارك عن البضاعة"), who: "broker",
    state: released ? "done" : decided ? "now" : "later", rec: d.release ? { ref: d.release.ref, on: d.release.on, by: d.release.by, org: d.release.org } : undefined,
    hint: b("In the customs system, once the duty is paid and each authority concerned has released the goods", "في النظام الجمركي، بعد سداد الرسوم وإفراج كل جهة عن البضاعة") });
  out.push({ id: "gate", name: b("Gate pass", "تصريح الخروج"), done: b("Gate pass issued", "صدر تصريح الخروج"), who: "broker",
    state: after.gate ? "done" : released ? "now" : "later", rec: rec(after.gate),
    hint: b("The port lets the goods out on customs' release and the delivery order", "يُخرج الميناء البضاعة على إفراج الجمارك وإذن التسليم") });
  out.push({ id: "delivered", name: b("Goods received", "استلام البضاعة"), done: b("Goods received", "استُلمت البضاعة"), who: "importer",
    state: after.delivered ? "done" : after.gate ? "now" : "later", rec: rec(after.delivered),
    hint: b("At the importer's premises or its licensed warehouse", "في مقر المستورد أو مستودعه المرخص") });

  // the holds a decision leaves, by the body's law: the Ministry of Health's release to the licensed warehouse until its
  // permission to circulate, a release under undertaking until the results. Lifted as the decision was recorded: from
  // the body's notice, or by the body on its desk (its permission to circulate)
  for (const x of bodies) {
    const r = decisions.get(x.id), k = r?.kind;
    const lifted = after[`hold:${x.id}`] ?? (k === "circulation" && r ? { ...r, kind: "released" as const } : undefined);
    if (!lifted && !(k && lets(k) && !finalAt(x.id, k))) continue;
    const circulate = !!DESK[x.id]?.outcomes.circulation && k !== "temporary";
    const no = lifted?.kind === "refused";
    const step: EndStep = {
      id: `hold:${x.id}`, body: x.id, org: x.org?.id, who: "broker", state: lifted ? "done" : "held",
      name: circulate ? b("Permission to circulate", "تصريح التداول") : spelled(fragment(msg("ending.endingOf.3", { v: { text: x.name } }))),
      done: no ? spelled(fragment(msg("ending.endingOf.4", { v: { text: x.name } }))) : circulate ? b("Permitted to circulate", "صُرّح بتداولها") : spelled(fragment(msg("ending.endingOf.5", { v: { text: x.name } }))),
      rec: lifted ? { ref: lifted.ref, on: lifted.on, by: lifted.by, org: lifted.org } : undefined,
      says: [{ kind: "released", name: circulate ? b("Permitted to circulate", "صُرّح بتداولها") : b("Released", "أُفرج عنها") }, REFUSED],
      hint: circulate ? b("The goods stay in the licensed warehouse, not sold or circulated, until the Ministry permits it", "تبقى البضاعة في المستودع المرخص دون بيع أو تداول حتى تصرّح الوزارة")
        : b("Not sold or used until the results are in, under the undertaking", "لا تُباع ولا تُستعمل حتى صدور النتائج، بموجب التعهد"),
    };
    out.push(step);
    // the results refused the goods: re-exported or destroyed, never free to sell
    if (no) {
      out.push(disposal());
      return out;
    }
  }

  // the dated obligations of the bodies that act once the goods are here
  const n = numbersOn(s);
  const arrived = s.eta && hasArrived(s, now) ? s.eta : undefined;
  if (n.has(7)) {
    const from = after.delivered?.on;
    out.push({ id: "deposit", name: b("Deposit the printed matter", "إيداع المطبوعات"), done: b("Printed matter deposited", "أُودعت المطبوعات"), who: "importer",
      state: after.deposit ? "done" : after.delivered ? "now" : "later", rec: rec(after.deposit), due: from ? workingDaysAfter(from, 10) : undefined, cite: cite("moinfo-62-2023", "4"),
      hint: b("Notify the Ministry of Information and deposit a copy within ten working days of receiving the shipment; nothing circulates before", "إخطار وزارة الإعلام وإيداع نسخة خلال عشرة أيام عمل من استلام الشحنة؛ ولا يُتداول شيء قبل ذلك") });
  }
  if (n.has(19)) {
    out.push({ id: "antiquity", name: b("Report the antiquity", "الإبلاغ عن الأثر"), done: b("Antiquity reported", "أُبلغ عن الأثر"), who: "importer",
      state: after.antiquity ? "done" : arrived ? "now" : "later", rec: rec(after.antiquity), due: s.eta ? addDays(s.eta, 3) : undefined, cite: cite("kw-amiri-11-1960", "22"),
      hint: b("To the National Council for Culture, Arts and Letters within three days of its arrival", "إلى المجلس الوطني للثقافة والفنون والآداب خلال ثلاثة أيام من وصوله") });
  }
  // CITRA: the records kept for it, a standing obligation that doesn't hold the goods
  if (n.has(28)) out.push({ id: "records", keep: true, name: b("Keep the equipment's records", "الاحتفاظ بسجلات الأجهزة"), done: b("Records kept", "السجلات محفوظة"), who: "importer", state: "later",
    cite: cite("citra-153-2021", "15"), hint: b("The models, technical features, shipping details and serial numbers, given to CITRA on request", "الطرازات والخصائص الفنية وتفاصيل الشحن والأرقام المتسلسلة، تُقدَّم للهيئة عند طلبها") });

  // free to sell: released, received, every hold lifted and every dated obligation met
  const free = out.filter((x) => !x.keep).every((x) => x.state === "done");
  out.push({ id: "free", name: b("Free to sell", "حرة للبيع"), done: b("Free to sell", "حرة للبيع"), who: "importer", state: free ? "done" : "later",
    hint: b("Once released, received, and every hold and obligation is met", "بعد الإفراج والاستلام واستيفاء كل قيد والتزام") });
  return out;
}

/** The step in hand: the first not done that isn't waiting on a body. */
export const stepNow = (steps: EndStep[]) => steps.find((x) => x.state === "now");
