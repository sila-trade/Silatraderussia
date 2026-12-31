"use client";
import { AdminSections } from "@/components/sila/admin-sections";
import { agenciesOn } from "@/lib/sila/env";
import { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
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
          {desks.map((d) => (
            <Card key={d.org.id}>
              <CardHeader title={L(d.org.name)} count={d.people.length}
                action={canAddPersonAt(me.st, me.actor, d.org.id) ? <button onClick={() => setAdding({ id: d.org.id, kind: d.org.kind, short: d.org.short })} className={btn.secondary}><UserPlus className="size-4" />{say(d.org.kind === "customs" ? AD_DESKS_UI.addCustomsOfficer : AD_DESKS_UI.addOfficer)}</button> : undefined} />
              <ul className="divide-y divide-line">
                {d.people.map((p) => (
                  <li key={p.id} className="px-5 py-3">
                    <div className="text-[13.5px] font-medium">{L(p.name)}</div>
                    <div className="text-[12.5px] text-muted">{[L(p.role), d.org.kind === "customs" ? (p.post && POSTS[p.post] ? L(POSTS[p.post].customs) : say(AD_DESKS_UI.allPosts)) : ""].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>}
      <AddPersonAt org={adding} onClose={() => setAdding(null)} onAdded={() => setTimeout(load, 800)} />
    </>
  );
}
