"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, ExternalLink, Search } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { Card, CardHeader, PageHeader, Tabs } from "@/components/ui";
import { findCirculars, lineReference, loadCirculars, type Circular, type Circulars } from "@/lib/sila/kb";
import { circularRow, lineCard } from "@/lib/sila/library-page";
import { cite, INSTRUMENT } from "@/lib/sila/law";
import { dotted, type KwLine, lineName, searchTariff } from "@/lib/sila/tariff";
import type { Bi } from "@/lib/i18n";
import { Cites } from "./law";
import { LawCorpus } from "./law-corpus";
import { GroupBack, GroupList } from "./groups";
import { usePages } from "./pages";
import { TariffBrowser, TariffCrumbs, type TariffAt, useLineFacts, useTariff } from "./tariff-codes";
import { latestWords, notALineWords } from "@/lib/sila/watch-words";
import { L_KB_UI } from "@/lib/sila/library-ui";

// The library (docs/build/LEGAL-LIBRARY-PLAN.md), for brokers, Kuwaiti importers and customs: the tariff's lines with
// everything Sila applies to each, the regulations (the requirements by body, the laws and instructions, the bodies),
// and customs' circulars and instructions. Arabic is the authentic text; English Sila translated says so.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
type View = "goods" | "regulations" | "circulars";

export function Library() {
  const say = useSay();
  const sp = useSearchParams();
  const router = useRouter();
  const view = (["goods", "regulations", "circulars"].includes(sp.get("v") ?? "") ? sp.get("v") : "goods") as View;
  const go = (v: View) => router.replace(`?v=${v}`, { scroll: false });
  return (
    <>
      <PageHeader title={say(L_KB_UI.library)}
        sub={say(L_KB_UI.kuwaitSTariffTheRequirements)} />
      <div className="mb-5">
        <Tabs value={view} onChange={go} label={say(L_KB_UI.library)} items={[
          { value: "goods", label: say(L_KB_UI.goodsCodes) },
          { value: "regulations", label: say(L_KB_UI.regulations) },
          { value: "circulars", label: say(L_KB_UI.customsCirculars) },
        ]} />
      </div>
      {view === "goods" && <Goods />}
      {view === "regulations" && <LawCorpus />}
      {view === "circulars" && <CircularList />}
    </>
  );
}

// ------------------------------------------------------------------ goods codes

function Goods() {
  const { L } = useT();
  const say = useSay();
  const sp = useSearchParams();
  const router = useRouter();
  const ready = useTariff();
  const facts = useLineFacts();
  const code = sp.get("code") ?? "";
  const [q, setQ] = useState(code ? "" : sp.get("q") ?? "");
  const found = useMemo(() => (ready && q.trim() ? searchTariff(q, 30) : []), [ready, q]);
  // where one is in the tariff's categories, in the address so the way back is the browser's too
  const at: TariffAt = { ch: sp.get("ch") ?? undefined, h: sp.get("h") ?? undefined };
  const to = (x: TariffAt & { code?: string }) => router.replace(`?${new URLSearchParams(Object.entries({ v: "goods", ...x }).filter((e): e is [string, string] => !!e[1]))}`, { scroll: false });
  // a line opened, from the categories or a search, sits where the tariff puts it
  const open = (c: string) => { to({ ch: c.slice(0, 2), h: c.slice(0, 4), code: c }); setQ(""); };
  const line = (l: KwLine, name: Bi) => (
    <button type="button" onClick={() => open(l.code)} className="flex w-full items-start gap-2.5 px-3 py-2.5 text-start text-[13px] hover:bg-ice-100/60">
      <span className="min-w-0 flex-1"><span className="ltr font-mono text-[12.5px] text-fg">{dotted(l.code)}</span> <bdi>{L(name)}</bdi>
        <span className="block text-[12px] text-muted">{l.prohibited.length ? say(L_KB_UI.importProhibited) : facts(l)}</span></span>
      <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint rtl:-scale-x-100" />
    </button>
  );
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={say(L_KB_UI.codeOrGoods)}
            placeholder={say(L_KB_UI.aCode8517Or8517130000)}
            className="w-full rounded-xl border border-line bg-surface-solid/80 py-3 pe-3 ps-10 text-[14px] outline-none focus:border-accent" />
        </form>
        {!ready && <p className="mt-3 text-[12.5px] text-muted">{say(L_KB_UI.loadingKuwaitSTariff)}</p>}
        {ready && q.trim() && !found.length && <p className="mt-3 text-[12.5px] text-muted">{say(L_KB_UI.noLineOfTheTariff)}</p>}
        {found.length > 0 && (
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
            {found.map((l) => <li key={l.code}>{line(l, lineName(l))}</li>)}
          </ul>
        )}
      </Card>
      {ready && !q.trim() && !code && <TariffBrowser at={at} onAt={to} tall row={line} />}
      {ready && !q.trim() && code && (
        <>
          <Card><TariffCrumbs at={{ ch: code.slice(0, 2), h: code.slice(0, 4) }} onAt={to} line={code} /></Card>
          <Line code={code} />
        </>
      )}
    </div>
  );
}

function Line({ code }: { code: string }) {
  const { L } = useT();
  const say = useSay();
  const r = lineReference(code);
  if (!r) return <Card className="p-5"><p className="text-[13px] text-muted">{say(notALineWords(dotted(code)))}</p></Card>;
  // the line as data (library-page.ts): its facts, its measures and what the bodies require on it
  const m = lineCard(r);
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title={<span><span className="ltr font-mono">{dotted(m.data.code)}</span> · <bdi>{L(m.name)}</bdi></span>}
          sub={L(m.where)} />
        <dl className="grid gap-x-6 gap-y-3 px-5 pb-5 text-[13px] sm:grid-cols-2">
          <div>
            <dt className="text-muted">{L(m.duty.label)}</dt>
            <dd className="text-fg">{L(m.duty.value)}</dd>
            {m.duty.postponed && <dd className="mt-1 text-warn">{L(m.duty.postponed)}</dd>}
            {m.duty.note && <dd className="mt-1 text-[12px] text-faint">{L(m.duty.note)}</dd>}
          </div>
          <div>
            <dt className="text-muted">{L(m.released.label)}</dt>
            <dd className="text-fg">{L(m.released.value)}</dd>
            {m.released.conformity && <dd className="mt-1 text-muted">{L(m.released.conformity)}</dd>}
          </div>
          <div>
            <dt className="text-muted">{L(m.unit.label)}</dt>
            <dd className="text-fg">{L(m.unit.value)}</dd>
          </div>
          {m.bans && (
            <div>
              <dt className="text-muted">{L(m.bans.label)}</dt>
              <dd className="font-medium text-bad">{L(m.bans.value)}</dd>
            </div>
          )}
        </dl>
      </Card>

      {m.antiDumping.map((a) => (
        <Card key={a.data.law}>
          <CardHeader title={L(a.title)} sub={<>{L(a.sub)} · <Cites cs={cite(a.data.law)} /></>} />
          <div className="divide-y divide-line">
            {a.origins.map((o) => (
              <div key={o.data.country} className="px-5 py-3 text-[12.5px]">
                <div className="font-medium text-fg">{L(o.name)}</div>
                <ul className="mt-1 space-y-0.5 text-muted">
                  {o.data.named.map(([n, rate]) => <li key={n} className="flex justify-between gap-3"><bdi className="ltr">{n}</bdi><span className="tabular-nums">{rate}%</span></li>)}
                  {o.annex && <li className="flex justify-between gap-3"><span>{L(o.annex.line)}</span><span className="tabular-nums">{o.annex.rate}%</span></li>}
                  <li className="flex justify-between gap-3"><span>{L(o.others.line)}</span><span className="tabular-nums">{o.others.rate}%</span></li>
                </ul>
              </div>
            ))}
          </div>
        </Card>
      ))}

      <Card>
        <CardHeader title={L(m.requirements.title)} count={m.requirements.count} sub={L(m.requirements.sub)} />
        {m.requirements.empty ? <p className="px-5 pb-5 text-[12.5px] text-muted">{L(m.requirements.empty)}</p> : (
          <ul className="divide-y divide-line">
            {m.requirements.rows.map((x) => (
              <li key={x.data.id} className="px-5 py-3 text-[12.5px]">
                <div className="text-fg">{L(x.what)}</div>
                <div className="mt-0.5 text-muted">{L(x.line)}</div>
                {x.doc && <div className="text-muted">{L(x.doc)}</div>}
                {x.list && <div className="text-muted">{L(x.list)}</div>}
                <Cites cs={x.data.cite} className="block" />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {m.tests && (
        <Card>
          <CardHeader title={L(m.tests.title)} count={m.tests.count} />
          <ul className="divide-y divide-line">
            {m.tests.rows.map((g) => (
              <li key={g.data.id} className="px-5 py-3 text-[12.5px]">
                <div className="font-medium text-fg">{L(g.goods)} <span className="font-normal text-muted">· {L(g.body)}</span></div>
                {g.accepts && <div className="mt-0.5 text-muted">{L(g.accepts)}</div>}
                {g.data.tests.length > 0 && <ul className="mt-1 list-disc space-y-0.5 ps-5 text-muted">{g.data.tests.map((t, i) => <li key={i}>{L(t.what)}{t.cite?.length ? <> <Cites cs={t.cite} /></> : null}</li>)}</ul>}
                {g.note && <div className="mt-1 text-faint">{L(g.note)}</div>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ customs circulars

/** Customs' subjects, in the order a trader looks for them. */
const SUBJECTS = ["bans", "duty", "agencies", "documents", "transit", "exports", "zones", "narcotics", "permits", "admin", "other"];

function CircularList() {
  const { L } = useT();
  const say = useSay();
  const sp = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<Circulars | null | undefined>(undefined);
  const [q, setQ] = useState("");
  // the subject open, in the address so the way back is the browser's too
  const subject = sp.get("s") ?? "";
  const openSubject = (s: string) => router.replace(s ? `?v=circulars&s=${s}` : "?v=circulars", { scroll: false });
  useEffect(() => { let on = true; void loadCirculars().then((d) => on && setData(d)); return () => { on = false; }; }, []);
  if (data === undefined) return <Card className="p-5"><p className="text-[13px] text-muted">{say(L_KB_UI.loading)}</p></Card>;
  if (data === null) return <Card className="p-5"><p className="text-[13px] text-muted">{say(L_KB_UI.theListCouldnTBe)}</p></Card>;
  const of = (k: string) => data.items.filter((c) => c.subject === k);
  const subjects = [...SUBJECTS, ...Object.keys(data.subjects).filter((k) => !SUBJECTS.includes(k))].filter((k) => of(k).length);
  const name = (k: string) => L(data.subjects[k] ?? b(k, k));
  // a search looks through them all, a subject's own list through its own
  const rows = q.trim() || subject ? findCirculars(data.items, q, subject || undefined) : [];
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={say(L_KB_UI.searchTheCirculars)} placeholder={say(L_KB_UI.wordsANumber242024)}
            className="w-full rounded-xl border border-line bg-surface-solid/80 py-3 pe-3 ps-10 text-[14px] outline-none focus:border-accent" />
        </div>
        <p className="mt-3 text-[12px] text-faint">{L(data.source)}</p>
      </Card>
      {!q.trim() && !subject ? (
        <Card>
          <CardHeader title={say(L_KB_UI.circularsAndInstructions)} count={data.items.length} />
          <GroupList label={say(L_KB_UI.subjects)} onOpen={openSubject} groups={subjects.map((k) => {
            const newest = of(k).reduce((a, c) => (c.date > a ? c.date : a), "");
            return { key: k, name: name(k), count: of(k).length, sub: say(latestWords(newest)) };
          })} />
        </Card>
      ) : (
        <CircularRows rows={rows} subjects={data.subjects} resetOn={`${q}|${subject}`} title={subject ? name(subject) : undefined}
          back={subject ? <GroupBack all={say(L_KB_UI.allSubjects)} here={name(subject)} count={rows.length} onBack={() => openSubject("")} /> : undefined} />
      )}
    </div>
  );
}

/** The circulars found, in pages, newest first; under a subject's own title, without it on each. */
function CircularRows({ rows, subjects, resetOn, title, back }: { rows: Circular[]; subjects: Circulars["subjects"]; resetOn: string; title?: string; back?: React.ReactNode }) {
  const { L, lang } = useT();
  const say = useSay();
  const { shown, top, pager } = usePages(rows, resetOn);
  return (
    <Card>
      {back}
      {!back && <CardHeader title={title ?? say(L_KB_UI.circularsAndInstructions)} count={rows.length} />}
      {!rows.length ? <p className="px-5 pb-5 text-[12.5px] text-muted">{say(L_KB_UI.noneMatch)}</p> : (
        <div ref={top}>
          <ul className="divide-y divide-line">
            {shown.map((x) => circularRow(x, subjects, !!title)).map((c) => (
              <li key={c.data.url} data-row className="px-5 py-3 text-[12.5px]">
                <div className="text-muted">{L(c.line)}</div>
                <div className="mt-0.5 text-fg" dir={lang === "ar" ? "rtl" : "ltr"}>{L(c.title)}</div>
                {lang === "en" && <div className="mt-0.5 text-faint" dir="rtl">{c.title.ar}</div>}
                <div className="mt-1 flex flex-wrap gap-x-4">
                  <a href={c.data.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[12px] text-accent-text hover:underline">{say(L_KB_UI.customsPdf)} <ExternalLink className="size-3" /></a>
                  {c.data.law && INSTRUMENT[c.data.law] && <span className="text-[12px] text-muted">{say(L_KB_UI.silaAppliesIt)}: <Cites cs={cite(c.data.law)} /></span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {pager}
    </Card>
  );
}
