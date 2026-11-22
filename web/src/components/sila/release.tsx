"use client";
import { useState } from "react";
import { fmtDate } from "@/lib/format";
import {  docOn } from "@/lib/sila/catalog";
import type { Me } from "@/lib/sila/me";
import { releaseTargets } from "@/lib/sila/policy";
import { releaseDocuments } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { currentDocs, needsDoc, releasePlan, seesDoc } from "@/lib/sila/view";
import { useT } from "../i18n-provider";
import { btn, cx, Modal } from "../ui";
import { useSay } from "./bits";
import { seenByOf, seenByWords, toPartiesWords } from "@/lib/sila/file-words";

import { roleOn } from "@/lib/sila/parties-card";
export { roleOn };

import { partyLabel } from "@/lib/sila/plan";
import { RELEASE_UI } from "@/lib/sila/broker-ui";
import { UI } from "@/lib/sila/ui-words";
import { listIn } from "@/lib/i18n";
import { sentByWords, versionWords } from "@/lib/sila/doc-words";
export { partyLabel };


/**
 * Sending documents on (docs/adr/0014): what is waiting, each document to the parties that use it, in one go; or
 * documents chosen by hand, each to the parties that use it (only those are offered). Nobody gets a document it has no
 * use for. Not a signed act: who sent what, and when, is in the file's history.
 */
export function ReleaseModal({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  return open ? <Picker s={s} me={me} onClose={onClose} /> : null;
}

function Picker({ s, me, onClose }: { s: Shipment; me: Me; onClose: () => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const st = me.st;
  const targets = releaseTargets(st, me.actor, s);
  // it opens on everything waiting, each document to the parties that use it; or, chosen by hand
  const plan = releasePlan(st, s);
  const [byHand, setByHand] = useState(!plan);
  const docs = currentDocs(st, s).map((id) => st.docs[id]).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));
  const [picked, setPicked] = useState<string[]>(() => (plan?.docs ?? []).filter((id) => docs.some((d) => d.id === id)));
  // a party unticked keeps none of the picked documents; every party that uses one is ticked to begin with
  const [held, setHeld] = useState<string[]>([]);
  const toggle = (xs: string[], set: (v: string[]) => void, x: string) => set(xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
  const name = (org: string) => L(partyLabel(st, s, org)), bi = (org: string) => partyLabel(st, s, org);
  const join = (xs: string[]) => listIn(xs, lang === "ar" ? "ar" : lang === "ru" ? "ru" : "en", { and: false });
  const docName = (id: string) => L(docOn(s, st.docs[id].type));
  // each picked document to the parties that use it (or had its earlier version) and don't have it yet
  const route = (ids: string[]) => ids.map((d) => ({ doc: d, to: targets.filter((o) => needsDoc(st, s, o, d) && !seesDoc(st, s, o, d)) })).filter((x) => x.to.length);
  const send = (plan: { doc: string; to: string[] }[]) => {
    if (!plan.length) return;
    releaseDocuments(me.actor, s.id, [...new Set(plan.flatMap((x) => x.to))], plan.map((x) => x.doc), plan);
    onClose();
  };
  if (plan && !byHand) {
    const waiting = route(plan.docs);
    return (
      <Modal open wide onClose={onClose} title={say(RELEASE_UI.sendDocuments)}
        footer={<>
          <button onClick={() => setByHand(true)} className={cx(btn.ghost, "me-auto")}>{say(RELEASE_UI.chooseDocuments)}</button>
          <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
          <button onClick={() => send(waiting)} className={btn.primary}>{say(RELEASE_UI.send)}</button>
        </>}>
        <p className="mb-3 text-[13px] text-muted">{say(RELEASE_UI.eachDocumentGoesOnlyTo)}</p>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {waiting.map(({ doc: id, to }) => {
            const d = st.docs[id];
            return (
              <li key={id} className="px-3.5 py-2.5">
                <span className="block text-[13px] font-medium">{docName(id)}{d.version > 1 && <span className="text-faint"> · {L(versionWords(d.version))}</span>}</span>
                <span className="block text-[12px] text-muted"><span className="ltr font-mono">{d.number}</span>{sentByWords(st, d, me.org.id) && <> · {L(sentByWords(st, d, me.org.id)!)}</>}</span>
                <span className="mt-0.5 block text-[12.5px] text-fg">{say(toPartiesWords(to.map(bi)))}</span>
              </li>
            );
          })}
        </ul>
      </Modal>
    );
  }
  const chosen = route(picked);
  // the parties that use one of the picked documents, each with what it gets
  const users = targets.filter((o) => chosen.some((x) => x.to.includes(o)));
  const gets = (o: string) => chosen.filter((x) => x.to.includes(o)).map((x) => x.doc);
  const out = chosen.map((x) => ({ doc: x.doc, to: x.to.filter((o) => !held.includes(o)) })).filter((x) => x.to.length);
  return (
    <Modal open wide onClose={onClose} title={say(RELEASE_UI.sendDocuments)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!out.length} onClick={() => send(out)} className={btn.primary}>{say(RELEASE_UI.send)}</button>
      </>}>
      <div className="space-y-5">
        <section>
          <h3 className="mb-1.5 text-[13px] font-semibold text-fg">{say(RELEASE_UI.documents)}</h3>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {docs.map((d) => {
              const has = seenByOf(st, s, d.id, me.actor);
              return (
                <li key={d.id}>
                  <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 hover:bg-surface-2">
                    <input type="checkbox" checked={picked.includes(d.id)} onChange={() => toggle(picked, setPicked, d.id)} aria-label={docName(d.id)} className="mt-0.5 size-4 shrink-0 accent-sea-500" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium">{docName(d.id)}{d.version > 1 && <span className="text-faint"> · {L(versionWords(d.version))}</span>}</span>
                      <span className="block text-[12px] text-muted"><span className="ltr font-mono">{d.number}</span>{sentByWords(st, d, me.org.id) && <> · {L(sentByWords(st, d, me.org.id)!)}</>} · {fmtDate(d.at, lang)}</span>
                      <span className="block text-[12px] text-faint">{say(seenByWords(has.map(bi)))}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h3 className="mb-1.5 text-[13px] font-semibold text-fg">{say(RELEASE_UI.goesTo)}</h3>
          {!picked.length ? <p className="text-[12.5px] text-muted">{say(RELEASE_UI.pickTheDocumentsTheParties)}</p>
            : !users.length ? <p className="text-[12.5px] text-muted">{say(RELEASE_UI.everyPartyThatUsesThese)}</p>
            : <ul className="divide-y divide-line rounded-xl border border-line">
              {users.map((o) => (
                <li key={o}>
                  <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 hover:bg-surface-2">
                    <input type="checkbox" checked={!held.includes(o)} onChange={() => toggle(held, setHeld, o)} aria-label={name(o)} className="mt-0.5 size-4 shrink-0 accent-sea-500" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium">{name(o)}</span>
                      <span className="block text-[12px] text-muted">{join(gets(o).map(docName))}</span>
                    </span>
                    <span className="shrink-0 text-[12px] text-muted">{L(roleOn(st, s, o))}</span>
                  </label>
                </li>
              ))}
            </ul>}
        </section>
      </div>
    </Modal>
  );
}
