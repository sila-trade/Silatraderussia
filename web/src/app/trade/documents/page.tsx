"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { OrgLine, useSay } from "@/components/sila/bits";
import { DocModal } from "@/components/sila/paper";
import { btn, Card, cx, Empty, field, inlineField, PageHeader, Select, Tabs, Td, Th } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useMe, type Me } from "@/lib/sila/me";
import { usePages } from "@/components/sila/pages";
import { found, SearchBox } from "@/components/sila/search";
import { attachEbl } from "@/lib/sila/store";
import type { Doc, Shipment } from "@/lib/sila/types";
import type { Bi } from "@/lib/i18n";
import { documentsPage } from "@/lib/sila/list-page";
import { T_DOCUMENTS_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";
import { versionWords } from "@/lib/sila/doc-words";

/** Everything this company sent into files and received from others (CargoX's inbox and sent, by shipment). */
export default function Documents() {
  const me = useMe();
  return me ? <Sent me={me} /> : null;
}

function Sent({ me }: { me: Me }) {
  const { L, lang } = useT();
  const say = useSay();
  const [tab, setTab] = useState<"received" | "sent">("received");
  const [q, setQ] = useState("");
  const [view, setView] = useState<string | null>(null);
  // (and narrowed by the file, the document and the company: the owner c41)
  const [byFile, setByFile] = useState(""), [byType, setByType] = useState(""), [byOrg, setByOrg] = useState("");
  const st = me.st;
  // the page as its model has it (list-page.ts documentsPage): received and sent, the latest first, and eBLs to attach
  const page = documentsPage(st, me.org.id);
  // (found by the document's name or number, its file's number or goods, or the company it went to or came from)
  const all = page.rows[tab].map((r) => ({ ...r.data, name: r.name, o: st.orgs[r.data.other] }));
  const choices = <K extends string>(xs: [K, Bi | string][]) => [...new Map(xs).entries()];
  const files = choices(all.map((x) => [x.s.id, x.s.id])), types = choices(all.map((x) => [x.d.type, x.name])), orgs = choices(all.filter((x) => x.o).map((x) => [x.o!.id, x.o!.short]));
  const list = all.filter(({ s, d, name, o }) => found(q, name, d.number, s.id, s.goods, o?.name) && (!byFile || s.id === byFile) && (!byType || d.type === byType) && (!byOrg || o?.id === byOrg));
  const loose = page.loose, open = (loose?.files ?? []).map((id) => st.shipments.find((s) => s.id === id)!).filter(Boolean);
  // in pages that fit the screen
  const { shown, top, pager } = usePages(list, `${tab}|${q}|${byFile}|${byType}|${byOrg}`);
  const pick = (label: Bi, value: string, set: (v: string) => void, xs: [string, Bi | string][]) => (
    <Select aria-label={say(label)} value={value} onChange={(e) => set(e.target.value)} className={cx(inlineField, "min-w-[180px] max-w-full")}>
      <option value="">{say(label)}</option>
      {xs.map(([k, v]) => <option key={k} value={k}>{typeof v === "string" ? v : L(v)}</option>)}
    </Select>);
  return (
    <>
      <PageHeader title={say(page.title)} sub={say(page.sub)} />
      {loose && (
        <Card className="mb-4 overflow-hidden">
          <div className="border-b border-line px-4 py-3 text-[13.5px] font-semibold">{say(loose.title)} <span className="font-normal text-faint">{loose.rows.length}</span></div>
          <ul className="divide-y divide-line">{loose.rows.map((r) => <Loose key={r.data.doc} d={st.docs[r.data.doc]} line={r.line} files={open} onView={() => setView(r.data.doc)} />)}</ul>
        </Card>
      )}
      <div className="mb-4 space-y-3">
        <SearchBox value={q} onChange={setQ} placeholder={say(T_DOCUMENTS_UI.searchByDocumentNumberFile)} />
        <div className="flex flex-wrap gap-2">{pick(T_DOCUMENTS_UI.everyFile, byFile, setByFile, files)}{pick(T_DOCUMENTS_UI.everyDocument, byType, setByType, types)}{pick(T_DOCUMENTS_UI.everyCompany, byOrg, setByOrg, orgs)}</div>
        <Tabs value={tab} onChange={setTab} items={page.tabs.map((t) => ({ value: t.value, label: say(t.label), count: t.count }))} /></div>
      <Card className="overflow-hidden">
        {list.length === 0 ? <Empty icon="documents" title={q.trim() || byFile || byType || byOrg ? say(T_DOCUMENTS_UI.nothingFound) : say(page.empty)} /> : (<>
          <div ref={top}>
          {/* on a phone, each document in a few lines: what it is and its number, then the file, the company and when */}
          <ul className="divide-y divide-line md:hidden">
            {shown.map(({ s, d, name, o }) => (
              <li key={d.id} data-row className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 text-[12.5px]">
                  <div className="text-[13px] font-medium">{L(name)}{d.version > 1 && <span className="text-faint"> · {L(versionWords(d.version))}</span>}</div>
                  {d.number && <div className="ltr text-start font-mono text-[12px] text-faint">{d.number}</div>}
                  <div className="mt-1 text-muted"><Link href={`/trade/shipment/?id=${s.id}`} className="ltr font-mono text-[12px] text-accent-text hover:underline">{s.id}</Link> · {L(s.goods)}</div>
                  <OrgLine org={o} className="mt-1 text-[12.5px]" />
                  <div className="mt-0.5 text-muted">{fmtDate(d.at, lang, true)}</div>
                </div>
                <button onClick={() => setView(d.id)} className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label={say(UI.view)}><Eye className="size-4" /></button>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-line"><tr><Th>{say(T_DOCUMENTS_UI.document)}</Th><Th>{say(T_DOCUMENTS_UI.shipment)}</Th><Th>{tab === "sent" ? say(T_DOCUMENTS_UI.intoTheFileOf) : say(T_DOCUMENTS_UI.from)}</Th><Th>{say(T_DOCUMENTS_UI.when)}</Th><Th /></tr></thead>
              <tbody className="divide-y divide-line">
                {shown.map(({ s, d, name, o }) => (
                  <tr key={d.id} data-row className="hover:bg-surface-2">
                    <Td><div className="font-medium">{L(name)}{d.version > 1 && <span className="text-faint"> · {L(versionWords(d.version))}</span>}</div><div className="ltr text-start font-mono text-[12px] text-faint">{d.number}</div></Td>
                    <Td><Link href={`/trade/shipment/?id=${s.id}`} className="ltr font-mono text-[12px] text-accent-text hover:underline">{s.id}</Link><div className="max-w-[200px] truncate text-[12px] text-muted">{L(s.goods)}</div></Td>
                    <Td><OrgLine org={o} className="text-[13px]" /></Td>
                    <Td className="whitespace-nowrap text-[12.5px] text-muted">{fmtDate(d.at, lang, true)}</Td>
                    <Td><button onClick={() => setView(d.id)} className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label={say(UI.view)}><Eye className="size-4" /></button></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
          {pager}
        </>)}
      </Card>
      <DocModal docId={view} st={st} onClose={() => setView(null)} />
    </>
  );
}

/** A received eBL and the file it belongs to: the holder picks the file and attaches it. */
function Loose({ d, line, files, onView }: { d: Doc; line: Bi; files: Shipment[]; onView: () => void }) {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [file, setFile] = useState("");
  if (!me) return null;
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <button onClick={onView} className="min-w-0 flex-1 text-start">
        <div className="ltr text-start font-mono text-[13px]">{d.number}</div>
        {/* its carrier issued it into Sila from its own system, or it came from another platform */}
        <div className="text-[12px] text-muted">{say(line)}</div>
      </button>
      <Select aria-label={say(T_DOCUMENTS_UI.shipmentFile)} value={file} onChange={(e) => setFile(e.target.value)} className={cx(field, "w-auto min-w-[220px]")}>
        <option value="">{say(T_DOCUMENTS_UI.chooseItsShipmentFile)}</option>
        {files.map((s) => <option key={s.id} value={s.id}>{s.id} · {L(s.goods)}</option>)}
      </Select>
      <button disabled={!file} onClick={() => attachEbl(me.actor, d.id, file)} className={btn.primary}>{say(T_DOCUMENTS_UI.attach)}</button>
    </li>
  );
}
