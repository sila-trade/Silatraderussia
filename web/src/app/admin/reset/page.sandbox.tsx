"use client";
import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { useT } from "@/components/i18n-provider";
import { PartiesLine, StageBadge, useSay } from "@/components/sila/bits";
import { btn, Card, CardHeader, cx, PageHeader, useConfirm } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { LIVE } from "@/lib/mode";
import { useMe } from "@/lib/sila/me";
import { clearFiles, resetDemo, restoreFile } from "@/lib/sila/store";
import { clearAllFilesWords } from "@/lib/sila/admin-words";
import { SANDBOX_UI as AD_RESET_UI } from "@/lib/sila/sandbox-ui";

/** Starting files again: every file at once, or one file, back to where it began. Only Sila's operators can; on the
 * live platform, only in a sandbox, by clearing every file (Clear). */
export default function Reset() {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [confirming, ask] = useConfirm();
  if (!me) return null;
  if (LIVE) return <Clear />;
  const st = me.st;
  // files opened since the start have no starting point to go back to
  const files = st.shipments.filter((s) => s.createdAt <= st.seededAt).sort((a, b) => a.id.localeCompare(b.id));
  const again = { title: say(AD_RESET_UI.startThisFileAgain), body: say(AD_RESET_UI.theFileItsDocumentsRequests), confirm: say(AD_RESET_UI.startAgain), danger: true };
  return (
    <>
      {confirming}
      <PageHeader title={say(AD_RESET_UI.startOver)} sub={say(AD_RESET_UI.putsFilesBackToWhere)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader title={say(AD_RESET_UI.oneFile)} count={files.length} />
          <ul className="divide-y divide-line">
            {files.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="flex items-center gap-2"><span className="ltr font-mono text-[12px] text-faint">{s.id}</span><span className="truncate text-[13.5px] font-medium">{L(s.goods)}</span></span>
                  <PartiesLine s={s} st={st} className="mt-0.5 text-[12px]" />
                  <span className="block text-[12px] text-faint">{say(AD_RESET_UI.arrives)} {fmtDate(s.eta, lang)}</span>
                </span>
                <StageBadge s={s} />
                <button onClick={() => ask({ ...again, run: () => restoreFile(s.id) })} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}><RotateCcw className="size-3.5" />{say(AD_RESET_UI.startAgain)}</button>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="self-start">
          <CardHeader title={say(AD_RESET_UI.everyFile)} />
          <div className="space-y-3 px-5 py-4">
            <p className="text-[13px] text-muted">{say(AD_RESET_UI.everyFileDocumentRequestMessage)}</p>
            <button onClick={() => ask({ title: say(AD_RESET_UI.startEveryFileAgain), body: say(AD_RESET_UI.thisAffectsEveryoneUsingSila), confirm: say(AD_RESET_UI.startOver2), danger: true, run: resetDemo })} className={btn.danger}>
              <RotateCcw className="size-4" />{say(AD_RESET_UI.startEveryFileAgain2)}
            </button>
          </div>
        </Card>
      </div>
    </>
  );
}

/** A live sandbox starts over by clearing every shipment file: the companies, their people and papers stay. */
function Clear() {
  const me = useMe();
  const say = useSay();
  const [confirming, ask] = useConfirm();
  const [why, setWhy] = useState("");
  const [done, setDone] = useState(false);
  if (!me) return null;
  const n = me.st.shipments.length;
  return (
    <>
      {confirming}
      <PageHeader title={say(AD_RESET_UI.startOver)} sub={say(AD_RESET_UI.clearsEveryShipmentFileIn)} />
      <Card className="max-w-xl">
        <CardHeader title={say(AD_RESET_UI.everyFile)} count={n} />
        <div className="space-y-3 px-5 py-4">
          <p className="text-[13px] text-muted">{say(AD_RESET_UI.everyShipmentFileGoesWith)}</p>
          <label className="block text-[13px] font-medium">{say(AD_RESET_UI.reason)}
            <input value={why} onChange={(e) => setWhy(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-[13.5px]" />
          </label>
          {done && <p className="text-[13px] text-muted">{say(AD_RESET_UI.everyFileWasCleared)}</p>}
          <button disabled={!why.trim() || !n} onClick={() => ask({ title: say(clearAllFilesWords(n)), body: say(AD_RESET_UI.thisAffectsEveryoneUsingThis), confirm: say(AD_RESET_UI.clearEveryFile), danger: true,
            run: async () => { if (await clearFiles(me.actor, why)) { setWhy(""); setDone(true); } } })} className={btn.danger}>
            <Trash2 className="size-4" />{say(AD_RESET_UI.clearEveryFile)}
          </button>
        </div>
      </Card>
    </>
  );
}
