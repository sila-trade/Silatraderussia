"use client";
import Link from "next/link";
import { seesOwnFile } from "@/lib/sila/policy";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LIVE } from "@/lib/mode";
import { moreFiles, olderFiles, wantHistory, wantMore } from "@/lib/live/state";
import { usePages } from "./pages";
import { Search } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { fileList, type ListTab } from "@/lib/sila/list-page";
import type { Me, Shipment, State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Badge, Card, cx, Empty, Tabs, Td, Th } from "../ui";
import { FromTo, Progress, relArrival, ShipSide, useSay } from "./bits";
import { changedEarlierWords, finishedLongAgoWords } from "@/lib/sila/count-words";
import { L_TABLE_UI } from "@/lib/sila/library-ui";
import { found } from "./search";
import { partiesOf } from "@/lib/sila/engine";
import { brokerFiles } from "@/lib/sila/broker-words";
import { fileName } from "@/lib/sila/titles";

/**
 * The viewer's files the state leaves out until asked for: those changed earlier than the page it carries (AR-03), a
 * page more at a time, and those finished more than 90 days ago; this says how many and brings them in.
 */
/**
 * «Поставки»: the one list of the files, the same for every party (the owner, m-files): each sees the files it is on, the
 * same rows (number, goods, route, arrival, where it stands), the open ones first and the rest in the archive.
 */
export function FilesList({ me }: { me: Me }) {
  // (a person's own files, or no one's there yet; its administrators every one: policy.ts seesOwnFile, the owner, c106)
  const rows = useMemo(() => {
    const p = me.st.people[me.actor.person];
    return (me.ws === "broker" ? brokerFiles(me.st, me.org.id) : me.st.shipments.filter((s) => partiesOf(s).includes(me.org.id))).filter((s) => !p || seesOwnFile(me.st, s, p));
  }, [me]);
  return (
    <section>
      <ShipmentTable rows={rows} st={me.st} href={(s) => me.ws === "broker" ? `/broker/file/?id=${s.id}` : `/trade/shipment/?id=${s.id}`} me={me.ws === "broker" ? undefined : me} />
      <OlderFiles className="mt-3 px-1" />
    </section>
  );
}

export function OlderFiles({ className }: { className?: string }) {
  const say = useSay();
  const [n, setN] = useState(() => (LIVE ? olderFiles() : 0));
  const [m, setM] = useState(() => (LIVE ? moreFiles() : 0));
  const [busy, setBusy] = useState(false);
  if (!n && !m) return null;
  const show = (words: string, bring: () => Promise<void>) => (
    <p className={cx("text-[12.5px] text-muted", className)}>
      {words}{" "}
      <button disabled={busy} onClick={() => { setBusy(true); void bring().catch(() => {}).finally(() => { setBusy(false); setN(olderFiles()); setM(moreFiles()); }); }} className="font-medium text-accent-text hover:underline">
        {busy ? say(L_TABLE_UI.loading) : say(L_TABLE_UI.showThem)}
      </button>
    </p>
  );
  return m ? show(say(changedEarlierWords(m)), wantMore) : show(say(finishedLongAgoWords(n)), wantHistory);
}

/**
 * Searchable list of shipment files with stage tabs: the files being worked, by stage, and the archive (closed and
 * cancelled files). A search looks through the archive too. `href` decides where a row opens.
 */
export function ShipmentTable({ rows, st, href, me }: { rows: Shipment[]; st: State; href: (s: Shipment) => string; me?: Me }) {
  // (the reader, shown as "You", and off the importer's side read by its own part; none on a brokerage's list)
  const self = me?.org.id;
  const { L, lang } = useT();
  const router = useRouter();
  const say = useSay();
  const [q, setQ] = useState("");
  // the list as its model has it (list-page.ts fileList): which files are open and which archived, the tabs by stage
  const list = useMemo(() => fileList(st, rows, me), [st, rows, me]);
  // (its stage, or off the importer's side the reader's own part: list-page.ts fileRow)
  const badge = (s: Shipment) => { const x = list.row(s).badge; return <Badge tone={x.tone}>{L(x.text)}</Badge>; };
  const [tab, setTab] = useState<ListTab>(() => list.first);
  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    return list.inTab(tab, !!k).filter((s) => found(k, s.id, s.refs.invoice, s.refs.bl, s.refs.awb, s.refs.cmr, s.refs.smgs, s.goods, fileName(s, self), st.orgs[s.exporter]?.short, st.orgs[s.importer]?.short));
  }, [list, q, tab, st]);
  const { shown, top, pager } = usePages(filtered, `${tab}|${q}`);
  return (
    <>
      <div className="mb-4 space-y-3">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={say(L_TABLE_UI.searchByFileInvoiceB)} aria-label={say(L_TABLE_UI.searchByFileInvoiceB)}
            className="w-full rounded-xl border border-line bg-surface py-2.5 pe-3 ps-10 text-[13px] outline-none placeholder:text-faint focus:border-sea-400" />
        </div>
        {/* (the first tab holds the files still open; the declared and closed ones are in the archive) */}
        <Tabs value={tab} onChange={setTab} items={list.tabs.map((t) => ({ value: t.value, label: L(t.label), count: t.count }))} />
      </div>
      <Card className="overflow-hidden">
        {filtered.length === 0 ? <Empty icon="queue" title={say(list.empty)} /> : (<>
          <div ref={top}>
          {/* on a phone, each file in a few lines: its goods and stage, who sends to whom, the arrival */}
          <ul className="divide-y divide-line md:hidden">
            {shown.map((s) => (
              // (each row a real link: reached and opened from the keyboard too; audit 3 US-19)
              <li key={s.id} data-row><Link href={href(s)} className="block px-4 py-3 transition hover:bg-surface-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><div className="ltr text-start font-mono text-[12px] text-faint">{s.id}</div><div className="font-medium">{L(fileName(s, self))}</div></div>
                  {badge(s)}
                </div>
                <FromTo s={s} st={st} self={self} />
                {s.eta && <div className="mt-1.5 text-[12px] text-muted">{say(L_TABLE_UI.arrival)} {fmtDate(s.eta, lang)} · {relArrival(s, lang)}</div>}
              </Link></li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px]">
              <thead className="border-b border-line"><tr>
                <Th>{say(L_TABLE_UI.file)}</Th><Th>{say(L_TABLE_UI.from)}</Th><Th>{say(L_TABLE_UI.to)}</Th><Th>{say(L_TABLE_UI.checklist)}</Th><Th>{say(L_TABLE_UI.stage)}</Th><Th>{say(L_TABLE_UI.arrival)}</Th>
              </tr></thead>
              <tbody className="divide-y divide-line">
                {shown.map((s) => (
                  <tr key={s.id} data-row onClick={() => router.push(href(s))} className="cursor-pointer transition hover:bg-surface-2">
                    <Td><Link href={href(s)} className="block rounded focus-visible:outline-2 focus-visible:outline-sea-500"><div className="ltr text-start font-mono text-[12px] text-faint">{s.id}</div><div className="max-w-[220px] truncate font-medium">{L(fileName(s, self))}</div></Link></Td>
                    <Td className="max-w-[15rem]"><ShipSide s={s} st={st} side="from" self={self} /></Td>
                    <Td className="max-w-[15rem]"><ShipSide s={s} st={st} side="to" self={self} /></Td>
                    <Td className="w-40"><Progress s={s} /></Td>
                    <Td>{badge(s)}</Td>
                    <Td className={cx("whitespace-nowrap text-[12.5px]")}><div>{fmtDate(s.eta, lang)}</div><div className="text-[12px] text-faint">{relArrival(s, lang)}</div></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
          {pager}
        </>)}
      </Card>
    </>
  );
}
