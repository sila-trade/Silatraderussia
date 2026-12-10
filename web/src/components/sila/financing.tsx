"use client";
import { HOME } from "@/lib/sila/home";
import { useState } from "react";
import { useT } from "../i18n-provider";
import { btn, Card, CardHeader, cx, DayInput, field, label } from "../ui";
import { useSay } from "./bits";
import { financingWords } from "@/lib/sila/acts-words";
import { anotherBankFor, canAnswerFinancing, canAskFinancing } from "@/lib/sila/policy";
import { answerFinancing, askFinancing, signedAct } from "@/lib/sila/store";
import { AddDocument } from "./add-document";
import { AnotherBank, NameBank } from "./bank-space";
import type { Me } from "@/lib/sila/me";
import type { Financing, Shipment } from "@/lib/sila/types";
import { financeable } from "@/lib/sila/types";
import { FINANCING_UI } from "@/lib/sila/bank-ui";
import { UI } from "@/lib/sila/ui-words";
import { financingAnswer, financingGranted, financingKind, financingOf } from "@/lib/sila/money";

/**
 * The bank's financing of the goods (types.ts FINANCING): chosen once, as the file opens (the owner, 3 November); the
 * bank grants it under its reference, with the day it is repaid, or declines it. The importer records the bank's
 * decision from its letter where the bank doesn't work on Sila, adding the bank's letter first. Declined, the importer
 * names another bank (asked afresh).
 */
export function FinancingCard({ s, me, className, card }: { s: Shipment; me: Me; className?: string; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  const [letter, setLetter] = useState(false);
  const [naming, setNaming] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deciding, setDeciding] = useState<"" | "grant" | "decline">("");
  const [typed, setRef] = useState<string>();
  const [due, setDue] = useState("");
  const [why, setWhy] = useState("");
  const f = financingOf(s), bankOrg = s.bank ? me.st.orgs[s.bank] : undefined, fw = (card as ReturnType<typeof financingWords> | undefined) ?? financingWords(me.st, s, me.org.id);
  const bank = L(bankOrg?.short ?? { en: "your bank", ru: "ваш банк" });
  const isBank = me.org.id === s.bank;
  const other = anotherBankFor(me.st, s, me.actor);
  if (!financeable(s) || (!f && !canAskFinancing(me.st, s, me.actor))) return null;
  // (the financing the banks here offer, home.ts)
  const kinds = ([["trust_receipt", say(FINANCING_UI.importLoanAgainstATrust)]] as [Financing, string][]).filter(([k]) => HOME.financing.includes(k) || financingKind(s) === k);
  const name = (k: Financing) => kinds.find(([x]) => x === k)![1];
  const a = financingAnswer(s);
  // the bank's letter granting it, added by the importer (where the bank doesn't work on Sila)
  const letters = s.docs.map((id) => me.st.docs[id]).filter((d) => d?.type === "FINLETTER" && d.submittedBy === me.org.id), hasLetter = letters.length > 0;
  // (the bank's reference is the letter's own number until the importer says another: no second typing of it)
  const ref = typed ?? (deciding === "grant" ? letters.at(-1)?.number ?? "" : "");
  return (
    <Card className={className}>
      <CardHeader title={say(FINANCING_UI.financing)} sub={!f ? say(FINANCING_UI.notFinanced) : name(financingKind(s)!)} />
      <div className="space-y-3 px-5 pb-4 text-[12.5px]">
        {/* where it stands, said once */}
        {f && <p className="text-muted">{say(fw.where)}</p>}
        {/* on a file its broker opened, the importer chooses it once, before the supplier answers the order */}
        {!isBank && canAskFinancing(me.st, s, me.actor) && (
          <div className="flex flex-wrap gap-2">
            {kinds.map(([k, n]) => <button key={k} onClick={() => askFinancing(me.actor, s.id, k)} className={cx(btn.secondary, "px-3 py-1.5")}>{n}</button>)}
          </div>)}
        {/* declined: another bank is asked afresh */}
        {/* (asked afresh while the first bank's credit request is out; named where none is bound; never once a credit is
            issued, which binds its bank) */}
        {!isBank && f && a && !financingGranted(s) && me.org.id === s.importer && other && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button onClick={() => other === "ask" ? setAsking(true) : setNaming(true)} className={cx(btn.secondary, "px-3 py-1.5")}>{say(FINANCING_UI.nameAnotherBank)}</button>
          </div>)}
        {/* the bank's decision: by the bank, or by the importer from the bank's letter */}
        {canAnswerFinancing(me.st, s, me.actor) && (
          <div className="space-y-2 border-t border-line pt-3">
            {!isBank && <p className="text-muted">{say(fw.decided)}</p>}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setDeciding("grant")} className={cx(deciding === "grant" ? btn.primary : btn.secondary, "px-3 py-1.5")}>{isBank ? say(FINANCING_UI.grantIt) : say(FINANCING_UI.granted)}</button>
              <button onClick={() => setDeciding("decline")} className={cx(deciding === "decline" ? btn.primary : btn.secondary, "px-3 py-1.5")}>{isBank ? say(UI.declineIt) : say(FINANCING_UI.declined)}</button>
            </div>
            {/* the importer records the grant from the bank's letter, added first (seen by the importer and the bank only) */}
            {deciding === "grant" && !isBank && !hasLetter && <div className="space-y-2">
              <p className="text-muted">{say(fw.letterFirst)}</p>
              <button onClick={() => setLetter(true)} className={btn.primary}>{say(FINANCING_UI.addTheBankSLetter)}</button>
            </div>}
            {deciding === "grant" && (isBank || hasLetter) && <div className="flex flex-wrap items-end gap-3">
              <div className="w-48"><label htmlFor="fin-ref" className={label}>{say(FINANCING_UI.bankSReference)}</label><input id="fin-ref" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={80} className={field} /></div>
              <div className="w-44"><label htmlFor="fin-due" className={label}>{say(FINANCING_UI.repaidByOptional)}</label><DayInput id="fin-due" value={due} onChange={(e) => setDue(e.target.value)} className={field} /></div>
              <button disabled={!ref.trim()} onClick={() => { answerFinancing(me.actor, s.id, true, ref, due || undefined); setDeciding(""); }} className={btn.primary}>{say(FINANCING_UI.recordIt)}</button>
            </div>}
            {deciding === "decline" && <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1 basis-64"><label htmlFor="fin-why" className={label}>{say(FINANCING_UI.reason)}</label><input id="fin-why" value={why} onChange={(e) => setWhy(e.target.value)} maxLength={300} className={field} /></div>
              <div className="w-48"><label htmlFor="fin-ref2" className={label}>{say(FINANCING_UI.bankSReferenceOptional)}</label><input id="fin-ref2" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={80} className={field} /></div>
              <button disabled={!why.trim()} onClick={() => { answerFinancing(me.actor, s.id, false, ref, undefined, why); setDeciding(""); }} className={btn.primary}>{say(FINANCING_UI.recordIt)}</button>
            </div>}
          </div>
        )}
      </div>
      {letter && <AddDocument s={s} me={me} open={letter} onClose={() => setLetter(false)} send={{
        type: "FINLETTER", title: say(fw.letterTitle),
        fields: [{ label: say(FINANCING_UI.shipment), value: s.id, mono: true }, { label: say(FINANCING_UI.from), value: bank }],
        act: (file, entered) => signedAct("addDocument", s.id, "FINLETTER", file, entered) }} />}
      <NameBank s={s} me={me} open={naming} onClose={() => setNaming(false)} />
      {asking && <AnotherBank s={s} me={me} onClose={() => setAsking(false)} />}
    </Card>
  );
}
