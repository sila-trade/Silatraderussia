"use client";
import { ProductChoice } from "./product-choice";
import { agenciesOn } from "@/lib/sila/env";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronRight, Plus, Search, X } from "lucide-react";
import { permitsFor } from "@/lib/sila/engine";
import { agencyNames, barredBy, conformityOf, dotted, headingsIn, lineName, lineOf, linesUnder, loadTariff, namesOf, searchTariff, subscribeTariff, tariffReady, tariffVersion, type TnvedLine, TARIFF_DIGITS } from "@/lib/sila/tariff";
import { HS_CHAPTERS, HS_SECTIONS } from "@/lib/sila/hs-chapters";
import type { Bi } from "@/lib/i18n";
import { useT } from "../i18n-provider";
import { cx, field, label } from "../ui";
import { useSay } from "./bits";
import { rateDutyWords, removeCodeWords } from "@/lib/sila/watch-words";
import { TARIFF_CODES_UI } from "@/lib/sila/broker-ui";

/** the ТН ВЭД, loading once in the background. True once the whole tariff is in. */
export function useTariff() {
  useEffect(() => { loadTariff(); }, []);
  useSyncExternalStore(subscribeTariff, tariffVersion, () => 0);
  return tariffReady();
}

export { dotted };

/** Each body once: an authority isn't named again beside its own department ("…, Plant Resources Sector"). */

/** One line's duty and releases, in a sentence; no duty for goods of the Union from another member state, which pay none on import (QA CW-06, RC-05). */
export function useLineFacts(union = false) {
  const { L } = useT();
  const say = useSay();
  return (l: TnvedLine) => [
    union ? "" : l.rate === null ? say(TARIFF_CODES_UI.specificDuty) : l.rate === 0 ? say(TARIFF_CODES_UI.freeOfDuty) : say(rateDutyWords(l.rate)),
    // (which agencies release the goods: not in the MVP, with no agency on Sila)
    agenciesOn() && l.agencies.length ? `${say(TARIFF_CODES_UI.releasedBy)} ${agencyNames(l.agencies).map(L).join(say(TARIFF_CODES_UI.text))}` : "",
    conformityOf(l) ? L(conformityOf(l)!) : "",
    // (the licences the importer gets before shipping, while the agencies aren't on Sila to show them)
    ...(agenciesOn() ? [] : permitsFor(l).map(L)),
  ].filter(Boolean).join(" · ");
}

/**
 * The goods, as lines of the ТН ВЭД ЕАЭС: found by their name or their code, and added one
 * by one. Each line shows its duty and the authorities that release it, so what the file needs follows from what is
 * picked; a line Russia prohibits can't be picked.
 */
// (`products`: what the goods are under each code whose documents the code doesn't settle, asked under the code as it is
// picked: product-choice.tsx)
export function GoodsPicker({ id = "goods-search", codes, onChange, label: lab, union, products, onProducts }: { id?: string; codes: string[]; onChange: (codes: string[]) => void; label: string; union?: boolean;
  products?: { hs: string; picks: string[] }[]; onProducts?: (products: { hs: string; picks: string[] }[]) => void }) {
  const { L } = useT();
  const say = useSay();
  const ready = useTariff();
  const facts = useLineFacts(union);
  const [q, setQ] = useState("");
  // the tariff's categories, always there under the search: a section's chapters, a chapter's headings, a heading's lines
  const [browse, setBrowse] = useState<TariffAt>({});
  // with goods picked already, the categories open on request (or stay open while browsing in them)
  const [opened, setOpened] = useState(false);
  const browsing = !codes.length || opened || !!browse.ch;
  const add = (code: string) => { if (!codes.includes(code)) onChange([...codes, code]); setQ(""); };
  const found = ready && q.trim().length > 1 ? searchTariff(q, 10) : [];
  const foundNames = namesOf(found);
  const banned = (l: TnvedLine) => l.prohibited.length > 0;
  return (
    <div className="min-w-0">
      {codes.length > 0 && (
        <ul className="mb-3 divide-y divide-line rounded-xl border border-line bg-white" aria-label={say(TARIFF_CODES_UI.theGoods)}>
          {codes.map((c) => {
            const l = lineOf(c);
            return (
              <li key={c} className="flex items-start gap-3 px-4 py-2.5 text-[13px]">
                <span className="min-w-0 flex-1">
                  <span className="ltr font-mono text-[12.5px] text-fg">{dotted(c)}</span> <span className="font-medium">{l ? L(lineName(l)) : ready ? say(TARIFF_CODES_UI.notInTnved) : ""}</span>
                  {l && !banned(l) && <span className="block text-[12px] text-muted">{facts(l)}</span>}
                  {l && banned(l) && <span className="block text-[12px] font-medium text-bad">{say(TARIFF_CODES_UI.importProhibited)} ({barredBy(l).map(L).join(say(TARIFF_CODES_UI.text2))})</span>}
                  {l && !banned(l) && onProducts && <ProductChoice hs={c} picks={products?.find((x) => x.hs === c)?.picks} onPick={(picks) => onProducts([...(products ?? []).filter((x) => x.hs !== c), { hs: c, picks }])} />}
                </span>
                <button type="button" onClick={() => { onChange(codes.filter((x) => x !== c)); if (onProducts && products?.some((x) => x.hs === c)) onProducts(products.filter((x) => x.hs !== c)); }} className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-fg" aria-label={say(removeCodeWords(dotted(c)))}><X className="size-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
      <label className={label} htmlFor={id}>{lab}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <input id={id} value={q} onChange={(e) => setQ(e.target.value)} disabled={!ready} autoComplete="off" className={cx(field, "ps-9")}
          placeholder={ready ? say(TARIFF_CODES_UI.byNameOrCodeE) : say(TARIFF_CODES_UI.loadingTnved)} />
      </div>
      {found.length > 0 && (
        <ul className="mt-1 max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-white text-[13px]" aria-label={say(TARIFF_CODES_UI.linesInTnved)}>
          {found.map((x, i) => (
            <li key={x.code}>
              <button type="button" disabled={banned(x) || codes.includes(x.code)} onClick={() => add(x.code)} className="flex w-full items-start gap-2.5 px-3 py-2 text-start enabled:hover:bg-ice-100/60 disabled:opacity-70">
                <Plus className="mt-0.5 size-4 shrink-0 text-sea-600" />
                <span className="min-w-0"><span className="ltr font-mono text-[12.5px] text-fg">{dotted(x.code)}</span> <span>{L(foundNames[i])}</span>
                  {!banned(x) && <span className="block text-[12px] text-muted">{facts(x)}</span>}
                  {banned(x) && <span className="block text-[12px] font-medium text-bad">{say(TARIFF_CODES_UI.importProhibited)}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {found.length === 10 && <p className="mt-1 text-[12px] text-faint">{say(TARIFF_CODES_UI.theFirst10LinesMore)}</p>}
      {ready && q.trim().length > 1 && !found.length && <p className="mt-1 text-[12px] text-faint">{say(TARIFF_CODES_UI.noLineOfTnved)}</p>}
      {ready && !q.trim() && !browsing && (
        <button type="button" onClick={() => setOpened(true)} className="mt-2 text-[12.5px] font-medium text-accent-text hover:underline">{say(TARIFF_CODES_UI.orBrowseTheTariffBy)}</button>
      )}
      {ready && !q.trim() && browsing && (
        <TariffBrowser at={browse} onAt={setBrowse} className="mt-2" row={(x, name) => (
          <button type="button" disabled={banned(x) || codes.includes(x.code)} onClick={() => add(x.code)} className="flex w-full items-start gap-2.5 px-3 py-2 text-start enabled:hover:bg-ice-100/60 disabled:opacity-70">
            <Plus className="mt-0.5 size-4 shrink-0 text-sea-600" />
            <span className="min-w-0"><span className="ltr font-mono text-[12.5px] text-fg">{dotted(x.code)}</span> <span>{L(name)}</span>
              {!banned(x) && <span className="block text-[12px] text-muted">{facts(x)}</span>}
              {banned(x) && <span className="block text-[12px] font-medium text-bad">{say(TARIFF_CODES_UI.importProhibited)}</span>}
              {codes.includes(x.code) && <span className="block text-[12px] text-ok">{say(TARIFF_CODES_UI.added)}</span>}</span>
          </button>
        )} />
      )}
    </div>
  );
}

/** Where one is in the tariff's categories: a chapter, a heading. */
export type TariffAt = { ch?: string; h?: string };

/** The way back up the tariff's categories from where one is, as the goods picker shows it; `line`: an open line, last. */
export function TariffCrumbs({ at, onAt, line }: { at: TariffAt; onAt: (at: TariffAt) => void; line?: string }) {
  const { L } = useT();
  const say = useSay();
  const step = (here: boolean, label: React.ReactNode, to: TariffAt) => here ? <span className="font-medium text-fg">{label}</span>
    : <button type="button" onClick={() => onAt(to)} className="text-accent-text hover:underline">{label}</button>;
  const sep = <ChevronRight className="size-3.5 text-faint" />;
  return (
    <nav aria-label={say(TARIFF_CODES_UI.whereYouAreInThe)} className="flex flex-wrap items-center gap-1 px-3 py-2 text-[12.5px]">
      {step(!at.ch, say(TARIFF_CODES_UI.allCategories), {})}
      {at.ch && <>{sep}{step(!at.h, <>{at.ch} · {L(HS_CHAPTERS[at.ch])}</>, { ch: at.ch })}</>}
      {at.h && <>{sep}{step(!line, <span className="ltr">{dotted(at.h)}</span>, at)}</>}
      {line && <>{sep}{step(true, <span className="ltr">{dotted(line)}</span>, at)}</>}
    </nav>
  );
}

/**
 * the ТН ВЭД by its categories, as the importer picks goods on a new file: the sections with their chapters, a
 * chapter's headings, a heading's lines. `row`: what a line shows, and does when picked; `tall`: the whole list on the
 * page rather than in a box of its own.
 */
export function TariffBrowser({ at, onAt, row, tall, className }: { at: TariffAt; onAt: (at: TariffAt) => void; row: (l: TnvedLine, name: Bi) => React.ReactNode; tall?: boolean; className?: string }) {
  const { L } = useT();
  const say = useSay();
  const lines = at.h ? linesUnder(at.h, 400) : [];
  const names = namesOf(lines, true);
  return (
    <div className={cx("rounded-xl border border-line bg-white", className)}>
      <div className="border-b border-line"><TariffCrumbs at={at} onAt={onAt} /></div>
      <div className={cx(!tall && "max-h-96 overflow-y-auto")}>
        {!at.ch && HS_SECTIONS.map((sec) => (
          <div key={sec.id}>
            <div className="bg-surface-2/60 px-3 py-1.5 text-[12px] font-semibold text-muted">{L(sec.name)}</div>
            <ul className="divide-y divide-line">
              {sec.chapters.map((ch) => (
                <li key={ch}><button type="button" onClick={() => onAt({ ch })} className="flex w-full items-center gap-2.5 px-3 py-2 text-start text-[13px] hover:bg-ice-100/60">
                  <span className="ltr w-6 shrink-0 font-mono text-[12.5px] text-faint">{ch}</span><span className="min-w-0 flex-1">{L(HS_CHAPTERS[ch])}</span><ChevronRight className="size-4 shrink-0 text-faint" />
                </button></li>
              ))}
            </ul>
          </div>
        ))}
        {at.ch && !at.h && (
          <ul className="divide-y divide-line">
            {headingsIn(at.ch).map((h) => (
              <li key={h.code}><button type="button" onClick={() => onAt({ ch: at.ch, h: h.code })} className="flex w-full items-start gap-2.5 px-3 py-2 text-start text-[13px] hover:bg-ice-100/60">
                <span className="ltr shrink-0 font-mono text-[12.5px] text-faint">{dotted(h.code)}</span><span className="min-w-0 flex-1">{L(h.name)}</span><span className="shrink-0 text-[12px] text-faint">{h.lines}</span><ChevronRight className="mt-0.5 size-4 shrink-0 text-faint" />
              </button></li>
            ))}
          </ul>
        )}
        {at.h && (
          <ul className="divide-y divide-line text-[13px]" aria-label={say(TARIFF_CODES_UI.linesInTnved)}>
            {lines.map((x, i) => <li key={x.code}>{row(x, names[i])}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

/** What the ТН ВЭД says about a code, in one line under it: the line, its duty and releases; or why it fails. */
export function TariffNote({ hs }: { hs: string }) {
  const { L } = useT();
  const say = useSay();
  const ready = useTariff();
  const facts = useLineFacts();
  const l = lineOf(hs);
  if (!l) return ready || hs.replace(/\D/g, "").length !== TARIFF_DIGITS
    ? <span className="block text-[12px] text-bad">{hs.replace(/\D/g, "").length !== TARIFF_DIGITS ? say(TARIFF_CODES_UI.needsAll10Digits) : say(TARIFF_CODES_UI.notALineOfTnved)}</span>
    : null;
  return (
    <span className="block text-[12px] text-faint">
      {L(lineName(l))}{l.prohibited.length ? "" : <> · {facts(l)}</>}
      {l.prohibited.length > 0 && <span className="block font-medium text-bad">{say(TARIFF_CODES_UI.importProhibited)} ({barredBy(l).map(L).join(say(TARIFF_CODES_UI.text2))})</span>}
    </span>
  );
}
