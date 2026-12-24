"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FilePlus2, ShieldCheck, ShieldOff } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { OrgLine, StillNeeded, useNow, useSay } from "@/components/sila/bits";
import { ClientFiles } from "@/components/sila/client";
import { nowMinute } from "@/components/sila/bits";
import { Thread } from "@/components/sila/messages";
import { InvitationShare } from "@/components/sila/share-link";
import { SubmitModal } from "@/components/sila/submit";
import { Badge, btn, Card, CardHeader, cx, DayInput, Empty, field, TabBar } from "@/components/ui";
import { HasOwnBack } from "@/components/shell";
import { endMandate, recordBrokerContract } from "@/lib/sila/store";
import { canRecordBrokerContract, opensFor } from "@/lib/sila/policy";
import { declDay } from "@/lib/sila/filing";
import { clientOffSila } from "@/lib/sila/view";
import { clientPage } from "@/lib/sila/client-page";
import { dotted, useTariff } from "@/components/sila/tariff-codes";
import { useMe } from "@/lib/sila/me";
import { conversationWithWords } from "@/lib/sila/org-words";
import { BROKER_CLIENTS_UI, BROKER_DESK_UI } from "@/lib/sila/broker-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * A client's profile: who they are and what they signed, their files with what each still needs (worked from here),
 * the conversation with them, and what the broker builds up over time: company papers, usual suppliers, HS codes.
 */
function Profile() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const now = useNow();
  useTariff();
  const [sel, setSel] = useState<{ id: string; key: string } | null>(null);
  const [ending, setEnding] = useState(false);
  const [contract, setContract] = useState<{ no: string; on: string } | null>(null);
  // on a phone the files, the conversation and the client's details take turns
  const [view, setView] = useState<"files" | "messages" | "details">(() => (typeof window !== "undefined" && window.location.hash === "#messages" ? "messages" : "files"));
  // the clients themselves are on the desk; without a client, go there
  useEffect(() => { if (!id) router.replace("/broker/"); }, [id, router]);
  if (!me || !id) return null;
  const st = me.st;
  // the client as its page's model has it (client-page.ts clientPage): its appointment, files, papers, suppliers and codes
  const page = clientPage(me, id, now, nowMinute());
  if (!page) return <Card><Empty icon="contacts" title={say(BROKER_CLIENTS_UI.clientNotFound)} sub={say(BROKER_CLIENTS_UI.itMayNotHaveAppointed)} action={<Link href="/broker/" className={btn.secondary}>{say(BROKER_CLIENTS_UI.backToTheDesk)}</Link>} /></Card>;
  const { c, org, mandate: m } = page.data;
  const selFile = sel ? st.shipments.find((x) => x.id === sel.id) : undefined;
  const unread = page.unread;

  return (
    <>
      <div className="rise mb-6">
        <HasOwnBack /><Link href="/broker/" className={cx(btn.ghost, "-ms-3 mb-2")}><ArrowLeft className="size-4" />{say(BROKER_CLIENTS_UI.clientFiles)}</Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="title min-w-0 max-w-full text-[22px] text-fg sm:text-[26px]"><OrgLine org={org} /></h1>
          {page.appointed && <Badge tone={page.appointed.tone}>{say(page.appointed.label)}</Badge>}
          {/* the client's customs representative opens its shipments too (ТК ЕАЭС ст. 401, 405) */}
          {opensFor(st, me.actor, id) && <Link href={`/broker/new/?client=${id}`} className={cx(btn.primary, "ms-auto")}><FilePlus2 className="size-4" />{say(BROKER_DESK_UI.newShipment)}</Link>}
        </div>
        {page.invite && (
          <div className="mt-3">
            <p className="mb-2 text-[13px] text-muted">{say(page.invite)}</p>
            <InvitationShare st={st} from={me.org.id} org={org.id} />
          </div>
        )}
        <div className="mt-1.5 text-[13px] text-muted">
          {[org.ids.cr && (/^CR\b/i.test(org.ids.cr) ? org.ids.cr : `${say(BROKER_CLIENTS_UI.cr)} ${org.ids.cr}`), L(org.city ?? { en: "" })].filter(Boolean).join(" · ")}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-muted">
          <span>{say(page.open)}{page.needed && <> · {say(page.needed)}</>}</span>
          {page.summary.map((x) => <span key={x.label.en}><span className={cx("font-semibold tabular-nums", x.data.tone)}>{x.data.n}</span> {say(x.label)}</span>)}
        </div>
      </div>

      <div className="xl:hidden">
        <TabBar label={say(BROKER_CLIENTS_UI.client)} value={view} onChange={setView} items={[
          { value: "files", label: say(BROKER_CLIENTS_UI.files), count: c.files.length },
          ...(org.member ? [{ value: "messages" as const, label: say(BROKER_CLIENTS_UI.messages), count: unread || undefined }] : []),
          { value: "details", label: say(BROKER_CLIENTS_UI.appointmentAndPapers) },
        ]} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className={cx("min-w-0 space-y-6", view === "details" && "max-xl:hidden")}>
          <Card className={cx(view !== "files" && "max-xl:hidden")}>
            <CardHeader title={say(BROKER_CLIENTS_UI.files)} count={c.files.length} sub={say(BROKER_CLIENTS_UI.eachOpenFileAndThe)} />
            <ClientFiles me={me} files={c.files} onSubmit={(file, key) => setSel({ id: file, key })} />
          </Card>
          {org.member && (
            <div id="messages" className={cx("scroll-mt-20", view !== "messages" && "max-xl:hidden")}>
              <Card className="overflow-hidden">
                <CardHeader title={say(BROKER_CLIENTS_UI.messages)} count={unread || undefined} sub={say(conversationWithWords(L(org.short)))} />
                <Thread key={id} me={me} other={id} files={c.files} className="h-[460px]" />
              </Card>
            </div>
          )}
        </div>

        <div className={cx("space-y-6", view !== "details" && "max-xl:hidden")}>
          {m && (
            <Card>
              <CardHeader title={say(BROKER_CLIENTS_UI.appointment)} />
              <div className="space-y-2.5 px-5 py-4 text-[12.5px]">
                <div className="flex justify-between gap-3"><span className="text-muted">{say(BROKER_CLIENTS_UI.since)}</span><span>{page.appointed && say(page.appointed.since)}</span></div>
                {/* its own contract with the client, which box 54 of the declaration names (RL-07): never Sila's appointment id. Shown
                    only once recorded: whether the declaration names it is the broker's call, and the sheet asks for it there (c37) */}
                {m.contract && <div className="border-t border-line pt-2.5">
                  <div className="flex justify-between gap-3"><span className="text-muted">{say(BROKER_CLIENTS_UI.contract)}</span>
                    {!contract && <span className="text-end">{`№ ${m.contract.no} · ${declDay(m.contract.on)}`}</span>}</div>
                  {canRecordBrokerContract(m, me.actor) && (contract ? <div className="mt-2 flex flex-wrap gap-2">
                    <input value={contract.no} onChange={(e) => setContract({ ...contract, no: e.target.value })} aria-label={say(BROKER_CLIENTS_UI.contractNo)} placeholder={say(BROKER_CLIENTS_UI.contractNo)} className={cx(field, "min-w-[140px] flex-1 py-1.5 text-[13px]")} />
                    <DayInput value={contract.on} onChange={(e) => setContract({ ...contract, on: e.target.value })} aria-label={say(BROKER_CLIENTS_UI.contractOn)} className={cx(field, "w-[150px] py-1.5 text-[13px]")} />
                    <button type="button" disabled={!contract.no.trim() || !contract.on} onClick={async () => { await recordBrokerContract(me.actor, m.id, contract.no.trim(), contract.on); setContract(null); }} className={cx(btn.primary, "px-3 py-1.5 text-[12.5px]")}>{say(BROKER_CLIENTS_UI.record)}</button>
                    <button type="button" onClick={() => setContract(null)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(UI.cancel)}</button>
                    <StillNeeded items={[!contract.no.trim() && say(BROKER_CLIENTS_UI.needContractNo), !contract.on && say(BROKER_CLIENTS_UI.needContractOn)]} className="w-full" />
                  </div> : <button type="button" onClick={() => setContract({ no: m.contract?.no ?? "", on: m.contract?.on ?? "" })} className="mt-1 text-[12.5px] font-medium text-accent-text">{say(BROKER_CLIENTS_UI.change)}</button>)}
                </div>}
                <div className="flex items-center gap-1.5 border-t border-line pt-2.5 text-muted">
                  {m.shareWithCustoms ? <><ShieldCheck className="size-4 shrink-0 text-sea-500" />{say(BROKER_CLIENTS_UI.consentsToShareFilesWith)}</> : <><ShieldOff className="size-4 shrink-0" />{say(BROKER_CLIENTS_UI.noConsentToShareWith)}</>}
                </div>
                {/* the broker ends its appointment too (Civil Code, the agent's withdrawal): the files not declared go back to the client */}
                {m.state === "active" && <div className="border-t border-line pt-2.5">
                  {ending ? <div className="space-y-2">
                    <p className="text-muted">{say(clientOffSila(me.st, m.importer) ? BROKER_CLIENTS_UI.yourOffSilaClientSFiles : BROKER_CLIENTS_UI.yourClientSFilesThat)}</p>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => { endMandate(me.actor, m.id); setEnding(false); }} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{say(BROKER_CLIENTS_UI.endTheAppointment)}</button>
                      <button onClick={() => setEnding(false)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(UI.cancel)}</button>
                    </div>
                  </div> : <button onClick={() => setEnding(true)} className="text-[12.5px] font-medium text-accent-text">{say(BROKER_CLIENTS_UI.endTheAppointment)}</button>}
                </div>}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title={say(BROKER_CLIENTS_UI.companyPapers)} sub={say(BROKER_CLIENTS_UI.keptOnceAndAddedTo)} />
            {page.papers.length === 0 ? <p className="px-5 py-4 text-[12.5px] text-muted">{say(BROKER_CLIENTS_UI.noneYet)}</p> : (
              <ul className="divide-y divide-line text-[12.5px]">
                {page.papers.map((p) => <li key={p.data.doc} className="flex items-center justify-between gap-3 px-5 py-2.5"><span>{L(p.name)}</span><span className={cx(p.data.soon ? "font-medium text-warn" : "text-muted")}>{say(p.until)}</span></li>)}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title={say(BROKER_CLIENTS_UI.usualSuppliers)} count={page.suppliers.length} />
            {page.suppliers.length === 0 ? <p className="px-5 py-4 text-[12.5px] text-muted">{say(BROKER_CLIENTS_UI.noneYet)}</p> : (
              <ul className="divide-y divide-line text-[12.5px]">{page.suppliers.map((o) => <li key={o} className="px-5 py-2.5"><OrgLine org={st.orgs[o]} /></li>)}</ul>
            )}
          </Card>

          <Card>
            <CardHeader title={say(BROKER_CLIENTS_UI.hsCodesUsedForThis)} sub={say(BROKER_CLIENTS_UI.soTheSameGoodsAre)} />
            {page.codes.length === 0 ? <p className="px-5 py-4 text-[12.5px] text-muted">{say(BROKER_CLIENTS_UI.noneYet)}</p> : (
              <ul className="divide-y divide-line text-[12.5px]">
                {page.codes.map((x) => (
                  <li key={x.data.code} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <span className="min-w-0"><span className="ltr font-mono text-[12px]">{dotted(x.data.code)}</span> <span className="text-muted">{L(x.name)}</span></span>
                    <span className="shrink-0 text-faint">{say(x.files)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {sel && selFile && <SubmitModal key={sel.id + sel.key} s={selFile} itemKey={sel.key} me={me} onClose={() => setSel(null)} />}
    </>
  );
}

export default function ClientPage() {
  return <Suspense fallback={null}><Profile /></Suspense>;
}
