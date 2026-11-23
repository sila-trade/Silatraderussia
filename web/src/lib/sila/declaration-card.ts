import { HOME } from "./home";
import type { Bi } from "../i18n";
import { declarationStatusWords, deliveryOrderFirstWords, filingPackageWords, onlyLicensedWords, orderOnly } from "./broker-words";
import { declarationOf, declStage, hasArrived, isOpen } from "./engine";
import { agenciesOn } from "./env";
import { filingDocs, govChecks } from "./filing";
import type { Actor } from "./policy";
import { approveBlockers, prepareBlockers, refusals } from "./procedure";
import type { Blocker } from "./refuse";
import { isLicensed, teamOf } from "./roles";
import type { Shipment, State } from "./types";

// The broker's declaration sheet (broker/declaration/page.tsx), as the person at the brokerage reads it: where the
// declaration stands and who acts next, what holds the signing, what only flags, and the filing package. The sheet lays
// it out and decides nothing; the walks read the same with the page that draws it (page.ts), so the same scenario reads the same, for every
// brokerage (the owner, 5 November). The procedure's own records are under `data`.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** The declaration sheet for the person acting (`a`). */
/** What holds the signing, each said once: one by its reason (what stands and what to do), several by their facts with
 * what to do after them, once (D466). */
export function heldWords(held: Blocker[], todoSaid = false): Bi[] {
  // (what to do already said by the line above: each by its fact, D471)
  if (todoSaid) return held.map((x) => x.fact ?? x.reason);
  return held.length > 1 && held.some((x) => x.fact)
    ? [...held.map((x) => x.fact ?? x.reason), b("Approve the declaration once these are in", "يُعتمد البيان بعد ورودها كلها", "Утвердите декларацию после их поступления")]
    : held.map((x) => x.reason);
}
export function declarationCard(st: State, s: Shipment, a: Actor) {
  const d = declarationOf(s), person = st.people[a.person];
  const licensed = a.org === s.broker && isLicensed(person);
  // what the procedure still has open before preparing (procedure.ts): the broker may go ahead past it, and the file
  // records what was open
  const toPrepare = declStage(s) === "not_ready" ? prepareBlockers(st, s, a) : [];
  const approver = licensed || !person ? undefined : teamOf(st, person).find(isLicensed);
  // what holds the approval: the client's appointment for this shipment, a required document not in, a plain error a
  // check found, a document back for correction, the arrival date the transport document brings
  const toApprove = declStage(s) === "draft" ? approveBlockers(st, s, a) : [];
  // (a licensed broker's signing prepares and approves in one go: what would hold the approval holds the signing, the
  // delivery order by sea and air)
  const aheadAll = declStage(s) === "not_ready" && licensed && !refusals(toPrepare).length ? approveBlockers(st, { ...s, declaration: { ...d, state: "draft" } }, a) : [];
  const ahead = refusals(aheadAll);
  const held = [...refusals(toApprove), ...ahead].filter((x) => x.code !== "not_licensed");
  // a difference a check only flags: the licensed broker sees it before signing, and may approve past it, on the one-go
  // signing too (run G, 10 November: a container whose check digit fails, never shown before the broker signed)
  const flagged = [...toApprove, ...aheadAll].filter((x) => x.code === "flagged" || x.code === "to_confirm" || ((x.code === "missing" || x.code === "not_released") && !held.includes(x)));
  // by sea and air the customs system files it against the delivery order, which the shipping agent issues after arrival
  const noOrder = HOME.declaration.againstOrder && (declStage(s) === "draft" || declStage(s) === "not_ready") && s.mode !== "land" && s.checklist.some((i) => i.type === "DO" && isOpen(i));
  const refused = refusals(toPrepare);
  const checks = govChecks(s);
  // the documents the sheet lists as still open, and those of them that hold the signing: each said once, there (run I,
  // 10 November: three documents with the importer read twice, "you can approve and sign it now" above them while the
  // signing waited for them)
  // (and a check that fails, by its key: said in the list, never again under the signing step or in the filing package,
  // D433, found by the walks' check of this sheet as data)
  const listed = new Set(toPrepare.map((x) => x.on).filter(Boolean)), listedChecks = new Set(toPrepare.map((x) => x.check).filter(Boolean));
  const holding = new Set(held.map((x) => x.on).filter(Boolean)), holdingChecks = new Set(held.map((x) => x.check).filter(Boolean));
  const listedHold = toPrepare.some((x) => (!!x.on && holding.has(x.on)) || (!!x.check && holdingChecks.has(x.check)));
  const saidAbove = (x: { on?: string; check?: string }) => (!!x.on && listed.has(x.on)) || (!!x.check && listedChecks.has(x.check));
  const flaggedChecks = new Set(flagged.filter((x) => !saidAbove(x)).map((x) => x.check).filter(Boolean));
  return {
    data: { toPrepare, held, flagged },
    licensed,
    // where the declaration stands, in one line: who acts next
    status: declarationStatusWords(s, { licensed, held: held.map((x) => x.code), toPrepare: toPrepare.length, approver: approver?.name }),
    // what is still open before it is prepared, and what that means for this person
    open: toPrepare.length ? {
      sub: b(`${refused.length || (licensed && listedHold) ? "Signing waits for these." : licensed && held.length ? "Signing doesn't wait for these." : licensed ? "You can approve and sign it now, or once these are in." : "You can send it to a licensed broker now, or once these are in."}${agenciesOn() ? " An agency's release comes after the declaration." : ""}`,
        `${refused.length || (licensed && listedHold) ? "ينتظر التوقيع ما يلي." : licensed && held.length ? "لا ينتظر التوقيع ما يلي." : licensed ? "يمكنكم اعتماد البيان وتوقيعه الآن أو بعد ورود ما يلي." : "يمكنكم إرساله إلى مخلّص مرخّص الآن أو بعد ورود ما يلي."}${agenciesOn() ? " ويأتي إفراج الجهات بعد البيان." : ""}`, `${refused.length || (licensed && listedHold) ? "Подписание ждет этого." : licensed && held.length ? "Подписание этого не ждет." : licensed ? "Вы можете утвердить и подписать ее сейчас или после их поступления." : "Вы можете отправить ее таможенному представителю сейчас или после их поступления."}${agenciesOn() ? " Разрешение контролирующего органа следует после декларации." : ""}`),
      reasons: toPrepare.map((x) => x.reason),
    } : undefined,
    // the step to approve and sign: to a licensed broker, what holds it and what only flags; to a colleague without the
    // licence, who signs it
    sign: licensed ? {
      // (with something still holding it, the delivery order not issued yet, never "every document is in" above it: run H,
      // D381)
      lead: refused.length ? refused[0].reason : !toPrepare.length && !held.length ? b("Every document is in and checked. Review what you sign: the values and the documents as filed.", "اكتملت المستندات وفُحصت كلها. راجعوا ما توقّعونه: القيم والمستندات كما تُقدَّم.", "Все документы получены и проверены. Проверьте то, что подписываете: значения и документы в поданном виде.")
        : !toPrepare.length ? b("The other documents are in and checked. Review what you sign: the values and the documents as filed.", "وردت المستندات الأخرى وفُحصت. راجعوا ما توقّعونه: القيم والمستندات كما تُقدَّم.", "Остальные документы получены и проверены. Проверьте то, что подписываете: значения и документы в поданном виде.") : b("What's still open is listed on this sheet: sign once it's in.", "ما لم يكتمل مذكور في هذه الورقة: وقّعوا بعد اكتماله.", "Что еще открыто, указано в этом листе: подпишите после поступления."),
      // (several holding it: each one's fact, and what to do said once; one only flagged: its fact, as signing doesn't wait
      // for it. Each read "… Approve the declaration once it is in", and an optional document said so under "Signing
      // doesn't wait for these": release run 353's walks, D466)
      // (the delivery order alone: the line above says to approve once it is in, D471)
      held: heldWords(held.filter((x) => !saidAbove(x)), orderOnly(held.map((x) => x.code))), flagged: flagged.filter((x) => !saidAbove(x)).map((x) => x.fact ?? x.reason),
      orderFirst: !held.length && noOrder ? deliveryOrderFirstWords(st, s, hasArrived(s)) : undefined,
    } : undefined,
    unlicensed: licensed ? undefined : declStage(s) === "draft" ? onlyLicensedWords(approver?.name) : b("Only a licensed broker approves and signs it.", "لا يعتمده ويوقّعه إلا مخلّص مرخّص.", "Утверждает и подписывает ее только таможенный представитель."),
    // the filing package: the documents attached, the checks that pass and those to note
    package: filingPackageWords(st, s, { attached: filingDocs(st, s).length, passed: checks.filter((c) => c.state === "pass").length, toNote: checks.filter((c) => c.state !== "pass").length }),
    // each check to note with what it found: its name alone reads as passed ("Transport references are well formed"
    // beside a container whose check digit fails)
    // (a check the sheet already names as still open, or as holding the signing, is said there: D433)
    // (nor one the signing step flags, the licensed broker deciding there whether to sign past it: the exceptions in the
    // walks, an invoice's origin or codes other than the file's said under both, D807)
    notes: checks.filter((c) => c.state !== "pass" && !listedChecks.has(c.key) && !(licensed && (holdingChecks.has(c.key) || flaggedChecks.has(c.key)))).map((c) => ({ key: c.key, state: c.state, label: c.label, found: c.detail })),
  };
}
