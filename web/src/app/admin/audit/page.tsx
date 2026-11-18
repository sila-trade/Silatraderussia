"use client";
import { useState } from "react";
import { agenciesOn } from "@/lib/sila/env";
import { Card, Empty, PageHeader, Tabs, Td, Th } from "@/components/ui";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { fmtDate } from "@/lib/format";
import { useMe } from "@/lib/sila/me";
import type { Ws } from "@/lib/sila/types";
import { useT } from "@/components/i18n-provider";
import { AD_AUDIT_UI } from "@/lib/sila/admin-ui";
import { useSay } from "@/components/sila/bits";

/** The audit log: who did what, in which workspace. Kept for every plan (CargoX limits it to 14 days on free). */
export default function Audit() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [tab, setTab] = useState<Ws | "all">("all");
  const [q, setQ] = useState("");
  // (found by who acted, or by what they did: a file's number or a company's name in it, in either language)
  const rows = me ? me.st.audit.filter((a) => (tab === "all" || a.ws === tab) && found(q, a.who.en, a.who.ar, a.what.en, a.what.ar)) : [];
  // in pages that fit the screen
  const { shown, top, pager } = usePages(rows, `${tab}|${q}`);
  if (!me) return null;
  const name: Record<Ws, string> = { trade: say(AD_AUDIT_UI.trading), broker: say(AD_AUDIT_UI.broker), customs: say(AD_AUDIT_UI.customs), agency: say(AD_AUDIT_UI.agencies), admin: say(AD_AUDIT_UI.silaAdmin) };
  return (
    <>
      <PageHeader title={say(AD_AUDIT_UI.auditLog)}
        sub={say(AD_AUDIT_UI.everyConsequentialActionByWhom)} />
      <div className="mb-4 space-y-3">
        <SearchBox value={q} onChange={setQ} placeholder={say(AD_AUDIT_UI.searchByPersonFileNumber)} />
        <Tabs value={tab} onChange={setTab} items={[{ value: "all" as const, label: say(AD_AUDIT_UI.all), count: me.st.audit.length }, ...(["trade", "broker", "customs", "agency", "admin"] as Ws[]).filter((w) => w !== "agency" || agenciesOn()).map((w) => ({ value: w, label: name[w], count: me.st.audit.filter((a) => a.ws === w).length }))]} /></div>
      <Card className="overflow-hidden">
        {rows.length === 0 && <Empty icon="verify" title={say(AD_AUDIT_UI.nothingFound)} />}
        <div ref={top} className={rows.length ? "" : "hidden"}>
          {/* on a phone, each entry in two lines: what was done, then who, when and where */}
          <ul className="divide-y divide-line md:hidden">
            {shown.map((a, i) => (
              <li key={a.id ?? i} data-row className="px-4 py-3">
                <div className="text-[13px]">{L(a.what)}</div>
                <div className="mt-0.5 text-[12px] text-muted">{L(a.who)} · {fmtDate(a.at, lang, true)} · {name[a.ws]}</div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line"><tr><Th>{say(AD_AUDIT_UI.when)}</Th><Th>{say(AD_AUDIT_UI.who)}</Th><Th>{say(AD_AUDIT_UI.what)}</Th><Th>{say(AD_AUDIT_UI.workspace)}</Th></tr></thead>
            <tbody className="divide-y divide-line">
              {shown.map((a, i) => (
                <tr key={a.id ?? i} data-row><Td className="whitespace-nowrap text-[12.5px] text-muted">{fmtDate(a.at, lang, true)}</Td><Td className="text-[12.5px]">{L(a.who)}</Td><Td className="text-[13px]">{L(a.what)}</Td><Td className="text-[12px] text-muted">{name[a.ws]}</Td></tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
        {pager}
      </Card>
    </>
  );
}
