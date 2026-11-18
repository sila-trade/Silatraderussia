"use client";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Check, X } from "lucide-react";
import { MODE_ICON, OrgLine, useNow, useSay } from "@/components/sila/bits";
import { brokerAnsweredWords, brokerDeclineLine, brokerDeclineTitle } from "@/lib/sila/requests-words";
import type { State } from "@/lib/sila/types";
import { askedOf, briefCard, requestsPage } from "@/lib/sila/requests-card";
import type { PageBlock } from "@/lib/sila/page";
import { BlockHeader } from "@/components/sila/page-block";
import { btn, Card, CardHeader, cx, Empty, field, label, Modal, PageHeader } from "@/components/ui";
import { dotted, useTariff } from "@/components/sila/tariff-codes";
import type { Asked } from "@/lib/sila/types";
import { useMe } from "@/lib/sila/me";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { acceptAppointment, acceptShipment, declineAppointment, declineShipment } from "@/lib/sila/store";
import { BROKER_REQUESTS_UI } from "@/lib/sila/broker-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * What waits for the brokerage's answer: the shipments its clients asked it to take on, and the appointments importers
 * signed, each with the shipments it was signed for. Accepted, the shipment (or the client and its shipments) is on the
 * desk; declined, the client chooses another broker. Either way the client is told. Below them, the importers that
 * invited the brokerage and sign its appointment next: there is nothing to answer until they have.
 */
export default function Requests() {
  const me = useMe();
  const say = useSay();
  // declining an appointment (its importer) or one shipment (its file)
  const [declining, setDeclining] = useState<{ importer: string; file?: string } | null>(null);
  const [reason, setReason] = useState("");
  const [answered, setAnswered] = useState<{ importer: string; file?: string; yes: boolean } | null>(null);
  // a shipment's brief, opened before answering it (under an appointment, the answer is the appointment's)
  const [brief, setBrief] = useState<{ x: Asked; appointment?: boolean } | null>(null);
  const [q, setQ] = useState("");
  // the page as its model lays it out (requests-card.ts requestsPage): each thing said once there
  const page = me ? requestsPage(me.st, me.org.id) : [], shipments = page.find((b) => b.id === "shipments asked")?.rows ?? [];
  // (a shipment found by its file number, its goods, or its client's or supplier's name)
  const called = (id: string) => [me?.st.orgs[id]?.name.en, me?.st.orgs[id]?.name.ar];
  // (each shipment asked, by its number: the brief opens on it)
  const all = me ? askedOf(me.st, me.org.id) : [], byId = (id?: string) => all.find((x) => x.id === id);
  const asked = shipments.map((r) => ({ r, x: byId(r.key) })).filter((v): v is { r: (typeof v)["r"]; x: Asked } => !!v.x && found(q, v.x.id, v.x.goods.en, v.x.goods.ar, ...called(v.x.importer), ...called(v.x.exporter)));
  const { shown, top, pager } = usePages(asked, `${shipments.length}|${q}`);
  if (!me) return null;
  const st = me.st;
  const draw = (b: PageBlock) => {
    switch (b.id) {
      case "shipments asked": return (
        <Card className="mb-4">
          <BlockHeader title={b.title} count={b.rows?.length} />
          <div className="border-b border-line px-5 py-3"><SearchBox value={q} onChange={setQ} placeholder={say(BROKER_REQUESTS_UI.searchByFileGoodsOr)} /></div>
          {asked.length === 0 && <Empty icon="inbox" title={say(BROKER_REQUESTS_UI.nothingFound)} />}
          <div ref={top}><ul className="divide-y divide-line">
            {shown.map(({ r, x }) => {
              const Icon = MODE_ICON[x.mode];
              return (
                <li key={x.id} data-row className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                  <Icon className="size-4 shrink-0 text-faint rtl:-scale-x-100" />
                  <span className="min-w-0 flex-1 basis-60 text-[13px]">
                    <button onClick={() => setBrief({ x })} className="block text-start font-medium text-accent-text hover:underline">{say(r.heading)}</button>
                    {r.line && <span className="block text-[12.5px] text-muted">{say(r.line)}</span>}
                  </span>
                  <span className="flex gap-2">
                    <button onClick={() => setDeclining({ importer: x.importer, file: x.id })} className={cx(btn.secondary, "px-3 py-1.5")}><X className="size-4" />{say(BROKER_REQUESTS_UI.decline)}</button>
                    <button onClick={() => void take(x.importer, x.id)} className={cx(btn.primary, "px-3 py-1.5")}><Check className="size-4" />{say(BROKER_REQUESTS_UI.accept)}</button>
                  </span>
                </li>
              );
            })}
          </ul></div>
          {pager}
        </Card>
      );
      case "an appointment": return (
        <Card className="mb-4">
          <CardHeader title={<OrgLine org={st.orgs[b.key!]} />} sub={b.line && say(b.line)} />
          {(b.rows?.length ?? 0) > 0 && (
            <ul className="divide-y divide-line">
              {b.rows!.map((r) => { const x = byId(r.key); if (!x) return null; const Icon = MODE_ICON[x.mode];
                return (
                  <li key={x.id} className="flex items-start gap-3 px-5 py-3">
                    <Icon className="mt-0.5 size-4 shrink-0 text-faint rtl:-scale-x-100" />
                    <span className="min-w-0 text-[13px]">
                      <button onClick={() => setBrief({ x, appointment: true })} className="block text-start font-medium text-accent-text hover:underline">{say(r.heading)}</button>
                      {r.line && <span className="block text-[12.5px] text-muted">{say(r.line)}</span>}
                    </span>
                  </li>
                ); })}
            </ul>
          )}
          {b.text && b.text.length > 1 && <p className="px-5 py-3.5 text-[13px] text-muted">{say(b.text[0])}</p>}
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
            {b.text && <span className="me-auto text-[12.5px] text-muted">{say(b.text[b.text.length - 1])}</span>}
            <button onClick={() => setDeclining({ importer: b.key! })} className={cx(btn.secondary, "px-3 py-1.5")}><X className="size-4" />{say(BROKER_REQUESTS_UI.decline)}</button>
            <button onClick={() => void accept(b.key!)} className={cx(btn.primary, "px-3 py-1.5")}><Check className="size-4" />{say(BROKER_REQUESTS_UI.accept)}</button>
          </div>
        </Card>
      );
      case "no requests": return <Card><Empty icon="inbox" title={b.title ? say(b.title) : ""} sub={b.line && say(b.line)} /></Card>;
      case "invites": return (
        <Card className="mt-6">
          <BlockHeader title={b.title} count={b.rows?.length} />
          <ul className="divide-y divide-line">
            {(b.rows ?? []).map((r) => (
              <li key={r.key} className="px-5 py-3 text-[13px]">
                <OrgLine org={st.orgs[r.key!]} className="font-medium text-fg" />
                {r.line && <span className="mt-0.5 block text-[12.5px] text-muted">{say(r.line)}</span>}
              </li>
            ))}
          </ul>
        </Card>
      );
    }
  };
  const accept = async (importer: string) => { await acceptAppointment(me.actor, importer); setAnswered({ importer, yes: true }); };
  const take = async (importer: string, file: string) => { await acceptShipment(me.actor, file); setAnswered({ importer, file, yes: true }); };
  const decline = async () => {
    if (!declining) return;
    if (declining.file) await declineShipment(me.actor, declining.file, reason.trim() || undefined);
    else await declineAppointment(me.actor, declining.importer, reason.trim() || undefined);
    setAnswered({ ...declining, yes: false }); setDeclining(null); setReason("");
  };
  return (
    <>
      <PageHeader title={say(BROKER_REQUESTS_UI.requests)} />
      {answered && (
        <p role="status" className="mb-4 text-[13px] text-muted">
          {answered.file
            ? answered.yes
              ? <>{say(brokerAnsweredWords(st, answered))}<Link href={`/broker/file/?id=${answered.file}`} className="font-medium text-accent-text hover:underline">{say(BROKER_REQUESTS_UI.openTheFile)}</Link></>
              : say(brokerAnsweredWords(st, answered))
            : answered.yes
            ? <>{say(brokerAnsweredWords(st, answered))}<Link href={`/broker/clients/?id=${answered.importer}`} className="font-medium text-accent-text hover:underline">{say(BROKER_REQUESTS_UI.openTheClient)}</Link></>
            : say(brokerAnsweredWords(st, answered))}
        </p>
      )}
      {/* the page as its model lays it out */}
      {page.filter((b) => b.shown).map((b) => <Fragment key={`${b.id} ${b.key ?? ""}`}>{draw(b)}</Fragment>)}
      <Brief x={brief?.x ?? null} st={st} appointment={brief?.appointment} onClose={() => setBrief(null)}
        onDecline={(x) => { setBrief(null); setDeclining(brief?.appointment ? { importer: x.importer } : { importer: x.importer, file: x.id }); }}
        onAccept={(x) => { setBrief(null); void (brief?.appointment ? accept(x.importer) : take(x.importer, x.id)); }} />
      <Modal open={!!declining} onClose={() => { setDeclining(null); setReason(""); }} title={declining ? say(brokerDeclineTitle(st, declining)) : ""}
        footer={<><button onClick={() => { setDeclining(null); setReason(""); }} className={btn.ghost}>{say(UI.cancel)}</button><button onClick={() => void decline()} className={btn.primary}>{say(BROKER_REQUESTS_UI.decline)}</button></>}>
        <p className="text-[13px] text-muted">{declining ? say(brokerDeclineLine(st, declining)) : ""}</p>
        <label className={cx(label, "mt-4")} htmlFor="decline-why">{say(BROKER_REQUESTS_UI.reasonOptional)}</label>
        <textarea id="decline-why" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
      </Modal>
    </>
  );
}

/**
 * A shipment a client asked the brokerage to take on, in brief, to answer it from: who and from where, the route and
 * dates, the delivery terms, the goods by their tariff lines and the approvals they need, the documents and who sends
 * each, and whether customs sees the file before arrival. The documents themselves come once the broker accepts. A
 * shipment that came with a new appointment is answered with the appointment.
 */
function Brief({ x, st, appointment, onClose, onAccept, onDecline }: { x: Asked | null; st: State; appointment?: boolean; onClose: () => void; onAccept: (x: Asked) => void; onDecline: (x: Asked) => void }) {
  const now = useNow();
  const say = useSay();
  useTariff();
  if (!x) return null;
  // the shipment in brief, as the brokerage reads it (requests-card.ts)
  const c = briefCard(st, x, now);
  return (
    <Modal open onClose={onClose} title={say(c.title)}
      footer={<><button onClick={() => onDecline(x)} className={btn.secondary}><X className="size-4" />{appointment ? say(BROKER_REQUESTS_UI.declineTheAppointment) : say(BROKER_REQUESTS_UI.decline)}</button><button onClick={() => onAccept(x)} className={btn.primary}><Check className="size-4" />{appointment ? say(BROKER_REQUESTS_UI.acceptTheAppointment) : say(BROKER_REQUESTS_UI.accept)}</button></>}>
      <dl className="divide-y divide-line text-[13px]">
        {c.rows.map((r) => <div key={r.label.en} className="grid gap-x-4 py-2 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">{say(r.label)}</dt><dd className="text-fg">{say(r.value ?? r.data?.terms)}</dd></div>)}
      </dl>
      {c.goods.length > 0 && (
        <div className="mt-4">
          <h3 className="text-[13px] font-semibold text-fg">{say(BROKER_REQUESTS_UI.goods)}</h3>
          <ul className="mt-1 space-y-1 text-[13px]">{c.goods.map((g, i) => <li key={`${g.data.hs}-${i}`}><span className="ltr font-mono text-[12.5px] text-muted">{dotted(g.data.hs)}</span> {say(g.name)}</li>)}</ul>
        </div>
      )}
      {c.docs.length > 0 && (
        <div className="mt-4">
          <h3 className="text-[13px] font-semibold text-fg">{say(BROKER_REQUESTS_UI.documentsAndWhoSendsThem)}</h3>
          <ul className="mt-1 space-y-1 text-[13px]">{c.docs.map((d) => <li key={d.data.owner}><span className="font-medium text-fg">{say(d.who)}</span><span className="text-muted">: {say(d.items)}</span></li>)}</ul>
          <p className="mt-2 text-[12.5px] text-muted">{say(c.docsReach)}</p>
        </div>
      )}
    </Modal>
  );
}
