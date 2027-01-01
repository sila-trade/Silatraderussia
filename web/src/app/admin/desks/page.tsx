"use client";
import { AdminSections } from "@/components/sila/admin-sections";
import { agenciesOn } from "@/lib/sila/env";
import { useCallback, useEffect, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import { btn, Card, CardHeader, Empty, PageHeader } from "@/components/ui";
import { useT } from "@/components/i18n-provider";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { POSTS } from "@/lib/sila/catalog";
import { canAddPersonAt } from "@/lib/sila/policy";
import type { Bi } from "@/lib/i18n";
import type { Org } from "@/lib/sila/types";
import { useMe } from "@/lib/sila/me";
import { AD_DESKS_UI, AD_ORGANISATIONS_UI } from "@/lib/sila/admin-ui";
import { useSay } from "@/components/sila/bits";
import { AddPersonAt } from "@/components/sila/add-person-at";

type Desk = { org: { id: string; name: Bi; short: Bi; kind: "customs" | "agency" }; people: { id: string; name: Bi; role: Bi; post: string | null; admin: boolean }[] };

/**
 * Customs and the agencies on Sila: their officers, each with the post they work at, and Sila's admin adding one, who
 * gets an invitation by e-mail. Sila is not customs: it opens nothing as an officer (the owner, c22).
 */
export default function Desks() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [desks, setDesks] = useState<Desk[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState<Pick<Org, "id" | "kind" | "short"> | null>(null);
  const [q, setQ] = useState("");
  const load = useCallback(() => { api<{ desks: Desk[] }>("GET", "/api/desks").then((r) => setDesks(r.desks)).catch(() => setFailed(true)); }, []);
  useEffect(() => { if (LIVE) load(); }, [load]);
  if (!me) return null;
  return (
    <>
      <PageHeader title={say(AD_ORGANISATIONS_UI.allOrganisations)} />
      <AdminSections part="organisations" at="/admin/desks/" />
      {!LIVE ? <Card><Empty icon="drafts" title={say(AD_DESKS_UI.availableOnTheLivePlatform)} /></Card>
        : failed ? <Card><Empty icon="drafts" title={say(AD_DESKS_UI.theDesksCouldnTBe)} /></Card>
        : !desks ? null
        : !desks.length ? <Card><Empty icon="drafts" title={agenciesOn() ? say(AD_DESKS_UI.noCustomsOrAgencyOfficers) : say(AD_DESKS_UI.noCustomsOfficersOnSila)} /></Card>
        : <div className="space-y-6">
          {/* by name, position or post, and each customs service's people under the post they work at (the owner, c22) */}
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={say(AD_DESKS_UI.searchByNameOrPost)} aria-label={say(AD_DESKS_UI.searchByNameOrPost)}
              className="w-full rounded-xl border border-line bg-surface py-2.5 pe-3 ps-10 text-[13px] outline-none placeholder:text-faint focus:border-sea-400" />
          </div>
          {desks.map((d) => {
            const postOf = (p: Desk["people"][number]) => (d.org.kind === "customs" ? (p.post && POSTS[p.post] ? L(POSTS[p.post].customs) : say(AD_DESKS_UI.allPosts)) : "");
            const needle = q.trim().toLowerCase();
            const people = d.people.filter((p) => !needle || [L(p.name), L(p.role), postOf(p)].some((x) => x.toLowerCase().includes(needle)));
            const groups = [...new Set(people.map(postOf))].sort((x, y) => (x === say(AD_DESKS_UI.allPosts) ? -1 : y === say(AD_DESKS_UI.allPosts) ? 1 : x.localeCompare(y)));
            return (
            <Card key={d.org.id}>
              <CardHeader title={L(d.org.name)} count={d.people.length}
                action={canAddPersonAt(me.st, me.actor, d.org.id) ? <button onClick={() => setAdding({ id: d.org.id, kind: d.org.kind, short: d.org.short })} className={btn.secondary}><UserPlus className="size-4" />{say(d.org.kind === "customs" ? AD_DESKS_UI.addCustomsOfficer : AD_DESKS_UI.addOfficer)}</button> : undefined} />
              {!people.length ? <div className="px-5 py-3 text-[12.5px] text-muted">{say(AD_DESKS_UI.nobodyFound)}</div>
                : groups.map((g) => (
                  <div key={g || "all"}>
                    {g && <div className="border-t border-line bg-ice-50 px-5 py-2 text-[12px] font-semibold text-muted">{g}</div>}
                    <ul className="divide-y divide-line border-t border-line">
                      {people.filter((p) => postOf(p) === g).map((p) => (
                        <li key={p.id} className="px-5 py-3">
                          <div className="text-[13.5px] font-medium">{L(p.name)}</div>
                          <div className="text-[12.5px] text-muted">{L(p.role)}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </Card>
            );
          })}
        </div>}
      <AddPersonAt org={adding} onClose={() => setAdding(null)} onAdded={() => setTimeout(load, 800)} />
    </>
  );
}
