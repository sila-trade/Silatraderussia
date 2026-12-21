"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, FilePlus2, FileSignature, UserPlus } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { OrgLine, useNow, useSay } from "@/components/sila/bits";
import { clientCardWords, countLabel, inviteSentWords, oweLabel, unreadLabel } from "@/lib/sila/requests-words";
import { brokerFiles } from "@/lib/sila/broker-words";
import { type Client, clientsOf } from "@/lib/sila/broker-words";
import { nowMinute } from "@/components/sila/bits";
import { Arriving, DueSoon, NeedsYou } from "@/components/sila/overview";
import { deskPage } from "@/lib/sila/desk-page";
import { btn, Card, cx, DayInput, Empty, field, label, Modal, PageHeader, TabBar } from "@/components/ui";
import { dueOf, isActionable, isOpen, owedNow, stage } from "@/lib/sila/engine";
import { useMe, type Me } from "@/lib/sila/me";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { inviteClient, recordClient } from "@/lib/sila/store";
import { invitesClients, openFor, recordsClients } from "@/lib/sila/policy";
import { InvitationLink } from "@/components/sila/share-link";
import { heldBack } from "@/lib/sila/bank";
import { BROKER_CLIENTS_UI, BROKER_DESK_UI } from "@/lib/sila/broker-ui";
import { useRouter } from "next/navigation";
import { UI } from "@/lib/sila/ui-words";

/**
 * The broker's desk: what needs the broker now, then its files by arrival, as every desk leads with its files; then one
 * card per client, the ones that need the broker first (a card shows the client's open files and what they still need;
 * opening it goes to the client's profile), and the documents due beside them.
 */
export default function Desk() {
  const me = useMe();
  const say = useSay();
  const now = useNow();
  const [inviting, setInviting] = useState(false);
  // on a phone the three lists take turns, the files first (the owner, 1 December: "shipments like we always had", not
  // the clients); on a wide screen the files and the clients stand in the main column, the documents due beside them
  const [view, setView] = useState<"files" | "due" | "clients">("files");
  const [inv, setInv] = useState({ name: "", email: "" });
  const [sent, setSent] = useState<{ org: string; name: string } | null>(null);
  const close = () => { setInviting(false); setSent(null); setInv({ name: "", email: "" }); };
  // a client whose contract with the brokerage was signed outside Sila (ТК ЕАЭС ст. 401, 405): recorded, its files are
  // the broker's to open
  const router = useRouter();
  const NO_CLIENT = { name: "", inn: "", kpp: "", ogrn: "", address: "", email: "", no: "", on: "" };
  const [recording, setRecording] = useState(false);
  const [rec, setRec] = useState(NO_CLIENT);
  const closeRec = () => { setRecording(false); setRec(NO_CLIENT); };
  const recOk = !!rec.name.trim() && !!rec.address.trim() && /^\s*\d{13}(\d{2})?\s*$/.test(rec.ogrn) && /^\s*\d{10}(\d{2})?\s*$/.test(rec.inn) && (!rec.kpp.trim() || /^\d{4}[\dA-Z]{2}\d{3}$/.test(rec.kpp.trim())) && (!rec.email.trim() || /\S+@\S+\.\S+/.test(rec.email)) && !!rec.no.trim() && !!rec.on;
  if (!me) return null;
  // still moving, and an approved declaration until its the customs system number is recorded (filing it is the broker's step)
  const live = brokerFiles(me.st, me.org.id).filter((s) => openFor(me.st, s, me.org.id));
  const clients = clientsOf(me, nowMinute());
  // the desk's lists as its model lays them out (desk-page.ts deskPage): what needs the broker, the files by arrival, the
  // documents due; the clients' cards between them
  const page = deskPage(me, now), block = (id: string) => page.find((b) => b.id === id && b.shown);
  const needs = block("needs you"), arriving = block("arriving"), due = block("documents due");
  const count = (k: ReturnType<typeof stage>) => live.filter((s) => stage(s) === k).length;
  const myItems = owedNow(live, me.org.id, now).length;
  const dueCount = live.flatMap((s) => s.checklist.filter((i) => isActionable(i, s, now) && !heldBack(me.st, s, i) && !!dueOf(i))).length;
  const summary: [number, string, string][] = [
    [count("problems"), say(countLabel("label.filesToFix", count("problems"))), "text-bad"],
    [myItems, say(oweLabel(myItems)), "text-warn"],
    [count("ready"), say(countLabel("label.filesReady", count("ready"))), "text-ok"],
    [count("collecting"), say(countLabel("label.filesCollecting", count("collecting"))), "text-fg"],
    [count("declared"), say(countLabel("label.declarationsSigned", count("declared"))), "text-fg"],
  ];

  return (
    <>
      <PageHeader title={say(BROKER_DESK_UI.desk)} 
        // the broker invites a client, which opens its own files and names it; or records one it holds a contract with
        // outside Sila and opens that client's files itself (the owner, 15 December; before, 3 November, it opened none)
        actions={<>
          {recordsClients(me.st, me.actor) && <Link href="/broker/new/" className={btn.primary}><FilePlus2 className="size-4" />{say(BROKER_DESK_UI.newShipment)}</Link>}
          {recordsClients(me.st, me.actor) && <button onClick={() => setRecording(true)} className={btn.secondary}><FileSignature className="size-4" />{say(BROKER_DESK_UI.recordAClient)}</button>}
          {invitesClients(me.st, me.actor) && <button onClick={() => setInviting(true)} className={btn.secondary}><UserPlus className="size-4" />{say(BROKER_DESK_UI.inviteAClient)}</button>}
        </>} />

      <div className="-mt-1 mb-6 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-muted">
        {summary.filter(([n]) => n > 0).map(([n, label, tone]) => <span key={label}><span className={cx("font-semibold tabular-nums", tone)}>{n}</span> {label}</span>)}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {needs && <NeedsYou me={me} block={needs} />}
          <div className="xl:hidden">
            <TabBar label={say(BROKER_DESK_UI.desk)} value={view} onChange={setView} items={[
              { value: "files", label: say(BROKER_DESK_UI.files), count: live.length || undefined },
              { value: "due", label: say(BROKER_DESK_UI.due), count: dueCount || undefined },
              { value: "clients", label: say(BROKER_DESK_UI.clients), count: clients.length },
            ]} />
          </div>
          {arriving && <div className={cx(view !== "files" && "max-xl:hidden")}><Arriving me={me} block={arriving} /></div>}
          <section className={cx(view !== "clients" && "max-xl:hidden")}>
            <h2 className="mb-3 text-[15px] font-semibold max-xl:sr-only">{say(BROKER_DESK_UI.clients)}</h2>
            {clients.length === 0 ? <Card><Empty icon="queue" title={say(BROKER_DESK_UI.noClientsYet)} sub={say(BROKER_DESK_UI.clientsAppearHereWhenThey)} /></Card> : (
              <ClientCards me={me} clients={clients} />
            )}
          </section>
        </div>
        <div className="space-y-6">
          {due && <div className={cx(view !== "due" && "max-xl:hidden")}><DueSoon me={me} block={due} /></div>}
        </div>
      </div>
      <Modal open={inviting} onClose={close} title={say(BROKER_DESK_UI.inviteAClient)}
        footer={sent ? <button onClick={close} className={btn.primary}>{say(BROKER_DESK_UI.done)}</button> : <><button onClick={close} className={btn.ghost}>{say(UI.cancel)}</button>
          <button disabled={!inv.name.trim() || !/\S+@\S+\.\S+/.test(inv.email)} onClick={async () => { const org = await inviteClient(me.actor, inv.name, inv.email); if (org) setSent({ org, name: inv.name.trim() }); }} className={btn.primary}>{say(BROKER_DESK_UI.sendTheInvitation)}</button></>}>
        {sent ? (
          <div className="space-y-3">
            <p className="text-[13.5px] text-muted">{say(inviteSentWords(sent.name))}</p>
            <InvitationLink st={me.st} from={me.org.id} org={sent.org} />
          </div>
        ) : <>
        <p className="mb-3 text-[13px] text-muted">{say(BROKER_DESK_UI.itGetsALinkTo)}</p>
        <div className="space-y-3">
          <div><label className={label} htmlFor="inv-name">{say(BROKER_DESK_UI.companyName)}</label><input id="inv-name" value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="inv-email">{say(UI.itsEmail)}</label><input id="inv-email" type="email" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} className={cx(field, "ltr")} /></div>
        </div>
        </>}
      </Modal>
      <Modal open={recording} onClose={closeRec} title={say(BROKER_DESK_UI.recordAClient)}
        footer={<><button onClick={closeRec} className={btn.ghost}>{say(UI.cancel)}</button>
          <button disabled={!recOk} onClick={async () => {
            const org = await recordClient(me.actor, { name: rec.name.trim(), inn: rec.inn.trim(), ...(rec.kpp.trim() ? { kpp: rec.kpp.trim() } : {}), ogrn: rec.ogrn.trim(), address: rec.address.trim(), ...(rec.email.trim() ? { email: rec.email.trim() } : {}), contract: { no: rec.no.trim(), on: rec.on } });
            if (org) { closeRec(); router.push(`/broker/clients/?id=${org}`); }
          }} className={btn.primary}>{say(BROKER_CLIENTS_UI.record)}</button></>}>
        <p className="mb-3 text-[13px] text-muted">{say(BROKER_DESK_UI.recordAClientHint)}</p>
        <div className="space-y-3">
          <div><label className={label} htmlFor="rec-name">{say(BROKER_DESK_UI.companyName)}</label><input id="rec-name" value={rec.name} onChange={(e) => setRec({ ...rec, name: e.target.value })} className={field} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="rec-inn">{say(BROKER_DESK_UI.inn)}</label><input id="rec-inn" inputMode="numeric" value={rec.inn} onChange={(e) => setRec({ ...rec, inn: e.target.value })} className={cx(field, "ltr")} /></div>
            <div><label className={label} htmlFor="rec-kpp">{say(BROKER_DESK_UI.kpp)}</label><input id="rec-kpp" value={rec.kpp} onChange={(e) => setRec({ ...rec, kpp: e.target.value.toUpperCase() })} className={cx(field, "ltr")} /></div>
          </div>
          <div><label className={label} htmlFor="rec-ogrn">{say(BROKER_DESK_UI.ogrn)}</label><input id="rec-ogrn" inputMode="numeric" value={rec.ogrn} onChange={(e) => setRec({ ...rec, ogrn: e.target.value })} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="rec-address">{say(BROKER_DESK_UI.registeredAddress)}</label><input id="rec-address" value={rec.address} onChange={(e) => setRec({ ...rec, address: e.target.value })} className={field} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="rec-no">{say(BROKER_CLIENTS_UI.contractNo)}</label><input id="rec-no" value={rec.no} onChange={(e) => setRec({ ...rec, no: e.target.value })} className={field} /></div>
            <div><label className={label} htmlFor="rec-on">{say(BROKER_CLIENTS_UI.contractOn)}</label><DayInput id="rec-on" value={rec.on} onChange={(e) => setRec({ ...rec, on: e.target.value })} className={field} /></div>
          </div>
          <div><label className={label} htmlFor="rec-email">{say(BROKER_DESK_UI.emailOptional)}</label><input id="rec-email" type="email" value={rec.email} onChange={(e) => setRec({ ...rec, email: e.target.value })} className={cx(field, "ltr")} /></div>
        </div>
      </Modal>
    </>
  );
}

function ClientCard({ me, c }: { me: Me; c: Client }) {
  const { L } = useT();
  const say = useSay();
  const now = useNow();
  const org = me.st.orgs[c.id];
  const outstanding = c.open.reduce((n, s) => n + s.checklist.filter(isOpen).length, 0);
  const fix = c.open.filter((s) => stage(s) === "problems").length;
  const owe = owedNow(c.open, me.org.id, now).length;
  const ready = c.open.filter((s) => stage(s) === "ready").length;
  const unread = me.st.messages.filter((m) => m.from === c.id && m.to === me.org.id && !m.read).length;
  const needs: [number, string, string][] = [
    [fix, say(countLabel("label.filesToFix", fix)), "text-bad"],
    [owe, say(oweLabel(owe)), "text-warn"],
    [ready, say(countLabel("label.filesReady", ready)), "text-ok"],
    [unread, say(unreadLabel(unread)), "text-sea-600"],
  ];
  const shown = c.open.slice(0, 3);
  const past = c.files.length - c.open.length, cw = clientCardWords({ open: c.open.length, past, outstanding, now });
  return (
    <Link href={`/broker/clients/?id=${c.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:border-sea-300 hover:shadow-raised">
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
        <div className="min-w-0">
          <div className="flex min-w-0 text-[16px] font-semibold text-fg"><OrgLine org={org} /></div>
          <div className="mt-0.5 text-[12.5px] text-muted">
            {say(cw.open)}
            {cw.past && <> · {say(cw.past)}</>}
            {cw.outstanding && <> · {say(cw.outstanding)}</>}
          </div>
        </div>
        <ChevronRight className="mt-1 size-5 shrink-0 text-faint transition group-hover:text-accent-text" />
      </div>
      {(needs.some(([n]) => n > 0) || (c.mandate && c.mandate.state !== "active")) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-5 pb-3 text-[12.5px] text-muted">
          {needs.filter(([n]) => n > 0).map(([n, label, tone]) => <span key={label}><span className={cx("font-semibold tabular-nums", tone)}>{n}</span> {label}</span>)}
          {c.mandate && c.mandate.state === "pending" && (org.member
            ? <span className="text-warn">{say(BROKER_DESK_UI.appointmentWaitingForTheClient)}</span>
            : <span className="text-warn">{say(clientCardWords({ open: 0, past: 0, outstanding: 0, invited: c.mandate.from, now }).invited)}</span>)}
        </div>
      )}
      {shown.length > 0 && (
        <ul className="mt-auto divide-y divide-line border-t border-line">
          {shown.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
              <span className="min-w-0 truncate text-[13px] text-fg">{L(s.goods)}</span>
              {/* (its status is on the desk's lists: the card names the file) */}
              <span className="ltr shrink-0 font-mono text-[12px] text-muted">{s.id}</span>
            </li>
          ))}
          {c.open.length > shown.length && <li className="px-5 py-2 text-[12px] text-muted">{say(cw.more(c.open.length - shown.length))}</li>}
        </ul>
      )}
    </Link>
  );
}

/** The brokerage's clients, a card each, in pages, found by name, e-mail or identifier. */
function ClientCards({ me, clients }: { me: Me; clients: Client[] }) {
  const say = useSay();
  const [q, setQ] = useState("");
  const listed = clients.filter((c) => { const o = me.st.orgs[c.id]; return found(q, o?.name, o?.short, o?.email, ...Object.values(o?.ids ?? {})); });
  // (as many cards as fit, never fewer than any list's ten: on a phone the desk showed its three clients two a page)
  const { shown, top, pager } = usePages(listed, `${clients.length}|${q}`, true);
  return (
    <>
      <div className="mb-3"><SearchBox value={q} onChange={setQ} placeholder={say(BROKER_DESK_UI.searchByClientNameE)} /></div>
      {listed.length === 0 && <Card><Empty icon="queue" title={say(BROKER_DESK_UI.nothingFound)} /></Card>}
      <div ref={top} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {shown.map((c) => <div key={c.id} data-row className="grid min-w-0 grid-cols-1"><ClientCard me={me} c={c} /></div>)}
      </div>
      {pager}
    </>
  );
}
