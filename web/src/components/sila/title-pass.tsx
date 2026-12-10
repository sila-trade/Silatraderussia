"use client";
import { useState } from "react";
import { ArrowRightLeft, Undo2 } from "lucide-react";
import { useT } from "../i18n-provider";
import { SignDrawer } from "../sign-drawer";
import { btn, cx, DayInput, field, label } from "../ui";
import { useSay } from "./bits";
import { eblGoesTo, titleBankStep, titlePassWords, titleStepWords } from "@/lib/sila/bank-words";
import { Cites } from "./law";
import { SellerBankLine } from "./bank-space";
import { RulebookNote, useRulebookField } from "./rulebook";
import { eblReady } from "@/lib/sila/policy";
import { byHand, rulebookAccepted, type TitleStep } from "@/lib/sila/parties";
import { maturityDiffers, titleNextNow } from "@/lib/sila/bank";
import { clock } from "@/lib/sila/env";
import { signedAct, runSigned } from "@/lib/sila/store";
import type { Me } from "@/lib/sila/me";
import type { Doc, Shipment } from "@/lib/sila/types";
import { fmtDate } from "@/lib/format";
import { TITLE_PASS_UI } from "@/lib/sila/bill-ui";
import { UI } from "@/lib/sila/ui-words";
import { eblOf, holdsActiveEbl } from "@/lib/sila/bills";

/**
 * The holder of an active eBL passes title on: to the party the bill's form and the payment name next (or a later one,
 * the holder's own choice), or, a bank that refuses the documents, back to whoever presented them. A bank gives its own
 * reference: honouring, releasing or refusing is its decision, in its own system. Signed, like every act on title.
 */
export function TitlePass({ s, doc, me }: { s: Shipment; doc: Doc; me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const e = eblOf(doc)!;
  // a straight eBL names its consignee and isn't to order: it passes unendorsed, transferred
  const straight = e.form === "straight";
  // a bill to the order of a named party goes to that party by hand; from there on it is endorsed (parties.ts byHand)
  const hand = byHand(e, doc.consignee);
  // the seller's documents not yet presented to the bank that is the eBL's next holder: the eBL goes with them, in the
  // one signed presentation (bank-present.tsx), not by a step of its own
  const goesTo = eblGoesTo(me.st, s, me.actor, new Date(clock()).toISOString());
  const next = titleNextNow(me.st, s, e, doc.consignee).filter((x) => !(goesTo && x.to === goesTo));
  const [pick, setPick] = useState<TitleStep | null>(null);
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  // the act's signature accepts Sila's eBL Rulebook for the company, once a version (eBL Rulebook, 2.2)
  const needsRulebook = !rulebookAccepted(me.org);
  const rulebookField = useRulebookField(me.org);
  const [sign, setSign] = useState(false);
  const [maturity, setMaturity] = useState("");
  if (!holdsActiveEbl(doc, me.org.id)) return null;
  // what the holder reads over its steps, from the rules core (bank-words.ts)
  const w = titlePassWords(me.st, s, doc, me.org.id, goesTo);
  // asked to be amended, it stays with its holder until its issuer answers (transferEbl refuses meanwhile)
  if (next.length && w.amendAsked) return <p className="text-[12.5px] text-muted">{say(w.amendAsked)}</p>;
  // (no step yet: where the eBL goes with the documents, or, a bank, its decision on them first: D477)
  if (!next.length) { const t = w.withDocs ?? w.first; return t ? <p className="text-[12.5px] text-muted">{say(t)}</p> : null; }
  const name = (id: string) => L(me.st.orgs[id]?.short ?? { en: id });
  const ready = (id: string) => eblReady(me.st, id);
  // against acceptance, endorsing the eBL to the buyer records its acceptance of the draft, with the day it falls due
  const accepting = !!pick && pick.kind !== "return" && pick.to === s.importer && me.org.kind === "bank" && s.payment === "cad" && s.collection === "da";
  // the date typed against the tenor in the seller's instruction, before the bank signs (bank.ts maturityDiffers)
  const differs = accepting && maturity ? maturityDiffers(me.st, s, `${maturity}T12:00:00Z`, new Date(clock()).toISOString()) : undefined;
  // (on its link, a holder not registered on Sila registers first: the server refuses the act until then)
  const unregistered = !!next[0] && titleStepWords(me.st, doc, next[0], me.org.id, s, me.claimSent).notRegistered;
  const ok = !!pick && !unregistered && ready(me.org.id) && ready(pick.to) && (pick.kind !== "return" || !!note.trim()) && (!accepting || !!maturity);
  const close = () => { setPick(null); setRef(""); setNote(""); };
  // a bank the documents were presented to records its step first. Under a credit it decides on them (UCP 600,
  // Art. 14–16): honoured, it passes the bill on; refused, it returns it. Under a collection it presents them to the
  // buyer (URC 522, Art. 5): paid, it endorses the bill to the buyer; unpaid, it returns it (Art. 26). Until it has
  // recorded that, no step is put forward.
  const { set, decided } = titleBankStep(me.st, s, me.org.id);
  const against = decided === "discrepant" || decided === "unpaid";
  const lead = (x: TitleStep) => (set && !decided ? false : against ? x.kind === "return" : decided ? x.kind !== "return" && x.expected : x.expected || x.kind === "return");
  // a step that asks nothing more (no reference, no reasons, no maturity) goes straight to the signature
  const plain = (x: TitleStep) => !x.ref && x.kind !== "return" && !(x.to === s.importer && me.org.kind === "bank" && s.payment === "cad" && s.collection === "da");
  const choose = (x: TitleStep) => { setPick(x); if (plain(x)) setSign(true); };
  return (
    <div className="space-y-2">
      {w.withDocs && !pick && <p className="text-[12.5px] text-muted">{say(w.withDocs)}</p>}
      {w.first && !pick && <p className="text-[12.5px] text-muted">{say(w.first)}</p>}
      {w.presented && !pick && <p className="text-[12.5px] text-muted">{say(w.presented)}</p>}
      {!pick && <RulebookNote org={me.org} />}
      {!pick || plain(pick) ? next.map((x) => (
        <div key={`${x.kind}-${x.to}`}>
          <button disabled={!!unregistered || (plain(x) && (!ready(me.org.id) || !ready(x.to)))} onClick={() => choose(x)} className={cx(lead(x) ? btn.primary : btn.secondary, "w-full", x.kind === "return" && "bg-surface-solid text-bad")}>
            {x.kind === "return" ? <Undo2 className="size-4" /> : <ArrowRightLeft className="size-4" />}
            {say(titleStepWords(me.st, doc, x).button)}
          </button>
          <p className="mt-1 text-[12px] text-muted">{L(x.why)} <Cites cs={x.cite} /></p>
          {/* (a button greyed says why: the holder's own verification first, then the next holder's) */}
          {unregistered ? <p className="text-[12px] text-warn">{say(unregistered)}</p>
            : (!ready(x.to) || !ready(me.org.id)) && <p className="text-[12px] text-warn">{say(titleStepWords(me.st, doc, x, me.org.id).notVerified)}</p>}
        </div>
      )) : (
        <div className="space-y-2 rounded-xl border border-line px-3 py-3">
          <div className="text-[13px] font-medium">{say(titleStepWords(me.st, doc, pick).heading)}</div>
          {pick.ref && <div><label htmlFor="tp-ref" className={label}>{say(TITLE_PASS_UI.yourReferenceForItOptional)}</label><input id="tp-ref" value={ref} onChange={(x) => setRef(x.target.value)} className={cx(field, "ltr")} /></div>}
          {pick.kind === "return" && <div><label htmlFor="tp-note" className={label}>{say(TITLE_PASS_UI.theDiscrepancies)}</label><textarea id="tp-note" rows={2} value={note} onChange={(x) => setNote(x.target.value)} className={field} /></div>}
          {accepting && <div><label htmlFor="tp-mat" className={label}>{say(TITLE_PASS_UI.maturityDateOfTheDraft)}</label><DayInput id="tp-mat" value={maturity} onChange={(x) => setMaturity(x.target.value)} className={cx(field, "ltr")} /></div>}
          {differs && <p className="text-[12.5px] text-warn">{say(differs)}</p>}
          <RulebookNote org={me.org} />
          {!ready(me.org.id) && <p className="text-[12px] text-warn">{say(TITLE_PASS_UI.yourCompanyIsnTVerified)}</p>}
          <div className="flex flex-wrap gap-2">
            <button disabled={!ok} onClick={() => setSign(true)} className={btn.primary}>{say(TITLE_PASS_UI.sign)}</button>
            <button onClick={close} className={btn.ghost}>{say(UI.cancel)}</button>
          </div>
        </div>
      )}
      {/* the seller may present through its own bank instead: named here, it is the next one the eBL goes to */}
      {!pick && !s.sellerBank && <SellerBankLine s={s} me={me} />}
      {pick && (
        <SignDrawer open={sign} onClose={() => { setSign(false); if (plain(pick)) close(); }} tone="company" act={() => signedAct("transferEbl", s.id, doc.id, pick.to, ref.trim(), note.trim(), needsRulebook, accepting && maturity ? new Date(`${maturity}T12:00:00Z`).toISOString() : undefined)}
          signer={{ name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country }}
          title={say(titleStepWords(me.st, doc, pick).signTitle)}
          fields={[{ label: say(TITLE_PASS_UI.ebl), value: doc.number, mono: true }, { label: say(TITLE_PASS_UI.issuedBy), value: name(e.carrier) },
            { label: pick.kind === "return" ? say(TITLE_PASS_UI.returnTo) : straight ? say(TITLE_PASS_UI.transferTo) : hand ? say(TITLE_PASS_UI.handOverTo) : say(TITLE_PASS_UI.endorseTo), value: L(me.st.orgs[pick.to]?.name ?? { en: pick.to }) },
            ...(ref.trim() ? [{ label: say(TITLE_PASS_UI.reference), value: ref.trim(), mono: true }] : []), ...(accepting && maturity ? [{ label: say(TITLE_PASS_UI.draftAcceptedMaturing), value: fmtDate(maturity, lang) }] : []), { label: say(TITLE_PASS_UI.shipment), value: s.id, mono: true }, ...rulebookField]}
          confirmLabel={pick.kind === "return" ? say(TITLE_PASS_UI.return) : straight ? say(TITLE_PASS_UI.transfer) : hand ? say(TITLE_PASS_UI.handOver) : say(TITLE_PASS_UI.endorse)}
          onSigned={(a) => { runSigned(me.actor, a); close(); setMaturity(""); }} />
      )}
    </div>
  );
}
