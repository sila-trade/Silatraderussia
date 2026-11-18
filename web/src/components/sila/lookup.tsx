"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { useT } from "../i18n-provider";
import { useSay } from "./bits";
import { DocModal } from "./paper";
import { OlderFiles } from "./table";
import { btn, Card, CardHeader, cx, PageHeader } from "../ui";
import { useMe } from "@/lib/sila/me";
import { LIVE } from "@/lib/mode";
import { lookUp } from "@/lib/live/state";
import type { Shipment, State } from "@/lib/sila/types";
import { lookupPage } from "@/lib/sila/lookup";
import { LOOKUP_UI } from "@/lib/sila/customs-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * One search box for every identifier customs already uses: a file's references and its documents' numbers. Customs and
 * the agencies each look up the files they can see: `files`, shown with `Row`.
 */
export function Lookup({ files: visible, Row, examples }: { files: Shipment[]; Row: (p: { s: Shipment; st: State }) => React.ReactNode; examples: string[] }) {
  const sp = useSearchParams();
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [q, setQ] = useState(sp.get("q") ?? "");
  // an agency's desk looks up the files sent to it, customs' the files sent to customs
  const agency = me?.ws === "agency";
  const [ran, setRan] = useState(sp.get("q") ?? "");
  const [view, setView] = useState<string | null>(null);
  // live, the desk holds its posts' files: the server finds the number at any post, and those files are asked for
  const [busy, setBusy] = useState(false);
  const run = (x: string) => {
    if (!LIVE) { setRan(x); return; }
    setBusy(true);
    void lookUp(x).catch(() => {}).finally(() => { setBusy(false); setRan(x); });
  };
  const first = sp.get("q") ?? "";
  useEffect(() => { if (LIVE && first) void lookUp(first).catch(() => {}); }, [first]);
  if (!me) return null;
  const st = me.st;
  // the file's own references, and the numbers of its documents this desk sees (a road note, a certificate): the page
  // as its model has it (lookup.ts lookupPage)
  const page = lookupPage(st, visible, ran, agency);
  const files = (page?.data.files ?? []).map((id) => visible.find((s) => s.id === id)!);
  return (
    <>
      <PageHeader title={say(LOOKUP_UI.lookUpAndVerify)}
        sub={say(LOOKUP_UI.declarationBLAwbRoad)} />

      <Card className="mb-6 p-5">
        <form onSubmit={(e) => { e.preventDefault(); run(q); }} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={say(LOOKUP_UI.numberToLookUp)} className="w-full rounded-xl border border-line bg-surface-solid/80 py-3 pe-3 ps-10 text-[14px] outline-none placeholder:text-faint focus:border-sea-400 max-sm:text-[16px]"
              placeholder={say(LOOKUP_UI.eGTd260884731)} />
          </div>
          <button disabled={!q.trim() || busy} className={btn.primary}><Search className="size-4" />{say(LOOKUP_UI.lookUp)}</button>
        </form>
        {!LIVE && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
            <span>{say(LOOKUP_UI.try)}:</span>
            {examples.map((x) => <button key={x} onClick={() => { setQ(x); setRan(x); }} className="ltr font-mono text-[12px] text-accent-text hover:underline">{x}</button>)}
          </div>
        )}
      </Card>

      {page && (
        <div className="space-y-6">
          <Card>
            <CardHeader title={say(page.title)} />
            {files.length ? <div className="divide-y divide-line">{files.map((s) => <Row key={s.id} s={s} st={st} />)}</div> : <div className="space-y-1 px-5 py-4"><p className="text-[12.5px] text-muted">{say(page.none)}</p><OlderFiles /></div>}
          </Card>
          {page.docs.length > 0 && (
            <Card>
              <CardHeader title={say(LOOKUP_UI.registeredDocuments)} />
              <ul className="divide-y divide-line">
                {page.docs.map((r) => { const d = st.docs[r.data.doc]; return (
                  <li key={d.id} className="flex items-center gap-3 px-5 py-3">
                    <ShieldCheck className="size-4 text-ok" />
                    <span className="min-w-0 flex-1 text-[13px]"><span className="font-medium">{L(r.name)}</span> · <span className="ltr font-mono text-[12px]">{d.number}</span> · {r.from && L(r.from)}</span>
                    {r.data.open
                      ? <button onClick={() => setView(d.id)} className={cx(btn.ghost, "px-2.5 py-1.5")}>{say(UI.view)}</button>
                      : <span className="text-[12px] text-faint">{say(r.closed)}</span>}
                  </li>
                ); })}
              </ul>
            </Card>
          )}
        </div>
      )}
      <DocModal docId={view} st={st} onClose={() => setView(null)} />
    </>
  );
}
