"use client";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { Card, CardHeader, cx, field, label, PageHeader } from "@/components/ui";
import { agencyWhen, backstopDays } from "@/lib/sila/agency";
import { useMe } from "@/lib/sila/me";
import { PERIODS } from "@/lib/sila/periods";
import { setBackstop } from "@/lib/sila/store";
import { canSetBackstop } from "@/lib/sila/policy";
import { agenciesAct } from "@/lib/sila/env";
import { backstopDefaultWords, backstopSetWords } from "@/lib/sila/agency-words";
import { AG_SETTINGS_UI } from "@/lib/sila/agency-ui";

/**
 * The desk's own way of working, for its head: how many days before arrival it gets a file at the latest, where the
 * goods haven't shipped and their documents aren't all in and checked yet (agency.ts agencyDue).
 */
export default function DeskSettings() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  if (!me) return null;
  const head = <Card className="p-8 text-center text-muted">{say(AG_SETTINGS_UI.forTheHeadOfThe)}</Card>;
  if (!me.admin) return head;
  // (agencies only view on Sila: nothing to set, the timing stands as the law and Sila give it)
  if (!agenciesAct()) return <PageHeader title={say(AG_SETTINGS_UI.deskSettings)} sub={L(agencyWhen(me.org))} />;
  if (!canSetBackstop(me.st, me.actor)) return head;
  const set = me.org.backstop?.days;
  return (
    <>
      <PageHeader title={say(AG_SETTINGS_UI.deskSettings)} sub={L(agencyWhen(me.org))} />
      <Card className="max-w-2xl">
        <CardHeader title={say(AG_SETTINGS_UI.whenFilesReachTheDesk)} />
        <div className="px-5 py-4 text-[13px]">
          <label className={label} htmlFor="backstop">{say(AG_SETTINGS_UI.daysBeforeArrivalAtThe)}</label>
          <input id="backstop" type="number" min={1} max={30} value={set ?? ""} placeholder={String(PERIODS.agencyBackstopDays)}
            onChange={(e) => setBackstop(me.actor, Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))))} className={cx(field, "mt-1 w-32")} />
          <p className="mt-2 text-[12.5px] text-muted">{set
            ? say(backstopSetWords(backstopDays(me.org), PERIODS.agencyBackstopDays))
            : say(backstopDefaultWords(PERIODS.agencyBackstopDays))}</p>
        </div>
      </Card>
    </>
  );
}
