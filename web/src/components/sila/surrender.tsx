"use client";
import { useState } from "react";
import { tidy } from "@/lib/i18n";
import { useT } from "../i18n-provider";
import { SignDrawer } from "../sign-drawer";
import { btn, field } from "../ui";
import type { Me } from "@/lib/sila/me";
import { surrenderAnswerWords, surrenderTitle } from "@/lib/sila/acts-words";
import { surrenderee } from "@/lib/sila/parties";
import { canAnswerSurrender } from "@/lib/sila/policy";
import { AGENT, answerSurrender, surrenderEbl } from "@/lib/sila/store";
import { LIVE } from "@/lib/mode";
import type { Doc, Shipment } from "@/lib/sila/types";
import { SURRENDER_UI } from "@/lib/sila/bill-ui";
import { UI } from "@/lib/sila/ui-words";
import { useSay } from "@/components/sila/bits";
import { eblOf, surrenderAsk } from "@/lib/sila/bills";

/** Surrendering an eBL for delivery: the holder's request, signed, which the agent at the port (or the line) answers. */
export function SurrenderSign({ s, me, doc, onClose }: { s: Shipment; me: Me; doc: string | null; onClose: () => void }) {
  const say = useSay();
  const { L } = useT();
  const d = doc ? me.st.docs[doc] : undefined;
  const name = (org?: string) => L(me.st.orgs[org ?? ""]?.name ?? { en: "" });
  const e = eblOf(d), to = e ? (!s.agent && !LIVE ? AGENT : surrenderee(me.st, s, e)) : undefined;
  return (
    <SignDrawer open={!!e} onClose={onClose} tone="company" act={{ name: "surrenderEbl", subject: s.id }}
      title={L(surrenderTitle(d))}
      fields={[{ label: say(SURRENDER_UI.ebl), value: d?.number ?? "", mono: true }, { label: say(SURRENDER_UI.carrier), value: name(e?.carrier) }, { label: say(SURRENDER_UI.surrenderTo), value: name(to) }]}
      confirmLabel={say(SURRENDER_UI.surrenderForDelivery)}
      onSigned={() => { if (d) surrenderEbl(me.actor, s.id, d.id); onClose(); }} />
  );
}

/**
 * What the eBL's holder asked of this agent or line, answered: a surrender for delivery accepted (the delivery order
 * follows) or refused, paper originals issued in its place or refused. The decision is its own; a refusal says why.
 */
export function SurrenderAnswer({ s, me, doc, bare }: { s: Shipment; me: Me; doc: Doc; bare?: boolean }) {
  const say = useSay();
  const { L } = useT();
  const [answer, setAnswer] = useState<"accept" | "refuse" | null>(null);
  const [refusing, setRefusing] = useState(false);
  const [why, setWhy] = useState("");
  const ask = surrenderAsk(doc);
  if (!ask || !canAnswerSurrender(me.st, me.actor, doc)) return null;
  const name = (org: string) => L(me.st.orgs[org]?.short ?? { en: "" });
  const paper = ask.why === "paper", sw = surrenderAnswerWords(me.st, s, doc)!;
  return (
    <div className="space-y-2">
      {/* (bare: on the page whose lead step already says it, the card keeps its title and its buttons) */}
      {!bare && <p className="text-[12.5px] text-muted">{tidy(L(sw.asked))}</p>}
      {refusing ? (
        <div className="space-y-2">
          <textarea aria-label={say(SURRENDER_UI.why)} rows={2} value={why} onChange={(x) => setWhy(x.target.value)} className={field}
            placeholder={paper ? say(SURRENDER_UI.eGTheBillIs) : say(SURRENDER_UI.eGFreightAndPort)} />
          <div className="flex flex-wrap gap-2">
            <button disabled={!why.trim()} onClick={() => setAnswer("refuse")} className={btn.primary}>{paper ? say(SURRENDER_UI.keepItElectronic) : say(SURRENDER_UI.refuseTheSurrender)}</button>
            <button onClick={() => { setRefusing(false); setWhy(""); }} className={btn.ghost}>{say(UI.cancel)}</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {/* (bare, the lead above holds the page's one dark button for it: by-hand review, the agent's page read two) */}
          <button onClick={() => setAnswer("accept")} className={bare ? btn.secondary : btn.primary}>{paper ? say(SURRENDER_UI.issuePaperOriginals) : say(SURRENDER_UI.acceptTheSurrender)}</button>
          <button onClick={() => setRefusing(true)} className={btn.secondary}>{paper ? say(SURRENDER_UI.keepItElectronic) : say(SURRENDER_UI.refuse)}</button>
        </div>
      )}
      <SignDrawer open={!!answer} onClose={() => setAnswer(null)} tone="company" act={{ name: "answerSurrender", subject: s.id }}
        signer={{ name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country }}
        title={tidy(L(sw.title(answer === "accept")))}
        fields={[{ label: say(SURRENDER_UI.ebl), value: doc.number, mono: true }, { label: say(SURRENDER_UI.holder), value: name(ask.by) },
          ...(answer === "refuse" ? [{ label: say(SURRENDER_UI.why), value: why.trim() }] : [])]}
        confirmLabel={say(SURRENDER_UI.signAndSend)}
        onSigned={() => { answerSurrender(me.actor, s.id, doc.id, answer === "accept", why); setAnswer(null); setRefusing(false); setWhy(""); }} />
    </div>
  );
}
