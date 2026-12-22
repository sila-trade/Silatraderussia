"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { verifiedAccounts } from "@/lib/sila/kyb";
import { Fragment, useState } from "react";
import { Check, ChevronDown, Circle, FileStack, FileText, FileUp, Landmark, PackageCheck, Printer, Send } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { clock } from "@/lib/sila/env";
import { actMatures, adviceWords, answerLine,  answerCollectionWords,   collectionTermsLine, collectionTermsWords, decisionWords,  goodsAtBankWords, goodsInstructionWords, instructBankWords, instructionLine, presentationAnswerWords, presentSetWords, receiveOriginalsWords, recordActWords, sendAdviceWords, sendOriginalsWords,  toBankLabel, unpaidDo, waiverAnswerWords } from "@/lib/sila/bank-words";
import { actName, honourOf, chargesOnImporter, instructionChoices, protestOnReturn, callsOnFile, DISPOSAL, dueFrom, importerAsk, maturityDiffers, nextActs, presetAct, SHORT, shortAdviceOk, shortDue, shortOwed, tenorText, unpaidInstruction, eucp } from "@/lib/sila/bank";
import { DOC, docAs, paymentOf } from "@/lib/sila/catalog";
import type { Me } from "@/lib/sila/me";
import {      canAnswerCollection,   canDeclineAmendment, canDeclineCredit,   canReleaseGoods } from "@/lib/sila/policy";
import { sendSetOriginals, receiveOriginals, answerCollection, honourCollection, refuseCollection, signedAct, runSigned } from "@/lib/sila/store";
import { SHORTS, type BankAct, type BankActKind, type BankSet, type CollectionInstruction, type Disposal, type Shipment, type Short, type UnpaidInstruction } from "@/lib/sila/types";
import { SignDrawer } from "../sign-drawer";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, CardHeader, cx, DayInput, field, label, Modal, Select } from "../ui";
import { bankSetHref, planBi } from "@/lib/sila/plan";
import { goodsAtBankCard, leftUnderLead, linksInStep } from "@/lib/sila/file-page";
import { BlockHeader, wordsOf } from "./page-block";
import type { PageBlock } from "@/lib/sila/page";
import { collectionInstructionCard, type CollectionInstructionCard } from "@/lib/sila/party-cards";
import { amendmentCard, collectionCard, collectionStepList, presentedCard, receiptOf, setCard } from "@/lib/sila/bank-card";
import { StillNeeded, useNow, useSay, WithRefs } from "./bits";
import { tidy, type Bi, listBi } from "@/lib/i18n";
import { MetaLine, StepList, type Step } from "./steps";
import { DocModal } from "./paper";
import { TermHelp } from "./explain";
import { AddDocument } from "./add-document";
import { BANK_ACTS_UI } from "@/lib/sila/bank-ui";
import { UI } from "@/lib/sila/ui-words";
import { rowDocId } from "@/lib/sila/rows";
import { actsOf, lastAct, instructionOf, adviceOf, amendmentOf, bankHoldOf, holdingBank, holdInstruction, holdReleased, maturityAnswer } from "@/lib/sila/money";

const signer = (me: Me) => ({ name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country });

/**
 * A set's way through the banks, for everyone who sees it: presented to the buyer's bank (through the seller's own),
 * then each act that bank recorded with its reference. The seller presents it from here; the bank records its acts.
 */
export function SetAtBank({ s, me, set, block }: { s: Shipment; me: Me; set: BankSet; block: PageBlock }) {
  const say = useSay();
  // the forms the reader may use: the rules core decides (bank-card.ts setCard); what the card says, row by row, is the
  // page's model (set-page.ts bankSetPage), said once there
  const m = setCard(me.st, s, set, me.org.id, me.actor);
  if (!m) return null;
  const rows = (block.rows ?? []).filter((r) => r.kind !== "terms" && r.kind !== "instruction");
  const terms = block.rows?.find((r) => r.kind === "terms"), instruction = block.rows?.find((r) => r.kind === "instruction");
  const Icon = ({ kind }: { kind?: string }) => { const I = kind === "presented" ? Send : kind === "originals sent" ? PackageCheck : kind === "advice" ? FileText : kind === "replaced" ? FileStack : Landmark;
    return <I className="mt-0.5 size-4 shrink-0 text-faint" />; };
  return (
    <Card className="mb-6 print:hidden">
      <BlockHeader title={block.title} sub={block.line} action={m.present ? <PresentButton s={s} me={me} set={set} /> : undefined} />
      {rows.length > 0 && (
        <ol className="divide-y divide-line">
          {rows.map((r, i) => (
            <li key={i} className="flex items-start gap-3 px-5 py-3 text-[13px]">
              <Icon kind={r.kind} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 font-medium">{say(r.heading)}
                  {r.kind?.startsWith("refused") && <Badge tone="bad">{say(BANK_ACTS_UI.refused)}</Badge>}
                  {r.kind?.startsWith("released") && <Badge tone="ok">{say(BANK_ACTS_UI.released)}</Badge>}
                </div>
                {r.meta && <div className="text-[12.5px] text-muted"><MetaLine m={r.meta} /></div>}
                {r.line && <div className="text-[12.5px] text-muted">{say(r.line)}</div>}
                {r.more?.map((x, j) => <p key={j} className="mt-1 text-[12.5px] text-fg">{say(x)}</p>)}
              </div>
              {(r.kind === "advice" || r.kind?.endsWith("with advice")) && <AdviceOpen s={s} me={me} set={set} />}
            </li>
          ))}
        </ol>
      )}
      {/* the seller's instruction is for its bank: the importer sees what it is asked (the amount, the charges, the tenor) */}
      {terms && (
        <p className="border-t border-line px-5 py-3 text-[13px]"><span className="font-medium">{say(terms.heading)}: </span>{terms.line && say(terms.line)}
          {/* (the seller's other instructions, as it wrote them) */}
          {s.collectionTerms?.other && <span className="mt-1 block"><span className="font-medium">{say(BANK_ACTS_UI.otherInstructions)}: </span><bdi className="whitespace-pre-line">{s.collectionTerms.other}</bdi></span>}
        </p>
      )}
      {instruction && <p className="border-t border-line px-5 py-3 text-[13px]"><span className="font-medium">{say(instruction.heading)}: </span>{instruction.line && say(instruction.line)} <span className="text-muted">· <MetaLine m={instruction.meta} /></span></p>}
      {m.sendAdvice && <SendAdvice s={s} me={me} set={set} />}
      {m.sendOriginals && <SendOriginalsForm s={s} me={me} set={set} />}
      {m.receiveOriginals && <ReceiveOriginalsForm s={s} me={me} set={set} />}
      {m.acts.length > 0 && <RecordAct s={s} me={me} set={set} acts={m.acts} />}
      {/* (a new form for each instruction: the last one's note and choice never carry into the next; manual run E6, F8) */}
      {m.instruct && <InstructBank key={`${instructionOf(set)?.at ?? "-"}${(actsOf(set) ?? []).length}`} s={s} me={me} set={set} />}
      {m.waiver && <WaiverAnswer s={s} me={me} set={set} />}
      {m.presentation && <PresentationAnswer s={s} me={me} set={set} />}
      {block.text?.map((x, i) => <p key={i} className="border-t border-line px-5 py-3.5 text-[13px] text-muted">{say(x)}</p>)}
    </Card>
  );
}

/** The seller records sending the set's originals to the importer's bank: the courier and its tracking number. */
/** The seller records the originals it sends the bank. `bare` on the file's page, where its lead says what to send and
 * by when: the form's own heading and line said it again under it (run L1 on Test, 11 November). */
export function SendOriginalsForm({ s, me, set, bare }: { s: Shipment; me: Me; set: BankSet; bare?: boolean }) {
  const say = useSay();
  const [courier, setCourier] = useState("");
  const [ref, setRef] = useState("");
  // (what the collecting bank advised it lacks, URC 522 Art. 12(a))
  const owed = shortOwed(set), w = sendOriginalsWords(me.st, s, set);
  const fields = <>
      <div className="mt-3 grid max-w-lg gap-3 sm:grid-cols-2">
        <div><label className={label} htmlFor={`oc-${set.id}`}>{say(BANK_ACTS_UI.courier)}</label><input id={`oc-${set.id}`} value={courier} maxLength={80} onChange={(e) => setCourier(e.target.value)} className={field} /></div>
        <div><label className={label} htmlFor={`ot-${set.id}`}>{say(BANK_ACTS_UI.trackingNumber)}</label><input id={`ot-${set.id}`} value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
      </div>
      <button disabled={!courier.trim()} onClick={() => sendSetOriginals(me.actor, s.id, set.id, courier.trim(), ref.trim())} className={cx(btn.primary, "mt-3")}>{say(BANK_ACTS_UI.recordSendingThem)}</button></>;
  // under eUCP the documents in Sila are the presentation: paper beside them is the seller's choice, folded away
  if (!owed && s.payment === "lc" && eucp(me.st, s)) return (
    <details id="set-originals" className="border-t border-line px-5 py-4">
      <summary className="cursor-pointer text-[13px] font-medium text-accent-text">{say(w.also)}</summary>
      <p className="mt-2 text-[12.5px] text-muted">{say(BANK_ACTS_UI.underEucpTheDocumentsPresented)}</p>
      {fields}
    </details>);
  return (
    <div id="set-originals" className="border-t border-line px-5 py-4">
      {!bare && <h3 className="text-[13.5px] font-semibold">{say(w.title)}</h3>}
      {!bare && <p className="mt-0.5 text-[12.5px] text-muted">{say(w.sub)}</p>}
      {fields}
    </div>
  );
}

/** The importer's bank records the set's originals received, under its own reference; then it examines or presents them. */
function ReceiveOriginalsForm({ s, me, set, bare }: { s: Shipment; me: Me; set: BankSet; bare?: boolean }) {
  const { L } = useT();
  const say = useSay();
  const [ref, setRef] = useState("");
  // a collecting bank checks the documents against the collection instruction's list, and names any missing or other
  // than listed (URC 522 Art. 12(a)); the rest are received as listed
  const [how, setHow] = useState<Record<string, Short | "">>({});
  const [note, setNote] = useState<Record<string, string>>({});
  const later = shortDue(set), listing = s.payment === "cad" && !later, w = receiveOriginalsWords(me.st, s, set, bare);
  const short = Object.entries(how).filter(([, v]) => !!v).map(([doc, v]) => ({ doc, how: v as Short, ...(v === "other" ? { note: (note[doc] ?? "").trim() } : {}) }));
  return (
    <div className={bare ? "" : "border-t border-line px-5 py-4"}>
      {w.title && <h3 className="text-[13.5px] font-semibold">{L(w.title)}</h3>}
      {w.sub && <p className="mt-0.5 text-[12.5px] text-muted">{L(w.sub)}</p>}
      {listing && <details className="mt-3 max-w-lg">
        <summary className="cursor-pointer text-[12.5px] font-medium text-accent">{say(BANK_ACTS_UI.notAllAsTheCollection)}</summary>
        <ul className="mt-2 divide-y divide-line rounded-md border border-line">
          {set.docs.map((id) => { const d = me.st.docs[id]; return d ? (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[12.5px]">
              <span className="min-w-0">{L(docAs(s, d))}{d.number ? <span className="ltr font-mono text-muted"> {d.number}</span> : null}</span>
              <Select aria-label={L(docAs(s, d))} value={how[id] ?? ""} onChange={(e) => setHow({ ...how, [id]: e.target.value as Short | "" })} className={cx(field, "w-auto py-1 text-[12.5px]")}>
                <option value="">{say(BANK_ACTS_UI.asListed)}</option>
                {SHORTS.map((k) => <option key={k} value={k}>{L(SHORT[k])}</option>)}
              </Select>
              {/* (other than listed: how, in the bank's words, as it advises it) */}
              {how[id] === "other" && <input aria-label={say(BANK_ACTS_UI.howItDiffers)} placeholder={say(BANK_ACTS_UI.howItDiffers)} value={note[id] ?? ""} maxLength={200} onChange={(e) => setNote({ ...note, [id]: e.target.value })} className={cx(field, "basis-full py-1 text-[12.5px]")} />}
            </li>) : null; })}
        </ul>
        <p className="mt-1.5 text-[12px] text-muted">{say(BANK_ACTS_UI.theSellerHearsItAt)}</p>
      </details>}
      <div className="mt-3 max-w-sm"><label className={label} htmlFor={`or-${set.id}`}>{say(BANK_ACTS_UI.yourReference)}</label><input id={`or-${set.id}`} value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
      <button disabled={!shortAdviceOk(set.docs, short) || !ref.trim()} onClick={() => receiveOriginals(me.actor, s.id, set.id, ref.trim(), short)} className={cx(btn.primary, "mt-3")}>{short.length ? say(BANK_ACTS_UI.recordThemReceivedAndAdvise) : say(BANK_ACTS_UI.recordThemReceived)}</button>
    </div>
  );
}

/** The importer's record of what it did at the bank (or its refusal), as one line among the bank's acts. */
/** The bank's advice on the set: its own document, to open as the bank issued it. */
function AdviceOpen({ s, me, set }: { s: Shipment; me: Me; set: BankSet }) {
  const [view, setView] = useState(false);
  const say = useSay();
  const adv = adviceOf(set), w = adviceWords(me.st, s, set);
  if (!adv?.doc || !w || !me.st.docs[adv.doc]) return null;
  return <>
    <button onClick={() => setView(true)} className={cx(btn.secondary, "shrink-0 px-3 py-1.5 text-[12.5px]")}>{say(w.open)}</button>
    <DocModal docId={view ? adv.doc : null} st={me.st} me={me} onClose={() => setView(false)} />
  </>;
}

/**
 * The importer's bank sends its advice: its own document, uploaded as its system issues it, with what it asks read into
 * the form and confirmed. Under a collection it presents the documents to the importer (again, on the seller's new
 * terms); a new one takes the last one's place while the importer hasn't answered.
 */
function SendAdvice({ s, me, set, bare }: { s: Shipment; me: Me; set: BankSet; bare?: boolean }) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const buyer = L(me.st.orgs[s.importer]?.short ?? { en: "" });
  const presenting = s.payment === "cad" && nextActs(s, set, me.st.bankSets).includes("presented");
  const w = sendAdviceWords(me.st, s, set);
  return (
    <div id={bare ? undefined : "advice"} className={bare ? "mt-2" : "border-t border-line px-5 py-4"}>
      {!bare && <h3 className="text-[13.5px] font-semibold">{say(w.title)}</h3>}
      {(!bare || w.anew) && <p className="mt-0.5 text-[12.5px] text-muted">{say(w.sub)}</p>}
      <button onClick={() => setOpen(true)} className={cx(adviceOf(set) && !presenting ? btn.secondary : btn.primary, bare ? "mt-2" : "mt-3")}><FileUp className="size-4" />{say(w.button)}</button>
      <AddDocument s={s} me={me} open={open} onClose={() => setOpen(false)} send={{
        type: "BANKADV", title: say(w.sheetTitle),
        // (named as what it is: a request for payment or for acceptance, or the trust receipt)
        name: say(w.sheetName),
        ...(w.about ? { about: say(w.about) } : {}),
        fields: [{ label: say(BANK_ACTS_UI.set), value: set.id, mono: true }, { label: say(BANK_ACTS_UI.shipment), value: s.id, mono: true }, { label: say(BANK_ACTS_UI.to), value: buyer },
          ...(w.withIt ? [{ label: say(BANK_ACTS_UI.withIt), value: say(w.withIt) }] : [])],
        act: (file, entered) => signedAct("sendAdvice", s.id, set.id, file, entered) }} />
    </div>
  );
}

/**
 * What the importer's bank asks of it, as the bank's advice states it: the bill to pay, or the draft to accept. The
 * importer pays (or signs the draft) through the bank, never in Sila, and marks it done here; the bank confirms it and
 * releases the documents. Or, under a collection, it refuses them with its reasons (URC 522 Art. 26(c)(iii)).
 */
function PresentationAnswer({ s, me, set }: { s: Shipment; me: Me; set: BankSet }) {
  const say = useSay();
  const st = me.st, ask = importerAsk(s, set);
  const [mode, setMode] = useState<"" | "done" | "refuse">("");
  const [why, setWhy] = useState("");
  const w = presentationAnswerWords(st, s, set);
  if (!ask || !w) return null;
  const said = ask === "maturity" ? maturityAnswer(set) : set.drawee;
  const refusable = ask !== "settle" && !said;
  const refuse = say(w.refuse), mark = say(w.mark);
  const refuseBox = mode === "refuse" && <div className="mt-3"><label className={label} htmlFor={`why-${set.id}`}>{say(w.why)}</label><textarea id={`why-${set.id}`} rows={3} value={why} onChange={(e) => setWhy(e.target.value)} className={field} /></div>;
  const refuseButtons = <>
    <button disabled={!why.trim()} onClick={() => { refuseCollection(me.actor, s.id, set.id, why.trim()); setMode(""); setWhy(""); }} className={btn.danger}>{say(w.sendTo)}</button>
    <button onClick={() => { setMode(""); setWhy(""); }} className={btn.ghost}>{say(UI.cancel)}</button>
  </>;
  // no advice yet: nothing to pay against (the accepted draft at maturity is paid on the advice given with it)
  if (w.waiting) return (
    <div className="border-t border-line px-5 py-4">
      <h3 className="text-[13.5px] font-semibold">{say(w.waiting.title)}</h3>
      <p className="mt-1 text-[12.5px] text-muted">{say(w.waiting.body)}</p>
      {refuseBox}
      {refusable && <div className="mt-3 flex flex-wrap gap-2">{mode === "refuse" ? refuseButtons : <button onClick={() => setMode("refuse")} className={btn.secondary}>{refuse}</button>}</div>}
    </div>
  );
  // (no day asked: the day the importer marks it is the day recorded, the owner's decision of 5 November, RUN-PLAN 6)
  return (
    <div className="border-t border-line px-5 py-4">
      {w.refused && <p className="mb-2 text-[13px] font-medium">{say(w.refused)}</p>}
      {answerLine(w, mode) && <p className="text-[13px]">{say(answerLine(w, mode)!)}</p>}
      {refuseBox}
      <div className="mt-3 flex flex-wrap gap-2">
        {mode === "" ? <>
          <button onClick={() => setMode("done")} className={btn.primary}>{mark}</button>
          {refusable && <button onClick={() => setMode("refuse")} className={btn.secondary}>{refuse}</button>}
        </> : mode === "refuse" ? refuseButtons : <>
          <button onClick={() => { honourCollection(me.actor, s.id, set.id); setMode(""); }} className={btn.primary}>{say(BANK_ACTS_UI.confirm)}</button>
          <button onClick={() => setMode("")} className={btn.ghost}>{say(UI.cancel)}</button>
        </>}
      </div>
    </div>
  );
}

/** The seller's collection instruction as the collecting bank acts on it: proceeds, charges, protest, unpaid, tenor. */
function TermsLine({ s, bare }: { s: Shipment; bare?: boolean }) {
  const say = useSay();
  const k = s.collectionTerms!;
  // (bare: under its own heading, which names it already)
  return (
    <p className="border-t border-line px-5 py-3 text-[13px]">{!bare && <span className="font-medium">{say(BANK_ACTS_UI.collectionInstruction)}: </span>}
      {say(collectionTermsLine(s, bare))}
      {/* (the seller's other instructions, as it wrote them) */}
      {k.other && <span className="mt-1 block"><span className="font-medium">{say(BANK_ACTS_UI.otherInstructions)}: </span><bdi className="whitespace-pre-line">{k.other}</bdi></span>}
    </p>
  );
}

/**
 * The seller instructs its collecting bank once the collection went unpaid (URC 522 Art. 26(c)(iii)), as its own bank
 * would on its behalf: hold the documents while the importer may still pay, present them again on new terms, release
 * them to another party it names, return them, or have the draft protested and return it.
 */
function InstructBank({ s, me, set }: { s: Shipment; me: Me; set: BankSet }) {
  const { L } = useT();
  const say = useSay();
  const st = me.st;
  // (the seller's own decision, as the bank's are its: nothing chosen for it, bank.ts instructionChoices)
  const { kinds, start } = instructionChoices(st, set);
  const [kind, setKind] = useState<UnpaidInstruction | undefined>(start);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [waive, setWaive] = useState(false);
  const [to, setTo] = useState("");
  // released to the importer itself, the drawee, or to another party the seller names
  const [toBuyer, setToBuyer] = useState<boolean | undefined>(undefined);
  const [against, setAgainst] = useState("");
  const [signing, setSigning] = useState(false);
  const bank = L(st.orgs[set.to ?? ""]?.short ?? { en: "" }), w = instructBankWords(st, s, set);
  const full = dueFrom(st, set);
  const n = (x: string) => (x.trim() ? Number(x) : undefined);
  const amt = n(amount), pay = n(against);
  const ok = !kind ? false : kind === "amend" ? (amt !== undefined ? amt > 0 && (full?.total === undefined || amt <= full.total) : waive)
    : kind === "deliver" ? (toBuyer === true || (toBuyer === false && !!to.trim())) && (pay === undefined || pay > 0) : true;
  const buyer = L(st.orgs[s.importer]?.name ?? { en: "" });
  const terms = { ...(kind === "amend" && amt !== undefined ? { amount: amt } : {}), ...(kind === "amend" && waive ? { waiveCharges: true } : {}),
    ...(kind === "deliver" ? { ...(toBuyer ? { drawee: true as const, to: buyer } : { to: to.trim() }), ...(pay !== undefined ? { against: pay } : {}) } : {}) };
  const what = kind ? say(instructionLine(st, s, set, { kind, at: "", by: "", ...terms })) : undefined;
  return (
    <div className="border-t border-line px-5 py-4">
      <h3 className="text-[13.5px] font-semibold">{say(w.title)}</h3>
      <p className="mt-0.5 text-[12.5px] text-muted">{say(w.sub)}</p>
      <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={signer(me)} act={() => signedAct("instructCollection", s.id, set.id, kind!, note, terms)}
        title={say(w.signTitle)}
        fields={[
          { label: say(BANK_ACTS_UI.set), value: set.id, mono: true },
          { label: say(BANK_ACTS_UI.bank), value: bank },
          { label: say(BANK_ACTS_UI.instruction), value: what ?? "" },
          ...(note.trim() ? [{ label: say(BANK_ACTS_UI.note), value: note.trim() }] : []),
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndSend)}
        onSigned={(a) => { if (kind) runSigned(me.actor, a); setSigning(false); }} />
      <div className="mt-3 flex flex-wrap gap-2">
        {kinds.map((k) => <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={cx(kind === k ? btn.primary : btn.secondary, "px-3 py-1.5")}>{say(w.kinds[k])}</button>)}
      </div>
      {kind === "amend" && (
        <div className="mt-3 grid max-w-lg gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="ins-amt">{say(w.newAmount)}</label><input id="ins-amt" type="number" min="0" step="0.01" inputMode="decimal" value={amount} placeholder={full?.total !== undefined ? String(full.total) : ""} onChange={(e) => setAmount(e.target.value)} className={cx(field, "ltr")} /></div>
          {chargesOnImporter(s, set) && <label className="flex items-center gap-2.5 self-end pb-2 text-[13px]"><input type="checkbox" checked={waive} onChange={(e) => setWaive(e.target.checked)} className="size-4 accent-sea-500" />{say(BANK_ACTS_UI.waiveTheCollectionCharges)}</label>}
        </div>
      )}
      {kind === "deliver" && (
        <div className="mt-3 grid max-w-lg gap-3 sm:grid-cols-2">
          <fieldset className="space-y-1.5 sm:col-span-2"><legend className={label}>{say(BANK_ACTS_UI.releaseTo)}</legend>
            <label className="flex items-center gap-2.5 text-[13px]"><input type="radio" name="ins-whom" checked={toBuyer === true} onChange={() => setToBuyer(true)} className="size-4 accent-sea-500" />{buyer}</label>
            <label className="flex items-center gap-2.5 text-[13px]"><input type="radio" name="ins-whom" checked={toBuyer === false} onChange={() => setToBuyer(false)} className="size-4 accent-sea-500" />{say(BANK_ACTS_UI.anotherParty)}</label></fieldset>
          {toBuyer === false && <div className="sm:col-span-2"><label className={label} htmlFor="ins-to">{say(BANK_ACTS_UI.itsNameAndAddress)}</label><input id="ins-to" value={to} maxLength={200} onChange={(e) => setTo(e.target.value)} className={field} /></div>}
          <div><label className={label} htmlFor="ins-pay">{say(w.against)}</label><input id="ins-pay" type="number" min="0" step="0.01" inputMode="decimal" value={against} onChange={(e) => setAgainst(e.target.value)} className={cx(field, "ltr")} /><p className="mt-1 text-[12px] text-muted">{say(BANK_ACTS_UI.leaveItEmptyToRelease)}</p></div>
        </div>
      )}
      <div className="mt-3 max-w-lg"><label htmlFor="ins-note" className={label}>{say(BANK_ACTS_UI.noteToTheBankOptional)}</label><input id="ins-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className={field} /></div>
      {what && <p className="mt-3 text-[13px]">{what}.</p>}
      <button disabled={!ok} onClick={() => setSigning(true)} className={cx(btn.primary, "mt-3")}>{say(BANK_ACTS_UI.sendTheInstruction)}</button>
    </div>
  );
}

/**
 * The seller instructs the bank its goods are consigned to, once its collection with it ended unpaid and the documents
 * went back: release them to a party it names (the importer, if it pays after all, or another buyer), or keep them at its
 * disposal. Signed, as its instruction on the collection is (URC 522 Art. 10; owner, 13 November).
 */
export function InstructGoods({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const say = useSay();
  const w = goodsInstructionWords(me.st, s);
  const ins = holdInstruction(s);
  const [kind, setKind] = useState<"release" | "keep">(ins?.kind ?? "release");
  const [to, setTo] = useState(ins?.to ?? say(w.importer));
  const [signing, setSigning] = useState(false);
  const ok = kind === "keep" || !!to.trim();
  return (
    <Modal open={open} onClose={onClose} title={say(w.title)}
      footer={<button disabled={!ok} onClick={() => setSigning(true)} className={btn.primary}>{say(BANK_ACTS_UI.sendTheInstruction)}</button>}>
      <p className="text-[13px] text-muted">{say(w.sub)}</p>
      <fieldset className="mt-3 space-y-1.5">
        <label className="flex items-center gap-2.5 text-[13px]"><input type="radio" name="gi-kind" checked={kind === "release"} onChange={() => setKind("release")} className="size-4 accent-sea-500" />{say(w.release)}</label>
        <label className="flex items-center gap-2.5 text-[13px]"><input type="radio" name="gi-kind" checked={kind === "keep"} onChange={() => setKind("keep")} className="size-4 accent-sea-500" />{say(w.keep)}</label>
      </fieldset>
      {kind === "release" && <div className="mt-3 max-w-lg"><label className={label} htmlFor="gi-to">{say(w.to)}</label><input id="gi-to" value={to} maxLength={200} onChange={(e) => setTo(e.target.value)} className={field} /></div>}
      <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={signer(me)} act={() => signedAct("instructBankOnGoods", s.id, kind, kind === "release" ? to.trim() : undefined)}
        title={say(w.signTitle)}
        fields={[
          { label: say(BANK_ACTS_UI.shipment), value: s.id, mono: true },
          { label: say(BANK_ACTS_UI.instruction), value: say(w.what(kind, to.trim())) },
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndSend)}
        onSigned={(a) => { runSigned(me.actor, a); setSigning(false); onClose(); }} />
    </Modal>
  );
}

/** The seller's collection instruction (URC 522 Art. 4), given before its documents go for collection. */
export function CollectionTerms({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  const k = s.collectionTerms;
  // the proceeds go to an account Sila verified for the seller when it has any: named among them, never typed (the
  // owner, 3 November); the file's named account first
  const verified = verifiedAccounts(me.st.orgs[s.exporter]);
  // (one verified account is no choice; among several, the seller picks: none chosen for it, manual run E5)
  const only = verified.length === 1 ? verified[0].iban : "";
  const [account, setAccount] = useState(k?.account ?? s.sellerAccount ?? only);
  const [remitting, setRemitting] = useState(k?.remitting ?? "");
  const [charges, setCharges] = useState<"drawee" | "drawer">(k?.charges ?? "drawer");
  const [protest, setProtest] = useState(k?.protest ?? false);
  const [onUnpaid, setOnUnpaid] = useState<CollectionInstruction>(k?.onUnpaid ?? "hold");
  const [days, setDays] = useState(k?.tenor ? String(k.tenor.days) : "");
  const [from, setFrom] = useState<"sight" | "bl">(k?.tenor?.from ?? "sight");
  const [other, setOther] = useState(k?.other ?? "");
  const [signing, setSigning] = useState(false);
  // given, it shows as one line; "Change" opens the form again while it can still change
  const [editing, setEditing] = useState(false);
  // (the card as the page model has it: party-cards.ts collectionInstructionCard; open for a change, the form's own words)
  const c = (card as CollectionInstructionCard | undefined) ?? collectionInstructionCard(me.st, s, me.actor);
  if (!c) return null;
  const can = c.data.can, da = s.collection === "da";
  // (a protest is of a bill of exchange: none to protest where the collection has no draft)
  // (under D/P, a sight draft the seller added to the file)
  const draft = da || s.checklist.some((i) => i.type === "BOE") || s.docs.some((id) => me.st.docs[id]?.type === "BOE");
  // (given with the documents, once the deal stands and the bank that collects is named: canSetCollectionTerms)
  const w = collectionTermsWords(me.st, s, { can, editing }), sub = editing ? w.sub : c.sub;
  const opt = (on: boolean, pick: () => void, text: string) => <button type="button" onClick={pick} aria-pressed={on} className={cx(on ? btn.primary : btn.secondary, "px-3 py-1.5")}>{text}</button>;
  return (
    <Card className="mt-6">
      <CardHeader title={say(c.title)} sub={sub && say(sub)}
        action={k && can && !editing ? <button onClick={() => setEditing(true)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}>{say(BANK_ACTS_UI.change)}</button> : undefined} />
      {can && (!k || editing) ? (
        <div className="space-y-4 px-5 py-4 text-[13px]">
          <div className="flex flex-wrap gap-3">
            <div className="w-64"><label htmlFor="ct-account" className={label}>{say(BANK_ACTS_UI.accountForTheProceeds)}</label>
              {verified.length
                ? <Select id="ct-account" value={account} onChange={(e) => { setAccount(e.target.value); const v = verified.find((x) => x.iban === e.target.value); if (v?.bank) setRemitting(v.bank); }} className={cx(field, "ltr")}>{verified.map((x) => <option key={x.iban} value={x.iban}>{x.iban}{x.bank ? ` · ${x.bank}` : ""}</option>)}</Select>
                : <><input id="ct-account" value={account} onChange={(e) => setAccount(e.target.value)} className={cx(field, "ltr")} /><p className="mt-1 text-[12px] text-muted">{say(BANK_ACTS_UI.silaHasnTVerifiedAn)}</p></>}</div>
            <div className="w-64"><label htmlFor="ct-bank" className={label}>{say(BANK_ACTS_UI.yourBankOptional)}</label><input id="ct-bank" value={remitting} onChange={(e) => setRemitting(e.target.value)} maxLength={120} className={field} /></div>
          </div>
          <div><div className={label}>{say(BANK_ACTS_UI.collectionCharges)}</div><div className="flex flex-wrap gap-2">{opt(charges === "drawer", () => setCharges("drawer"), say(BANK_ACTS_UI.ours))}{opt(charges === "drawee", () => setCharges("drawee"), say(BANK_ACTS_UI.theImporterS))}</div></div>
          {/* (under D/P, protest is among what the bank does if unpaid, below; under D/A, apart, at maturity) */}
          {da && <div><div className={label}>{say(BANK_ACTS_UI.protestTheDraftIfIt)}</div><div className="flex flex-wrap gap-2">{opt(!protest, () => setProtest(false), say(BANK_ACTS_UI.no))}{opt(protest, () => setProtest(true), say(BANK_ACTS_UI.yes))}</div></div>}
          <div><div className={label}>{say(w.ifUnpaid)}</div><div className="flex flex-wrap gap-2">{(draft ? ["hold", "return", "protest"] as const : ["hold", "return"] as const).map((x) => <Fragment key={x}>{opt(onUnpaid === x, () => setOnUnpaid(x), say(unpaidDo(x)))}</Fragment>)}</div></div>
          {da && <div className="flex flex-wrap items-end gap-3">
            <div className="w-28"><label htmlFor="ct-days" className={label}>{say(BANK_ACTS_UI.tenorDays)}</label><input id="ct-days" type="number" min={1} max={360} value={days} onChange={(e) => setDays(e.target.value)} className={field} /></div>
            <div className="flex flex-wrap gap-2">{opt(from === "sight", () => setFrom("sight"), say(BANK_ACTS_UI.afterSight))}{opt(from === "bl", () => setFrom("bl"), say(BANK_ACTS_UI.afterTheTransportDocumentS))}</div>
          </div>}
          {/* anything else for the bank, in the seller's words (interest, a case-of-need, a waiver): carried as written */}
          <div className="max-w-xl"><label htmlFor="ct-other" className={label}>{say(BANK_ACTS_UI.otherInstructionsToTheBank)}</label>
            <textarea id="ct-other" rows={2} maxLength={500} value={other} onChange={(e) => setOther(e.target.value)} className={field} />
            <p className="mt-1 text-[12px] text-muted">{say(BANK_ACTS_UI.forAnythingTheAnswersAbove)}</p></div>
          <div className="flex flex-wrap gap-2">
            <button disabled={!account.trim() || (da && !(Number(days) >= 1 && Number(days) <= 360))} onClick={() => setSigning(true)} className={btn.primary}>{k ? say(BANK_ACTS_UI.saveTheInstruction) : say(BANK_ACTS_UI.giveTheInstruction)}</button>
            {k && <button onClick={() => setEditing(false)} className={btn.ghost}>{say(UI.cancel)}</button>}
          </div>
          <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={signer(me)} act={() => signedAct("setCollectionTerms", s.id, { account, remitting, charges, protest: da ? protest : onUnpaid === "protest", onUnpaid, ...(da ? { tenor: { days: Math.round(Number(days)), from } } : {}), ...(other.trim() ? { other: other.trim() } : {}) })}
            title={say(w.signTitle)}
            fields={[
              { label: say(BANK_ACTS_UI.proceedsTo), value: `${account.trim()}${remitting.trim() ? `, ${remitting.trim()}` : ""}`, mono: true },
              { label: say(BANK_ACTS_UI.collectionCharges), value: charges === "drawer" ? say(BANK_ACTS_UI.ours) : say(BANK_ACTS_UI.theImporterS) },
              ...(da ? [{ label: say(BANK_ACTS_UI.protestAtMaturity), value: protest ? say(BANK_ACTS_UI.yes) : say(BANK_ACTS_UI.no) }] : []),
              { label: da ? say(BANK_ACTS_UI.ifNotAccepted) : say(BANK_ACTS_UI.ifUnpaid), value: say(unpaidDo(onUnpaid)) },
              ...(da ? [{ label: say(BANK_ACTS_UI.tenor), value: L(tenorText({ days: Math.round(Number(days)), from })) }] : []),
              ...(other.trim() ? [{ label: say(BANK_ACTS_UI.otherInstructions), value: other.trim() }] : []),
            ]}
            confirmLabel={say(BANK_ACTS_UI.signAndSend)}
            onSigned={(a) => { runSigned(me.actor, a); setSigning(false); setEditing(false); }} />
        </div>
      ) : <TermsLine s={s} bare />}
    </Card>
  );
}

/** The applicant's signed answer to its bank's refusal: it waives the discrepancies, or not (the bank then decides). */
function WaiverAnswer({ s, me, set }: { s: Shipment; me: Me; set: BankSet }) {
  const { L } = useT();
  const say = useSay();
  const [waive, setWaive] = useState<boolean | null>(null);
  const bank = L(me.st.orgs[set.to ?? ""]?.short ?? { en: "" }), w = waiverAnswerWords(me.st, set);
  return (
    <div className="border-t border-line px-5 py-4">
      <h3 className="text-[13.5px] font-semibold">{say(w.title)}</h3>
      <p className="mt-1 text-[12.5px] text-muted">{say(w.body)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => setWaive(true)} className={btn.primary}>{say(BANK_ACTS_UI.waiveTheDiscrepancies)}</button>
        <button onClick={() => setWaive(false)} className={btn.secondary}>{say(BANK_ACTS_UI.donTWaive)}</button>
      </div>
      <SignDrawer open={waive !== null} onClose={() => setWaive(null)} tone="company" signer={signer(me)} act={() => signedAct("answerWaiver", s.id, set.id, !!waive)}
        title={say(waive ? w.waive : w.keep)}
        fields={[
          { label: say(BANK_ACTS_UI.set), value: set.id, mono: true },
          { label: say(BANK_ACTS_UI.bank), value: bank },
          // what the applicant waives: the discrepancies as the bank's notice states them, and its reference
          { label: say(BANK_ACTS_UI.discrepancies), value: actsOf(set)?.[actsOf(set)!.length - 1]?.note ?? "" },
          ...(actsOf(set)?.[actsOf(set)!.length - 1]?.ref ? [{ label: say(BANK_ACTS_UI.bankSReference), value: actsOf(set)![actsOf(set)!.length - 1].ref!, mono: true }] : []),
          { label: say(BANK_ACTS_UI.yourAnswer), value: waive ? say(BANK_ACTS_UI.waiveTheDiscrepanciesAnswer) : say(BANK_ACTS_UI.donTWaiveAnswer) },
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndSend)}
        onSigned={(a) => { runSigned(me.actor, a); setWaive(null); }} />
    </div>
  );
}

/** The seller presents its set to the buyer's bank: through which bank of its own, then its signature. */
function PresentButton({ s, me, set }: { s: Shipment; me: Me; set: BankSet }) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [signing, setSigning] = useState(false);
  const [through, setThrough] = useState(set.bank ?? "");
  const bank = L(me.st.orgs[s.bank ?? ""]?.short ?? { en: "" }), w = presentSetWords(me.st, s, set);
  return (
    <>
      <button onClick={() => setOpen(true)} className={cx(btn.primary, "shrink-0 px-3 py-1.5 text-[12.5px]")}><Send className="size-4" />{say(w.button)}</button>
      <Modal open={open && !signing} onClose={() => setOpen(false)} title={say(w.title)}
        footer={<>
          <button onClick={() => setOpen(false)} className={btn.secondary}>{say(UI.cancel)}</button>
          <button onClick={() => setSigning(true)} className={btn.primary}>{say(BANK_ACTS_UI.reviewAndSign)}</button>
        </>}>
        <div className="space-y-3 text-[13px]">
          <p className="text-muted">{say(w.body)}</p>
          {w.by && <p className="font-medium">{say(w.by)}</p>}
          {/* the bank it gave when it made the set isn't asked again */}
          {w.through ? <p>{say(w.through)}</p>
            : <div><label className={label} htmlFor="ps-through">{say(BANK_ACTS_UI.throughYourBankOptional)}</label><input id="ps-through" value={through} onChange={(e) => setThrough(e.target.value)} className={field} /></div>}
        </div>
      </Modal>
      <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={signer(me)} act={() => signedAct("presentBankSet", s.id, set.id, through)}
        title={say(w.signTitle)}
        fields={[
          { label: say(BANK_ACTS_UI.set), value: set.id, mono: true },
          { label: say(BANK_ACTS_UI.documents), value: say(w.docs) },
          { label: say(toBankLabel(s)), value: bank },
          ...(s.sellerBank ? [{ label: say(BANK_ACTS_UI.through), value: L(me.st.orgs[s.sellerBank]?.name ?? { en: "" }) }] : through.trim() ? [{ label: say(BANK_ACTS_UI.through), value: through.trim() }] : []),
          { label: say(BANK_ACTS_UI.under), value: say(paymentOf(s)?.name ?? BANK_ACTS_UI.documentaryCollection) },
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndPresent)}
        onSigned={(a) => { runSigned(me.actor, a); setSigning(false); setOpen(false); }} />
    </>
  );
}

/** The bank records what it did with the set: its decision, its own reference, and (refused) the discrepancies. `bare`:
 * inside a step of its own, which names it. */
function RecordAct({ s, me, set, acts, bare }: { s: Shipment; me: Me; set: BankSet; acts: BankActKind[]; bare?: boolean }) {
  const { L, lang } = useT();
  const say = useSay();
  // its own decision whenever it has more than one act to record, whatever the importer said: nothing is chosen for it
  // (bank.ts presetAct)
  const preset = presetAct(acts), choose = !preset;
  const decision = decisionWords(me.st, s, acts);
  const [kind, setKind] = useState<BankActKind | undefined>(preset);
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [back, setBack] = useState<string[]>([]);
  const [signing, setSigning] = useState(false);
  const [maturity, setMaturity] = useState("");
  const [disposal, setDisposal] = useState<Disposal | null>(null);
  const chosen = kind && acts.includes(kind) ? kind : choose ? undefined : acts[0], pick = chosen ?? acts[0];
  // (a collection's documents returned where the seller called for the draft to be protested: the bank signs to both)
  const nameOf = (k: BankActKind) => actName(s, k, actsOf(set), k === "returned" && protestOnReturn(s, set), honourOf(me.st, s, set));
  const missing = [
    !chosen && say(BANK_ACTS_UI.needDecision),
    pick === "discrepant" && !note.trim() && say(BANK_ACTS_UI.needDiscrepancies),
    pick === "discrepant" && !disposal && say(BANK_ACTS_UI.needDisposal),
    pick === "accepted" && !maturity && say(BANK_ACTS_UI.needMaturity),
    !ref.trim() && say(BANK_ACTS_UI.needReference),
  ];
  const ok = !missing.some(Boolean);
  const said = note.trim();
  // the last day to examine, the seller's instruction it acts on, what it signs (bank-words.ts)
  const w = recordActWords(me.st, s, set, pick);
  // the date typed against the tenor in the seller's instruction, before the bank signs (bank.ts maturityDiffers)
  const differs = pick === "accepted" && maturity ? maturityDiffers(me.st, s, `${maturity}T12:00:00Z`, new Date(clock()).toISOString()) : undefined;
  // a refusal can send the documents the discrepancies are on back to whoever sent them: those still the file's latest
  const st = me.st;
  const returnable = set.docs.filter((id) => s.checklist.some((i) => rowDocId(i) === id));
  const sent = pick === "discrepant" ? back.filter((id) => returnable.includes(id)) : [];
  // nothing the bank may record here now (unpaid on an eBL file, it releases or returns by the eBL itself)
  if (!acts.length) return null;
  return (
    <div className={bare ? "" : "border-t border-line px-5 py-4"}>
      {!bare && <h3 className="text-[13.5px] font-semibold">{decision ? say(decision.title) : say(BANK_ACTS_UI.recordWhatYouDid)}</h3>}
      <div className={cx(bare ? "" : "mt-2", "space-y-1.5", bare && acts.length < 2 && "hidden")}>
        {acts.map((k) => {
          const o = decision?.options[k];
          return (
            <label key={k} className={cx("flex cursor-pointer gap-2.5 text-[13px]", o ? "items-start" : "items-center")}>
              <input type="radio" name={`act-${set.id}`} checked={chosen === k} onChange={() => setKind(k)} className={cx("size-4 accent-sea-500", o && "mt-0.5")} />
              {o ? <span className="min-w-0"><span className="block font-medium">{say(o.name)}</span><span className="block text-[12.5px] text-muted">{say(o.sub)}</span></span> : L(nameOf(k))}
            </label>
          );
        })}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label className={label} htmlFor={`ref-${set.id}`}>{say(BANK_ACTS_UI.yourReference)}</label><input id={`ref-${set.id}`} value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
        {pick === "accepted" && <div><label className={label} htmlFor={`mat-${set.id}`}>{say(BANK_ACTS_UI.maturityDateOfTheAccepted)}</label><DayInput id={`mat-${set.id}`} value={maturity} onChange={(e) => setMaturity(e.target.value)} className={cx(field, "ltr")} /></div>}
        {differs && <p className="text-[12.5px] text-warn sm:col-span-2">{say(differs)}</p>}
        {w.instruction && <p className="text-[12.5px] text-muted sm:col-span-2">{say(w.instruction)}</p>}
        <div className="sm:col-span-2"><label className={label} htmlFor={`note-${set.id}`}>{pick === "discrepant" ? say(BANK_ACTS_UI.theDiscrepancies) : say(BANK_ACTS_UI.noteOptional)}</label>
          <textarea id={`note-${set.id}`} rows={pick === "discrepant" ? 3 : 2} value={note} onChange={(e) => setNote(e.target.value)} className={field} /></div>
      </div>
      {pick === "discrepant" && (
        <fieldset className="mt-3">
          <legend className={label}>{say(BANK_ACTS_UI.whatYouDoWithThe)}</legend>
          <div className="space-y-1.5">
            {(Object.keys(DISPOSAL) as Disposal[]).map((k) => (
              <label key={k} className="flex cursor-pointer items-start gap-2.5 text-[13px]">
                <input type="radio" name={`disp-${set.id}`} checked={disposal === k} onChange={() => setDisposal(k)} className="mt-0.5 size-4 accent-sea-500" />{L(DISPOSAL[k])}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {pick === "discrepant" && returnable.length > 0 && (
        <fieldset className="mt-3">
          <legend className={label}>{say(BANK_ACTS_UI.returnForCorrection)}</legend>
          <div className="space-y-1.5">
            {returnable.map((id) => (
              <label key={id} className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                <input type="checkbox" checked={back.includes(id)} onChange={() => setBack(back.includes(id) ? back.filter((x) => x !== id) : [...back, id])} className="size-4 accent-sea-500" />
                <span>{L(docAs(s, st.docs[id]) ?? { en: id })}</span>
                <span className="text-[12px] text-muted">{L(st.orgs[st.docs[id]?.submittedBy ?? ""]?.short ?? { en: "" })}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <button disabled={!ok} onClick={() => setSigning(true)} className={cx(btn.primary, "mt-3")}>{say(BANK_ACTS_UI.reviewAndSign)}</button>
      <StillNeeded items={missing} className="mt-2" />
      <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={signer(me)} act={() => signedAct("recordBankAct", s.id, set.id, pick, ref, said, sent, { ...(pick === "discrepant" && disposal ? { disposal } : {}), ...(pick === "accepted" && maturity ? { maturity: new Date(`${maturity}T12:00:00Z`).toISOString() } : {}) })}
        title={say(w.signTitle)}
        fields={[
          { label: say(BANK_ACTS_UI.set), value: set.id, mono: true },
          { label: say(BANK_ACTS_UI.shipment), value: s.id, mono: true },
          { label: say(BANK_ACTS_UI.recorded), value: L(nameOf(pick)) },
          ...(ref.trim() ? [{ label: say(BANK_ACTS_UI.yourReference), value: ref.trim(), mono: true }] : []),
          ...(said ? [{ label: pick === "discrepant" ? say(BANK_ACTS_UI.discrepancies) : say(BANK_ACTS_UI.note), value: said }] : []),
          ...(pick === "discrepant" && disposal ? [{ label: say(BANK_ACTS_UI.theDocuments), value: L(DISPOSAL[disposal]) }] : []),
          ...(pick === "accepted" && maturity ? [{ label: say(BANK_ACTS_UI.maturesOn), value: fmtDate(maturity, lang) }] : []),
          ...(sent.length ? [{ label: say(BANK_ACTS_UI.returnedForCorrection), value: L(listBi(sent.map((id) => docAs(s, st.docs[id]) ?? { en: id }), { things: true, and: false })) }] : []),
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndRecord)}
        onSigned={(a) => { runSigned(me.actor, a); setSigning(false); setRef(""); setNote(""); setBack([]); setMaturity(""); setDisposal(null); }} />
    </div>
  );
}

/** On the bank's link: the sets presented to it, the one thing it does here; or, the seller's bank, those that went through it. */
export function PresentedToYou({ s, me, token, block }: { s: Shipment; me: Me; token?: string; block?: PageBlock }) {
  const say = useSay();
  // the sets, where each stands and what it asks of the bank: the rules core decides (bank-card.ts presentedCard)
  const m = (block?.card as ReturnType<typeof presentedCard> | undefined) ?? presentedCard(me.st, s, me.org.id);
  if (!m) return null;
  return (
    <Card className="mt-6">
      <BlockHeader title={wordsOf(block, { title: m.title }).title} count={m.sets.length} />
      <ul className="divide-y divide-line">
        {m.sets.map(({ set: x, count, standing, todo, waiting }) => {
          return (
            <li key={x.id}>
              <Link href={bankSetHref(me, s, x.id, token)} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                <FileStack className="size-4 shrink-0 text-faint" />
                <span className="min-w-0 flex-1">
                  <span className="ltr block truncate text-start font-mono text-[12.5px] font-medium">{x.id}</span>
                  <span className="block truncate text-[12px] text-muted">{say(count)} · {say(standing)}</span>
                </span>
                {todo && <span className={cx("shrink-0 text-[12.5px] font-medium", waiting ? "text-muted" : "text-accent-text")}>{say(todo)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * On the bank's link, for goods consigned to it: release them to the importer, with the bank's own reference, once
 * the importer has paid or accepted. The carrier's agent issues the delivery order on it.
 */
export function GoodsAtBank({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const { lang } = useT();
  const say = useSay();
  const [ref, setRef] = useState("");
  const [signing, setSigning] = useState(false);
  // (set to the party the seller named for the goods, where it did: bank-words.ts goodsAtBankWords)
  const preset = goodsAtBankWords(me.st, s, me.org.id, { can: false })?.instructedTo ?? "";
  const [other, setOther] = useState(preset);
  const [elsewhere, setElsewhere] = useState(!!preset);
  const hold = bankHoldOf(s);
  // whether it shows, and whether the release is offered: the rules core decides (file-page.ts goodsAtBankCard)
  const card = (block?.card as ReturnType<typeof goodsAtBankCard> | undefined) ?? goodsAtBankCard(me.st, s, me.org.id, me.actor);
  if (!card || !hold) return null;
  const m = card.m;
  const can = canReleaseGoods(me.st, s, me.actor);
  // what the card says, from the rules core (bank-words.ts): the collection ended unpaid, the goods go where the seller
  // instructs, to the importer if it pays after all or to another party it names (URC 522 Art. 10)
  const w = goodsAtBankWords(me.st, s, me.org.id, { can, to: elsewhere ? other : undefined })!;
  const ended = w.ended;
  // (its title, line and note as its page's model has them, said once: page.ts onePage; the party it names, typed in,
  // said as typed)
  const said = wordsOf(block, { title: card.title, line: card.line, text: card.sub ? [card.sub] : undefined });
  const body = elsewhere && other.trim() ? w.body : said.line;
  return (
    <Card className="mt-6">
      <BlockHeader title={said.title} sub={said.text?.[0]} action={holdReleased(s) ? <Badge tone="ok">{say(BANK_ACTS_UI.released)}</Badge> : undefined} />
      {holdReleased(s) ? (
        <p className="flex items-start gap-3 px-5 py-3.5 text-[13px] text-muted"><PackageCheck className="mt-0.5 size-4 shrink-0 text-faint" /><span className="min-w-0">{say(said.line ?? w.released!)} · {holdReleased(s)!.ref && <><span className="ltr whitespace-nowrap font-mono">{holdReleased(s)!.ref}</span> · </>}{fmtDate(holdReleased(s)!.at, lang)}</span></p>
      ) : !m.form ? (
        body ? <p className="px-5 py-3.5 text-[13px] text-muted">{say(body)}</p> : null
      ) : (
        <div className="space-y-3 px-5 py-4 text-[13px]">
          {body && <p className="text-muted">{say(body)}</p>}
          {ended && <div className="space-y-1.5">
            <label className="flex cursor-pointer items-center gap-2.5"><input type="radio" name="gr-to" checked={!elsewhere} onChange={() => setElsewhere(false)} className="size-4 accent-sea-500" />{say(w.toImporter)}</label>
            <label className="flex cursor-pointer items-center gap-2.5"><input type="radio" name="gr-to" checked={elsewhere} onChange={() => setElsewhere(true)} className="size-4 accent-sea-500" />{say(BANK_ACTS_UI.toAnotherPartyOnThe)}</label>
            {elsewhere && <div className="max-w-sm"><label className={label} htmlFor="gr-other">{say(BANK_ACTS_UI.releasedToNameAndWhere)}</label><input id="gr-other" value={other} maxLength={200} onChange={(e) => setOther(e.target.value)} className={field} /></div>}
          </div>}
          <div className="max-w-xs"><label className={label} htmlFor="gr-ref">{say(BANK_ACTS_UI.yourReference)}</label><input id="gr-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
          <button disabled={(elsewhere && !other.trim()) || !ref.trim()} onClick={() => setSigning(true)} className={ended ? btn.primary : btn.secondary}><PackageCheck className="size-4" />{say(w.button)}</button>
          <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={signer(me)} act={() => signedAct("releaseGoods", s.id, ref.trim(), elsewhere && ended ? other.trim() : undefined)}
            title={say(w.signTitle)}
            fields={[
              { label: say(BANK_ACTS_UI.shipment), value: s.id, mono: true },
              { label: say(BANK_ACTS_UI.releasedTo), value: say(w.releasedTo) },
              ...(ref.trim() ? [{ label: say(BANK_ACTS_UI.yourReference), value: ref.trim(), mono: true }] : []),
            ]}
            confirmLabel={say(BANK_ACTS_UI.signAndRelease)}
            onSigned={(a) => { runSigned(me.actor, a); setSigning(false); setRef(""); }} />
        </div>
      )}
    </Card>
  );
}

/**
 * On the seller's link: an amendment to the credit from its bank, to accept or reject, signed. Until it answers, the
 * credit stands as it was (UCP 600, Art. 10).
 */
export function AmendmentAnswer({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  const { L } = useT();
  const say = useSay();
  const [accept, setAccept] = useState<boolean | null>(null);
  const st = me.st;
  // the amendment, the credit in force it changes, and what it says: the rules core decides (bank-card.ts amendmentCard)
  const m = (block?.card as ReturnType<typeof amendmentCard> | undefined) ?? amendmentCard(st, s, me.actor);
  if (!m) return null;
  const { doc: d, words: w, changes } = m;
  const bank = L(st.orgs[d.submittedBy]?.short ?? { en: "" });
  return (
    <Card className="mt-6 px-5 py-4">
      {/* (its title and line as its page's model has them, said once: page.ts onePage) */}
      {(() => { const x = wordsOf(block, { title: w.title, line: w.body }); return <>
        {x.title && <h2 className="text-[15px] font-semibold">{say(x.title)}</h2>}
        {x.line && <p className="mt-1 text-[13px] text-muted">{say(x.line)}</p>}</>; })()}
      {changes.length > 0 && <ul className="mt-2 space-y-0.5 text-[13px]">{changes.map((c) => <li key={c.label.en}><span className="text-muted">{L(c.label)}:</span> {L(c.was)} → <span className="font-medium">{L(c.now)}</span></li>)}</ul>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => setAccept(true)} className={btn.primary}>{say(BANK_ACTS_UI.accept)}</button>
        <button onClick={() => setAccept(false)} className={btn.secondary}>{say(BANK_ACTS_UI.reject)}</button>
      </div>
      <SignDrawer open={accept !== null} onClose={() => setAccept(null)} tone="company" signer={signer(me)} act={() => signedAct("answerAmendment", s.id, d.id, !!accept)}
        title={say(accept ? w.accept : w.reject)}
        fields={[
          { label: say(DOC.LC.name), value: d.number, mono: true },
          { label: say(BANK_ACTS_UI.amendment), value: amendmentOf(d)!.no, mono: true },
          { label: say(BANK_ACTS_UI.from), value: bank },
          { label: say(BANK_ACTS_UI.yourAnswer), value: accept ? say(BANK_ACTS_UI.accept) : say(BANK_ACTS_UI.reject) },
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndSend)}
        onSigned={(a) => { runSigned(me.actor, a); setAccept(null); }} />
    </Card>
  );
}

/** On the credit's bank's link: it may decline an amendment the applicant asked for, with its reference and reason. */
export function DeclineAmendment({ s, me, itemKey }: { s: Shipment; me: Me; itemKey: string }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");
  const [why, setWhy] = useState("");
  const [sign, setSign] = useState(false);
  const it = s.checklist.find((i) => i.key === itemKey);
  if (!it || !canDeclineAmendment(me.st, s, me.actor, it)) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} className={cx(btn.secondary, "px-3 py-1.5")}>{say(BANK_ACTS_UI.declineTheAmendment)}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={say(BANK_ACTS_UI.declineTheAmendmentTitle)}
        footer={<>
          <button onClick={() => setOpen(false)} className={btn.secondary}>{say(UI.cancel)}</button>
          <button disabled={!why.trim() || !ref.trim()} onClick={() => { setOpen(false); setSign(true); }} className={btn.danger}>{say(BANK_ACTS_UI.decline)}</button>
        </>}>
        <div className="space-y-3">
          <div><label className={label} htmlFor="da-ref">{say(BANK_ACTS_UI.yourReference)}</label><input id="da-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="da-why">{say(BANK_ACTS_UI.reason)}</label><textarea id="da-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} className={field} /></div>
        </div>
      </Modal>
      <SignDrawer open={sign} onClose={() => setSign(false)} tone="company" signer={signer(me)} act={() => signedAct("declineAmendment", s.id, itemKey, ref, why)}
        title={say(BANK_ACTS_UI.declineTheAmendmentTitle)}
        fields={[
          ...(ref.trim() ? [{ label: say(BANK_ACTS_UI.yourReference), value: ref.trim(), mono: true }] : []),
          { label: say(BANK_ACTS_UI.reason), value: why.trim() },
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndSend)}
        onSigned={(a) => { runSigned(me.actor, a); setSign(false); }} />
    </>
  );
}

/** On the bank's link: it may decline the request for the credit, with its reference and its reason (the decision is its own). */
export function DeclineCredit({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");
  const [why, setWhy] = useState("");
  const [sign, setSign] = useState(false);
  if (!canDeclineCredit(me.st, s, me.actor)) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} className={cx(btn.secondary, "px-3 py-1.5")}>{say(BANK_ACTS_UI.decline)}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={say(BANK_ACTS_UI.declineTheLetterOfCredit)}
        footer={<>
          <button onClick={() => setOpen(false)} className={btn.secondary}>{say(UI.cancel)}</button>
          <button disabled={!why.trim() || !ref.trim()} onClick={() => { setOpen(false); setSign(true); }} className={btn.danger}>{say(BANK_ACTS_UI.decline)}</button>
        </>}>
        <div className="space-y-3">
          <div><label className={label} htmlFor="dc-ref">{say(BANK_ACTS_UI.yourReference)}</label><input id="dc-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="dc-why">{say(BANK_ACTS_UI.reason)}</label><textarea id="dc-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} className={field} /></div>
        </div>
      </Modal>
      {/* the bank's decision on the application, under its own reference: signed like each of its acts */}
      <SignDrawer open={sign} onClose={() => setSign(false)} tone="company" signer={signer(me)} act={() => signedAct("declineCredit", s.id, ref, why)}
        title={say(BANK_ACTS_UI.declineTheLetterOfCredit)}
        fields={[
          ...(ref.trim() ? [{ label: say(BANK_ACTS_UI.yourReference), value: ref.trim(), mono: true }] : []),
          { label: say(BANK_ACTS_UI.reason), value: why.trim() },
        ]}
        confirmLabel={say(BANK_ACTS_UI.signAndSend)}
        onSigned={(a) => { runSigned(me.actor, a); setSign(false); }} />
    </>
  );
}

/**
 * The collecting bank's page under a documentary collection, as its job runs (URC 522): take the collection on (or
 * decline it), the seller's documents received, presented to the importer for payment (or acceptance), paid and the
 * documents released, the proceeds remitted to the seller. Each act is the bank's, under its own reference. What it
 * says is the rules core's (bank-words.ts collectionStepsWords): the page lays it out.
 */
export function CollectionSteps({ s, me, token, lead }: { s: Shipment; me: Me; token?: string;
  /** the page's lead step, when it is the step in hand here (file-page.ts stepsLead): the list leads the page with it */
  lead?: { title: string; body: string; also?: string[]; primary?: { kind: string; href?: string; label?: string }; secondary?: { kind: string; href?: string; label?: string } } }) {
  const { L, lang } = useT();
  const say = useSay();
  const [view, setView] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState(false);
  const st = me.st, now = useNow();
  // where each step stands, what it offers and what it says: the rules core decides (bank-card.ts collectionCard)
  const m = collectionCard(st, s, me.org.id, me.actor);
  // (each step's name, done name, state and hint as the page model has them: file-page.ts, what the walks check)
  const list = collectionStepList(st, s, me.org.id, me.actor);
  if (!m || !list) return null;
  const at = (k: string) => list.find((x) => x.key === k)!;
  const head = (k: string) => { const x = at(k); return { name: say(x.name), done: say(x.done), state: x.state, ...(x.hint ? { hint: say(x.hint) } : {}) }; };
  const { words: w, set, answering, answerActs, next } = m;
  const act = (k: BankActKind) => lastAct(set, k);
  const line = (x?: BankAct) => x && <>{x.ref && <><span className="ltr font-mono">{x.ref}</span> · </>}{fmtDate(x.at, lang)}{say(actMatures(x))}{x.note ? ` · ${x.note}` : ""}</>;
  // the documents the collection lists, each as it stands on the file (bank.ts callsOnFile)
  const listed = callsOnFile(st, s);
  const named = (id: string) => L(docAs(s, st.docs[id]));
  const said = set?.drawee, ins = set ? unpaidInstruction(set) : undefined;
  // (the step in hand under the lead heading it: its lines say only what the lead doesn't, as the page model has them,
  // file-page.ts leftUnderLead, D455)
  const leadBi = lead ? planBi(s, me, now) : undefined, inHand = list.find((x) => x.state === "current")?.key;
  const under = (k: string, t?: Bi) => !t ? undefined : leadBi && inHand === k ? leftUnderLead(st, s, leadBi, t) : t;
  const instructedLine = under("settle", w.instructed);
  const instructed = instructedLine && <p className="text-fg">{say(instructedLine)}</p>;
  const setInfo = set && <div className="space-y-1.5">
    <ul className="flex flex-wrap gap-x-3 gap-y-1">{set.docs.map((id) => <li key={id}><button onClick={() => setView(id)} className="font-medium text-accent-text hover:underline">{named(id)}</button></li>)}</ul>
    <div>{say(w.sentBy)}{" "}
      <Link href={bankSetHref(me, s, set.id, token)} className="inline-flex items-center gap-1 font-medium text-accent-text"><Printer className="size-3.5" />{say(w.printSet)}</Link></div>
    {w.noHold && <div className="text-fg">{say(w.noHold)}</div>}
  </div>;
  const answerStep = (recorded: BankActKind) => set && <>{act(recorded) && <p className="text-muted">{say(w.settle.recorded)} · {line(act(recorded))}</p>}{act("presented") && m.sendAdvice && <SendAdvice s={s} me={me} set={set} bare />}{instructed}{answering && <><RecordAnswer key={`${said?.at ?? "-"}${ins?.at ?? ""}`} s={s} me={me} set={set} acts={answerActs} answered={m.answerOpen || !!act(recorded)} label={say(w.settle.record)} /></>}</>;
  // (in the order of the page model's list, step for step: `list[i]` is the model of `steps[i]`)
  const steps: Step[] = [
    { ...head("agree"), meta: <MetaLine m={at("agree").meta} />,
      body: <AnswerCollection s={s} me={me} /> },
    { ...head("docs"),
      // (the bank's own record of the originals received, its reference and day, over what Sila sent: D450)
      meta: <>{set && (receiptOf(set).ref || receiptOf(set).at) && <div><MetaLine m={receiptOf(set)} /></div>}{setInfo}</>,
      // (while the originals are awaited, what the set holds shows with the form, to check them against)
      body: set ? <>{setInfo}{m.receiveOriginals ? <div className="mt-3"><ReceiveOriginalsForm s={s} me={me} set={set} bare /></div> : undefined}</>
        : <>
          <p className="text-fg">{say(w.docs.count)}</p>
          <ul className="space-y-1">{listed.map((c, i) => <li key={c.type} className="flex items-center gap-2">{!c.in ? <Circle className="size-3.5 text-faint" /> : <Check className="size-3.5 text-ok" />}<span className={!c.in ? "text-muted" : "text-fg"}>{say(w.docs.list[i].name)}</span>{w.docs.list[i].from && <span className="text-faint">{say(w.docs.list[i].from)}</span>}</li>)}</ul>
        </> },
    { ...head("present"), meta: <MetaLine m={at("present").meta} />,
      // (its own part only: what follows is the list's next steps, each saying its own)
      body: set && m.sendAdvice && !act("presented") ? <SendAdvice s={s} me={me} set={set} bare /> : undefined },
    // (D/A) the draft accepted; (D/P) paid, or the bank's financing in place of the payment
    { ...head("settle"),
      meta: <MetaLine m={at("settle").meta} />,
      body: answerStep("unpaid") },
    ...(w.draft ? [{ ...head("draft"), meta: <MetaLine m={at("draft").meta} />,
      body: set && <>{act("dishonoured") ? <p className="text-muted">{say(w.draft.recorded)} · {line(act("dishonoured"))}</p> : w.draft.body ? under("draft", w.draft.body) && <p className="text-fg">{say(under("draft", w.draft.body)!)}</p>
        : w.draft.fallsDue ? under("draft", w.draft.fallsDue) && <p className="text-muted">{say(under("draft", w.draft.fallsDue)!)}</p> : null}
        <RecordAct key={`${maturityAnswer(set)?.at ?? "-"}${act("dishonoured")?.at ?? ""}`} s={s} me={me} set={set} acts={next} bare /></> }] : []),
    ...(m.steps.remit ? [{ ...head("remit"), meta: <MetaLine m={at("remit").meta} />,
      body: set && <RecordAct s={s} me={me} set={set} acts={["remitted"]} bare /> }] : []),
  ];
  // (where it stands is the bank's step: leading its page, or, when it is the step in hand here, its lines open that step
  // and the list leads the page)
  const shown = lead ? steps.map((x, i) => x.state !== "current" ? x : { ...x, name: lead.title, body: <>{lead.body && <p className="text-fg"><WithRefs text={tidy(lead.body)} numbered /></p>}
    {lead.also?.map((t) => <p key={t} className="text-muted">{t}</p>)}{x.body}
    {/* (where the step's act is taken elsewhere, the eBL passed on the titles page: its link, as the lead step had it) */}
    {(() => { const hrefs = linksInStep(list[i]?.form, [lead.primary, lead.secondary].flatMap((a) => a?.kind === "link" && a.href ? [a.href] : []));
      return hrefs.length > 0 && <div className="flex flex-wrap gap-2">
        {[lead.primary, lead.secondary].map((a) => a?.kind === "link" && a.href && hrefs.includes(a.href) ? <Link key={a.href} href={a.href} className={btn.secondary}>{a.label}</Link> : null)}</div>; })()}</> }) : steps;
  // (a collection ended, every step done: finished work folds to one line, its last act's who, reference and day, the
  // steps on demand; audit Obs-6h, the proceeds transferred and every step still open)
  const ended = list.every((x) => x.state === "done" || x.state === "skipped") ? [...list].reverse().find((x) => x.state === "done") : undefined;
  if (ended && !unfolded) return (
    <Card className={lead ? "mt-4" : "mt-6"}>
      <CardHeader title={<>{say(w.title)}<TermHelp term="collection" className="ms-1" /></>} sub={<>{say(ended.done)}{ended.meta && <> · <MetaLine m={ended.meta} /></>}</>}
        action={<button onClick={() => setUnfolded(true)} className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-text">{say(BANK_ACTS_UI.collectionSteps)}<ChevronDown className="size-4" /></button>} />
    </Card>
  );
  return (
    <>
      {/* (the seller's collection instruction, which the bank acts on: its rows in the page model, bank-card.ts collectionTermsRows,
          in the steps' own card: below it, it floated between the cards, by-hand review) */}
      <StepList className={lead ? "mt-4" : "mt-6"} title={<>{say(w.title)}<TermHelp term="collection" className="ms-1" /></>} status={null} steps={shown}
        footer={m.terms.length > 0 && <dl className="space-y-1.5">{m.terms.map((r) => <div key={r.heading.en}><dt className="inline font-medium">{say(r.heading)}: </dt><dd className="inline whitespace-pre-line">{r.line && say(r.line)}</dd></div>)}</dl>} />
      <DocModal docId={view} st={st} me={me} onClose={() => setView(null)} />
    </>
  );
}

/**
 * What the importer did at the bank, recorded by the bank with its reference: open once the importer has answered in
 * Sila; before that behind a link, the bank seeing the money (or the refusal) in its own system first.
 */
function RecordAnswer({ s, me, set, acts, answered, label }: { s: Shipment; me: Me; set: BankSet; acts: BankActKind[]; answered: boolean; label: string }) {
  const [open, setOpen] = useState(answered);
  if (!acts.length) return null;
  if (!open) return <button onClick={() => setOpen(true)} className="mt-2 text-[13px] font-medium text-accent-text hover:underline">{label}</button>;
  return <RecordAct s={s} me={me} set={set} acts={acts} bare />;
}

/** The bank named for a collection takes it on, under its reference, or declines it with its reason. */
function AnswerCollection({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay(), router = useRouter();
  const [why, setWhy] = useState("");
  const [ref, setRef] = useState("");
  const [declining, setDeclining] = useState(false);
  if (!canAnswerCollection(me.st, s, me.actor)) return null;
  const w = answerCollectionWords(me.st, s);
  return (
    <div className="space-y-3">
      <p className="text-muted">{say(w.body)}</p>
      {holdingBank(s) === me.org.id && <p className="text-fg">{say(BANK_ACTS_UI.theGoodsAreConsignedTo)}</p>}
      {/* its own reference for the collection, as its system numbers it: the parties quote it to it */}
      {/* (declining too: a bank gives its reference either way, manual run M9) */}
      {<div className="max-w-xs"><label className={label} htmlFor="col-ref">{say(BANK_ACTS_UI.yourReferenceForTheCollection)}</label><input id="col-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>}
      {declining && <div><label className={label} htmlFor="col-why">{say(w.why)}</label><textarea id="col-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} className={field} /></div>}
      <div className="flex flex-wrap gap-2">
        {!declining ? <>
          <button onClick={() => answerCollection(me.actor, s.id, true, ref.trim())} className={btn.primary}>{say(BANK_ACTS_UI.handleTheCollection)}</button>
          <button onClick={() => setDeclining(true)} className={btn.secondary}>{say(UI.declineIt)}</button>
        </> : <>
          {/* (declined, the file is no longer its to see: back to its files, its answer kept in its activity; M9 F97) */}
          <button disabled={!why.trim()} onClick={async () => { await answerCollection(me.actor, s.id, false, ref.trim(), why.trim()); router.push("/trade/shipments/"); }} className={btn.danger}>{say(BANK_ACTS_UI.declineTheCollection)}</button>
          <button onClick={() => { setDeclining(false); setWhy(""); }} className={btn.ghost}>{say(UI.cancel)}</button>
        </>}
      </div>
    </div>
  );
}


