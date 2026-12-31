"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { agenciesOn } from "@/lib/sila/env";
import { btn, Card, cx, DayInput, Empty, field, label, PageHeader, Select, Tabs, Td, Th } from "@/components/ui";
import { found, SearchBox } from "@/components/sila/search";
import { fmtDate } from "@/lib/format";
import { useMe } from "@/lib/sila/me";
import type { AuditEntry, Ws } from "@/lib/sila/types";
import { useT } from "@/components/i18n-provider";
import { AD_AUDIT_UI } from "@/lib/sila/admin-ui";
import { T_PAGES_UI } from "@/lib/sila/trade-ui";
import { pageRangeWords } from "@/lib/sila/count-words";
import { useSay } from "@/components/sila/bits";
import { LIVE } from "@/lib/mode";
import { api } from "@/lib/live/api";

const PER = 50;
type Got = { total: number; rows: AuditEntry[] };

/**
 * The audit log: who did what, in which workspace. In pages of fifty from the server, found by words, company,
 * workspace and days, and the same selection as CSV (the owner, c7: the window held only the recent entries and
 * overflowed). Kept for every plan.
 */
export default function Audit() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [tab, setTab] = useState<Ws | "all">("all");
  const [q, setQ] = useState("");
  const [org, setOrg] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [paged, setPaged] = useState({ at: "", page: 1 });
  const [got, setGot] = useState<Got>();
  const query = useMemo(() => new URLSearchParams({ ws: tab, q: q.trim(), org, from, to }).toString(), [tab, q, org, from, to]);
  // (a new selection starts at its first page)
  const page = paged.at === query ? paged.page : 1;
  const setPage = (n: number) => setPaged({ at: query, page: n });
  // on the platform the server pages the log; in the demo the same selection is made from the state
  const audit = me?.st.audit;
  useEffect(() => {
    if (!LIVE) return;
    let on = true;
    const t = setTimeout(() => api<Got>("GET", `/api/admin/audit?${query}&page=${page}`).then((r) => { if (on) setGot(r); }).catch(() => { if (on) setGot({ total: 0, rows: [] }); }), 250);
    return () => { on = false; clearTimeout(t); };
  }, [query, page]);
  const local = useMemo(() => {
    if (LIVE || !audit) return undefined;
    const all = audit.filter((a) => (tab === "all" || a.ws === tab) && (!org || a.org === org) && (!from || a.at.slice(0, 10) >= from) && (!to || a.at.slice(0, 10) <= to) && found(q, a.who, a.what));
    return { total: all.length, rows: all.slice((page - 1) * PER, page * PER), all };
  }, [audit, tab, org, from, to, q, page]);
  if (!me) return null;
  const shown = (LIVE ? got : local) ?? { total: 0, rows: [] };
  const pages = Math.max(1, Math.ceil(shown.total / PER));
  const name: Record<Ws, string> = { trade: say(AD_AUDIT_UI.trading), broker: say(AD_AUDIT_UI.broker), customs: say(AD_AUDIT_UI.customs), agency: say(AD_AUDIT_UI.agencies), admin: say(AD_AUDIT_UI.silaAdmin) };
  const orgs = Object.values(me.st.orgs).filter((o) => !o.removed).sort((a, b) => L(a.short).localeCompare(L(b.short), lang));
  const csv = () => {
    if (LIVE) { const el = document.createElement("a"); el.href = `/api/admin/audit?${query}&format=csv`; el.click(); return; }
    const cell = (v: string) => /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
    const text = ["at,workspace,organisation,who,what", ...(local?.all ?? []).map((a) => [a.at, a.ws, a.org ?? "", L(a.who), L(a.what)].map(cell).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
    const el = document.createElement("a"); el.href = url; el.download = "sila-audit.csv"; el.click(); URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageHeader title={say(AD_AUDIT_UI.auditLog)} sub={say(AD_AUDIT_UI.everyConsequentialActionByWhom)}
        actions={<button onClick={csv} className={btn.secondary}><Download className="size-4" />{say(AD_AUDIT_UI.downloadCsv)}</button>} />
      <div className="mb-4 space-y-3">
        <SearchBox value={q} onChange={setQ} placeholder={say(AD_AUDIT_UI.searchByPersonFileNumber)} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className={label} htmlFor="au-org">{say(AD_AUDIT_UI.organisation)}</label>
            <Select id="au-org" value={org} onChange={(e) => setOrg(e.target.value)} className={field}>
              <option value="">{say(AD_AUDIT_UI.allCompanies)}</option>
              {orgs.map((o) => <option key={o.id} value={o.id}>{L(o.short)}</option>)}
            </Select></div>
          <div><label className={label} htmlFor="au-from">{say(AD_AUDIT_UI.fromDay)}</label><DayInput id="au-from" value={from} onChange={(e) => setFrom(e.target.value)} className={field} /></div>
          <div><label className={label} htmlFor="au-to">{say(AD_AUDIT_UI.toDay)}</label><DayInput id="au-to" value={to} onChange={(e) => setTo(e.target.value)} className={field} /></div>
        </div>
        <Tabs value={tab} onChange={setTab} items={[{ value: "all" as const, label: say(AD_AUDIT_UI.all) }, ...(["trade", "broker", "customs", "agency", "admin"] as Ws[]).filter((w) => w !== "agency" || agenciesOn()).map((w) => ({ value: w, label: name[w] }))]} />
      </div>
      <Card className="overflow-hidden">
        {shown.rows.length === 0 && <Empty icon="verify" title={say(AD_AUDIT_UI.nothingFound)} />}
        <div className={shown.rows.length ? "" : "hidden"}>
          {/* on a phone, each entry in two lines: what was done, then who, when and where */}
          <ul className="divide-y divide-line md:hidden">
            {shown.rows.map((a, i) => (
              <li key={a.id ?? i} className="px-4 py-3">
                <div className="text-[13px]">{L(a.what)}</div>
                <div className="mt-0.5 text-[12px] text-muted">{L(a.who)} · {fmtDate(a.at, lang, true)} · {name[a.ws]}</div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line"><tr><Th>{say(AD_AUDIT_UI.when)}</Th><Th>{say(AD_AUDIT_UI.who)}</Th><Th>{say(AD_AUDIT_UI.what)}</Th><Th>{say(AD_AUDIT_UI.workspace)}</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {shown.rows.map((a, i) => (
                <tr key={a.id ?? i}><Td className="whitespace-nowrap text-[12.5px] text-muted">{fmtDate(a.at, lang, true)}</Td><Td className="text-[12.5px]">{L(a.who)}</Td><Td className="text-[13px]">{L(a.what)}</Td><Td className="text-[12px] text-muted">{name[a.ws]}</Td></tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
        {shown.total > PER && (
          <nav aria-label={say(T_PAGES_UI.pages)} className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[12.5px] text-muted">
            <span className="tabular-nums">{say(pageRangeWords((page - 1) * PER + 1, (page - 1) * PER + shown.rows.length, shown.total))}</span>
            <div className="flex items-center gap-1">
              <button aria-label={say(T_PAGES_UI.previousPage)} disabled={page === 1} onClick={() => setPage(page - 1)} className={cx("rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-40")}><ChevronLeft className="size-4" /></button>
              <span className="tabular-nums">{page} / {pages}</span>
              <button aria-label={say(T_PAGES_UI.nextPage)} disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-40"><ChevronRight className="size-4" /></button>
            </div>
          </nav>
        )}
      </Card>
    </>
  );
}
