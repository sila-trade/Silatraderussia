"use client";
import { agenciesOn } from "@/lib/sila/env";
import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { btn, Card, CardHeader, Empty, PageHeader } from "@/components/ui";
import { useT } from "@/components/i18n-provider";
import { api } from "@/lib/live/api";
import { startPreview } from "@/lib/live/preview";
import { LIVE } from "@/lib/mode";
import { POSTS } from "@/lib/sila/catalog";
import { deskOfKind } from "@/lib/sila/policy";
import type { Bi } from "@/lib/i18n";
import { useMe } from "@/lib/sila/me";
import { AD_DESKS_UI } from "@/lib/sila/admin-ui";
import { useSay } from "@/components/sila/bits";

type Desk = { org: { id: string; name: Bi; short: Bi; kind: "customs" | "agency" }; people: { id: string; name: Bi; role: Bi; post: string | null; admin: boolean }[] };

/**
 * Customs and the agencies, as their officers see Sila: Sila's admin opens a desk as one of its people, on the real
 * files, read-only. The server refuses any change from it and puts each viewing on the audit.
 */
export default function Desks() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [desks, setDesks] = useState<Desk[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!LIVE) return;
    api<{ desks: Desk[] }>("GET", "/api/preview/desks").then((r) => setDesks(r.desks)).catch(() => setFailed(true));
  }, []);
  if (!me) return null;
  return (
    <>
      <PageHeader title={agenciesOn() ? say(AD_DESKS_UI.customsAndAgencies) : say(AD_DESKS_UI.customsDesks)}
        sub={say(AD_DESKS_UI.openADeskAsOne)} />
      {!LIVE ? <Card><Empty icon="drafts" title={say(AD_DESKS_UI.availableOnTheLivePlatform)} /></Card>
        : failed ? <Card><Empty icon="drafts" title={say(AD_DESKS_UI.theDesksCouldnTBe)} /></Card>
        : !desks ? null
        : !desks.length ? <Card><Empty icon="drafts" title={agenciesOn() ? say(AD_DESKS_UI.noCustomsOrAgencyOfficers) : say(AD_DESKS_UI.noCustomsOfficersOnSila)} /></Card>
        : <div className="space-y-6">
          {desks.map((d) => (
            <Card key={d.org.id}>
              <CardHeader title={L(d.org.name)} count={d.people.length} />
              <ul className="divide-y divide-line">
                {d.people.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">{L(p.name)}</div>
                      <div className="text-[12.5px] text-muted">{[L(p.role), d.org.kind === "customs" ? (p.post && POSTS[p.post] ? L(POSTS[p.post].customs) : say(AD_DESKS_UI.allPosts)) : ""].filter(Boolean).join(" · ")}</div>
                    </div>
                    <button onClick={() => startPreview({ person: p.id, name: p.name, org: d.org.id, orgName: d.org.short, ws: deskOfKind(d.org.kind), post: p.post })} className={btn.secondary}>
                      <Eye className="size-4" />{say(AD_DESKS_UI.openAsThem)}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>}
    </>
  );
}
