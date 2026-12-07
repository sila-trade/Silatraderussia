"use client";
import { agenciesOn } from "@/lib/sila/env";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Building2, CircleCheck, Files, Radar, ShieldCheck, type LucideIcon } from "lucide-react";
import { useSay } from "@/components/sila/bits";
import { DailyBars, ShareRows } from "@/components/sila/bars";
import { checkName, type Ops } from "@/components/sila/platform";
import { btn, Card, CardHeader, cx, PageHeader, Stat } from "@/components/ui";
import { fmtDate, homeDays } from "@/lib/format";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { openFindings } from "@/lib/sila/diligence";
import { stage } from "@/lib/sila/engine";
import { alertsOf } from "@/lib/sila/kyb";
import { linesBehind } from "@/lib/sila/monitoring";
import { useMe } from "@/lib/sila/me";
import { atCustoms, reviewQueue } from "@/lib/sila/policy";
import { useT } from "@/components/i18n-provider";
import { jobsBehindWords, listedOrgs, screeningToDecideWords, sentToCustomsWords, sourceChangesWords, verifyQueueWords, waitingSinceWords } from "@/lib/sila/admin-words";
import { AD_ADMIN_UI } from "@/lib/sila/admin-ui";

type Need = { key: string; icon: LucideIcon; what: string; when?: string; href: string; act: string };

/** Sila's admin's home: what needs the admin now, each with where to do it; then how the platform is used. */
export default function AdminHome() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  // what Sila does by itself that is behind (the server's own checks; the platform health page lists them all)
  const [ops, setOps] = useState<Ops | null>(null);
  useEffect(() => { if (LIVE) api<Ops>("GET", "/api/ops").then(setOps).catch(() => {}); }, []);
  if (!me) return null;
  const st = me.st;
  const queue = reviewQueue(st);
  const oldest = queue.map((v) => v.at).sort()[0];
  const orgs = listedOrgs(st.orgs);
  const toDecide = orgs.reduce((n, o) => n + alertsOf(o).filter((a) => a.state === "open").length + openFindings(o).length, 0);
  const changes = (st.regChanges ?? []).filter((c) => c.state === "open").length;
  const behind = linesBehind(ops?.checks ?? []);
  const needs: Need[] = [
    ...(queue.length ? [{ key: "verify", icon: ShieldCheck, href: "/admin/verifications/", act: say(AD_ADMIN_UI.review),
      what: say(verifyQueueWords(queue.length)),
      when: oldest ? say(waitingSinceWords(oldest)) : undefined }] : []),
    ...(toDecide ? [{ key: "screen", icon: Radar, href: "/admin/monitoring/", act: say(AD_ADMIN_UI.decide),
      what: say(screeningToDecideWords(toDecide)) }] : []),
    ...(changes ? [{ key: "rules", icon: Files, href: "/admin/rules/", act: say(AD_ADMIN_UI.review),
      what: say(sourceChangesWords(changes)) }] : []),
    ...(behind.length ? [{ key: "health", icon: Building2, href: "/admin/health/", act: say(AD_ADMIN_UI.open),
      what: say(jobsBehindWords(behind.length)) }] : []),
  ];
  const docs = Object.values(st.docs).filter((d) => d.source !== "papers");
  const direct = docs.filter((d) => st.orgs[d.submittedBy]?.profile === "exporter" || st.orgs[d.submittedBy]?.profile === "forwarder").length;
  const live = st.shipments.filter((s) => stage(s) !== "declared" && stage(s) !== "cancelled");
  const shared = live.filter((s) => atCustoms(s)).length;
  // documents signed into files, per day for the last two weeks, counted from the files themselves
  const perDay = Array.from({ length: 14 }, (_, i) => docs.filter((d) => homeDays(Date.now(), d.at) === 13 - i).length);
  const byKind = [
    { key: "trading", label: say(AD_ADMIN_UI.tradingCompanies), n: orgs.filter((o) => o.kind === "trading").length },
    { key: "broker", label: say(AD_ADMIN_UI.brokerages), n: orgs.filter((o) => o.kind === "broker").length },
    { key: "carrier", label: say(AD_ADMIN_UI.carriersAndAgents), n: orgs.filter((o) => o.kind === "carrier").length },
    { key: "bank", label: say(AD_ADMIN_UI.banks), n: orgs.filter((o) => o.kind === "bank").length },
    { key: "gov", label: agenciesOn() ? say(AD_ADMIN_UI.customsAndAgencies) : say(AD_ADMIN_UI.customs), n: orgs.filter((o) => o.kind === "customs" || (o.kind === "agency" && agenciesOn())).length },
  ];
  return (
    <>
      <PageHeader title={say(AD_ADMIN_UI.overview)} />
      <Card className="mb-6">
        <CardHeader title={say(AD_ADMIN_UI.needsYou)} count={needs.length || undefined} />
        {needs.length === 0 ? (
          <div className="flex items-center gap-2.5 px-5 py-4 text-[13.5px] text-muted"><CircleCheck className="size-4 shrink-0 text-ok" />{say(AD_ADMIN_UI.nothingNeedsYouNow)}</div>
        ) : (
          <ul className="divide-y divide-line">
            {needs.map((n) => (
              <li key={n.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <n.icon className="size-4 shrink-0 text-mark" />
                <div className="min-w-0 flex-1 basis-60">
                  <div className="text-[13.5px] font-medium text-fg">{n.what}</div>
                  {n.when && <div className="text-[12px] text-muted">{n.when}</div>}
                  {n.key === "health" && <div className="text-[12px] text-muted">{behind.slice(0, 3).map((n) => checkName(n, L)).join(" · ")}</div>}
                </div>
                <Link href={n.href} className={cx(btn.primary, "shrink-0 px-3 py-1.5 text-[12.5px]")}>{n.act}</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Stat label={say(AD_ADMIN_UI.openShipmentFiles)} value={live.length} hint={say(sentToCustomsWords(shared))} />
        <Stat label={say(AD_ADMIN_UI.documentsInTheLast14)} value={perDay.reduce((a, b) => a + b, 0)} hint={say(AD_ADMIN_UI.signedIntoShipmentFiles)} />
        <Stat label={say(AD_ADMIN_UI.sentByThePartiesAbroad)} value={`${Math.round((direct / Math.max(1, docs.length)) * 100)}%`} hint={say(AD_ADMIN_UI.ofDocumentsByTheirSuppliers)} />
      </div>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title={say(AD_ADMIN_UI.documentsReceivedPerDay)} sub={say(AD_ADMIN_UI.signedIntoShipmentFilesLast)} />
            <div className="px-5 py-5"><DailyBars data={perDay} avg /></div>
          </Card>
          <Card>
            <CardHeader title={say(AD_ADMIN_UI.organisations)} count={orgs.length} action={<Link href="/admin/organisations/" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text">{say(AD_ADMIN_UI.all)}<ArrowUpRight className="size-3.5" /></Link>} />
            <div className="px-5 py-5"><ShareRows rows={byKind.map((k) => ({ key: k.key, label: k.label, share: k.n, value: String(k.n) }))} /></div>
          </Card>
        </div>
        <Card className="h-fit">
          <CardHeader title={say(AD_ADMIN_UI.latestActivity)} action={<Link href="/admin/audit/" className="text-[12.5px] font-medium text-accent-text">{say(AD_ADMIN_UI.auditLog)}</Link>} />
          <ul className="divide-y divide-line text-[12.5px]">
            {st.audit.slice(0, 10).map((a, i) => <li key={i} className="px-5 py-2.5"><div className="text-fg">{L(a.what)}</div><div className="text-[12px] text-faint">{L(a.who)} · {fmtDate(a.at, lang, true)}</div></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
