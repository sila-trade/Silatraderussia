"use client";
import { useSay } from "@/components/sila/bits";
import { JoinCards } from "@/components/sila/join-link";
import { TeamCard } from "@/components/sila/team";
import { Card, CardHeader, PageHeader, TabBar, useHashTab } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { useT } from "@/components/i18n-provider";
import { officersPage } from "@/lib/sila/team-page";
import { OFFICERS_UI } from "@/lib/sila/customs-ui";


/** Officers and access, for the head: who may see what, and every view logged (Exec. Regs Arts 3–4). */
export default function Officers() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const { tab, go, bar } = useHashTab(["officers", "activity"] as const);
  if (!me) return null;
  // an officer invites colleagues and sees who works there; access, activity and the log are the heads'
  if (!me.admin) return (
    <>
      <PageHeader title={say(OFFICERS_UI.officers)} sub={L(me.org.short)} />
      <div className="max-w-3xl"><JoinCards me={me} /><TeamCard me={me} /></div>
    </>
  );
  // the page as its model has it (team-page.ts officersPage): each officer's activity on the post's files (no access-log tab: the owner, c3)
  const page = officersPage(me);
  return (
    <>
      <PageHeader title={say(OFFICERS_UI.officersAndAccess)}
        sub={say(page.sub)} />
      <TabBar barRef={bar} label={say(OFFICERS_UI.officersAndAccess)} value={tab} onChange={go} items={[
        { value: "officers", label: say(OFFICERS_UI.officers), count: page.people },
        { value: "activity", label: say(OFFICERS_UI.activity) },
      ]} />
      {tab === "officers" && <div className="max-w-3xl"><JoinCards me={me} /><TeamCard me={me} /></div>}
      {tab === "activity" && (
        <Card className="max-w-3xl">
          <CardHeader title={say(OFFICERS_UI.activityByOfficer)} />
          <ul className="divide-y divide-line text-[12.5px]">
            {page.activity.map((p) => (
                <li key={p.data.person} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                  <span className="min-w-0 flex-1 basis-40 truncate font-medium">{L(p.name)}</span>
                  {p.counts.map((c, i) => <span key={i} className="text-muted">{say(c)}</span>)}
                </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
