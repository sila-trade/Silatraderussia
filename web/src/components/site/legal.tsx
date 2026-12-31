"use client";
import Link from "next/link";
import { Fragment, createContext, useContext, useEffect, useState } from "react";
import { useT } from "@/components/i18n-provider";
import type { LegalBlock, LegalDoc } from "@/lib/legal";
import { LIVE } from "@/lib/mode";
import { CONTACT_EMAIL } from "@/lib/site";
import { PageHero, Section, SitePage, useTx } from "./shell";

const link = "font-medium text-accent-text hover:text-navy-800";

/** The operator of personal data as Sila's details in «Финансы» name it (GET /api/operator), until filled in Sila. */
type Operator = { name?: string; inn?: string; ogrn?: string; address?: string };
const OperatorOf = createContext<Operator>({});
function useOperator(): Operator {
  const [o, setO] = useState<Operator>({});
  useEffect(() => {
    if (!LIVE) return;
    let on = true;
    fetch("/api/operator", { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})).then((x: Operator) => { if (on) setO(x); }).catch(() => undefined);
    return () => { on = false; };
  }, []);
  return o;
}
function OperatorName() {
  const o = useContext(OperatorOf);
  const tx = useTx();
  if (!o.name) return <>Sila</>;
  // (the company's name, then its numbers and address as the state register gives them)
  return <>{o.name}{o.inn && <>, {tx("TIN", "ИНН")} {o.inn}</>}{o.ogrn && <>, {tx("PSRN", "ОГРН")} {o.ogrn}</>}{o.address && <>, {tx("address", "адрес")}: {o.address}</>}</>;
}

/** Legal text with its links: [label](href), {email} and {operator}. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\{email\}|\{operator\})/g);
  return <>{parts.map((s, i) => {
    if (s === "{email}") return <a key={i} href={`mailto:${CONTACT_EMAIL}`} className={`ltr ${link}`}>{CONTACT_EMAIL}</a>;
    if (s === "{operator}") return <OperatorName key={i} />;
    const m = s.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return <Fragment key={i}>{s}</Fragment>;
    return m[2].startsWith("/") ? <Link key={i} href={m[2]} className={link}>{m[1]}</Link> : <a key={i} href={m[2]} target="_blank" rel="noreferrer" className={link}>{m[1]}</a>;
  })}</>;
}

/** A section's blocks, numbered: each paragraph as a clause (n.k) when the document has clauses, else each sub-heading. */
function Blocks({ n, blocks, clauses }: { n: number; blocks: LegalBlock[]; clauses: boolean }) {
  const { L } = useT();
  let k = 0;
  return (
    <div className="mt-3 space-y-3 text-body text-muted">
      {blocks.map((bl, i) => {
        if ("h" in bl) return <h3 key={i} className="pt-2 text-[15px] font-semibold text-fg"><span className="tabular-nums">{n}.{++k}</span> {L(bl.h)}</h3>;
        if ("ul" in bl) return <ul key={i} className={`list-disc space-y-1 ps-5 ${clauses ? "ms-10" : ""}`}>{bl.ul.map((x, j) => <li key={j}><Rich text={L(x)} /></li>)}</ul>;
        if ("dl" in bl) return (
          <dl key={i} className="divide-y divide-line rounded-xl border border-line">
            {bl.dl.map(([term, def], j) => <div key={j} className="grid gap-1 px-4 py-3 sm:grid-cols-[13rem_1fr] sm:gap-4"><dt className="font-semibold text-fg">{L(term)}</dt><dd><Rich text={L(def)} /></dd></div>)}
          </dl>
        );
        return clauses
          ? <p key={i} className="flex gap-3"><span className="w-7 shrink-0 tabular-nums text-faint">{n}.{++k}</span><span className="min-w-0"><Rich text={L(bl.p)} /></span></p>
          : <p key={i}><Rich text={L(bl.p)} /></p>;
      })}
    </div>
  );
}

/** A legal page (privacy policy, consent, terms): its effective date, a list of contents, then the numbered sections. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  const { L } = useT();
  const tx = useTx();
  const operator = useOperator();
  return (
    <OperatorOf.Provider value={operator}>
    <SitePage>
      <PageHero title={L(doc.title)} crumb={L(doc.title)} sub={L(doc.effective)} />
      <div><Section tone="white">
        <div className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label={tx("Contents", "Содержание")} className="lg:sticky lg:top-24 lg:self-start">
            <div className="text-small font-semibold text-fg">{tx("Contents", "Содержание")}</div>
            <ol className="mt-3 space-y-1.5 text-small">
              {doc.sections.map((s, i) => <li key={i} className="flex gap-2"><span className="w-5 shrink-0 tabular-nums text-faint">{i + 1}.</span><a href={`#s${i + 1}`} className="text-muted hover:text-fg">{L(s.title)}</a></li>)}
            </ol>
          </nav>
          <div className="max-w-[52rem] space-y-10">
            {doc.sections.map((s, i) => (
              <section key={i} id={`s${i + 1}`} className="scroll-mt-24">
                <h2 className="text-title font-semibold text-fg"><span className="tabular-nums">{i + 1}.</span> {L(s.title)}</h2>
                <Blocks n={i + 1} blocks={s.blocks} clauses={doc.clauses} />
              </section>
            ))}
          </div>
        </div>
      </Section></div>
    </SitePage>
    </OperatorOf.Provider>
  );
}
