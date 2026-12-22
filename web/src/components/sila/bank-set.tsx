"use client";
import { personName } from "@/lib/sila/parties";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { ArrowLeft, CircleCheck, CircleX, FileDown, FileStack, Minus, Plus } from "lucide-react";
import { fmtDate, fmtMoney, short as shortHash } from "@/lib/format";
import { listBi, type Bi, type Lang } from "@/lib/i18n";
import { bankSetDefault, creditCurrency, creditOf, setFooter, setGoods, setTransport } from "@/lib/sila/bank";
import { CARRIAGE_TYPES, DOC, docAs, statedTermsWords } from "@/lib/sila/catalog";
import { collectingOf, docOf } from "@/lib/sila/engine";
import type { Me } from "@/lib/sila/me";
import { canMakeBankSet } from "@/lib/sila/policy";
import { makeBankSet } from "@/lib/sila/store";
import { LIVE } from "@/lib/mode";
import { download } from "@/lib/live/api";
import type { BankSet, Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Logo } from "../logo";
import { verifyHost } from "../verify-host";
import { btn, Card, CardHeader, cx, Empty, field, label } from "../ui";
import { HasOwnBack } from "../shell";
import { OrgLine, useSay } from "./bits";
import { docOfSet, pageNo, pickedOf, replacedSince, sentByOrg, toBankLabel } from "@/lib/sila/bank-words";
import { Paper } from "./paper";
import { Original } from "../live/original";
import { SetAtBank } from "./bank-acts";

import { bankSetHref } from "@/lib/sila/plan";
import { bankSetsCard, seesSet, type setPage } from "@/lib/sila/bank-card";
import { bankSetPage, setMakerPage } from "@/lib/sila/set-page";
import type { PageBlock } from "@/lib/sila/page";
import { BlockHeader } from "./page-block";
import { BANK_SET_UI } from "@/lib/sila/bank-ui";
import { withVersion } from "@/lib/sila/doc-words";
import { newerIn } from "@/lib/sila/rows";
import { actsOf } from "@/lib/sila/money";
export { bankSetHref };

// (who sees a set, and the sets one company sees: the rules core's, bank-card.ts)
export { seesSet };
// (an amount in its own currency: a credit's in the credit's, an invoice's in the invoice's, which the file's needn't be)
const money = (st: Me["st"], s: Shipment, n: number, lang: Lang, currency?: string) => fmtMoney(n, currency ?? creditCurrency(st, s), lang);

/** On the file, for a shipment paid through the banks: make a document set for the bank, and the sets made so far. */
export function BankSetCard({ s, me, token, className, card }: { s: Shipment; me: Me; token?: string; className?: string; card?: unknown }) {
  const { L, lang } = useT();
  const say = useSay();
  // whether it shows, its sets and where each stands: the rules core decides (bank-card.ts bankSetsCard)
  const m = (card as ReturnType<typeof bankSetsCard> | undefined) ?? bankSetsCard(me.st, s, me.org.id, me.actor);
  if (!m) return null;
  const sets = m.sets;
  return (
    <Card className={className}>
      <CardHeader title={say(BANK_SET_UI.documentSetForTheBank)} count={sets.length || undefined}
        sub={say(m.sub)}
        action={<Link href={bankSetHref(me, s, undefined, token)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}><Plus className="size-4" />{say(BANK_SET_UI.makeASet)}</Link>} />
      {!sets.length && <p className="px-5 py-3.5 text-[12.5px] text-muted">{say(BANK_SET_UI.noneMadeYet)}</p>}
      <ul className="divide-y divide-line">
        {sets.map(({ set: x, count, standing }) => (
          <li key={x.id}>
            <Link href={bankSetHref(me, s, x.id, token)} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
              <FileStack className="size-4 shrink-0 text-faint" />
              <span className="min-w-0 flex-1">
                <span className="ltr block truncate text-start font-mono text-[12.5px] font-medium">{x.id}</span>
                <span className="block truncate text-[12px] text-muted">{say(count)} · {L(me.st.orgs[x.org]?.short ?? { en: "" })} · {standing ? say(standing) : fmtDate(x.at, lang)}</span>
                {/* the bank's own words with its latest decision: what was found, so the seller knows what to correct */}
                {actsOf(x)?.at(-1)?.note && <span className="mt-0.5 block text-[12px] text-fg">{actsOf(x)!.at(-1)!.note}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/**
 * Picking the documents for a new set: what the credit calls for (or a collection usually lists) is picked to begin
 * with. The maker names the bank it presents the set to; under a credit, the credit's own number goes with it.
 */
export function BankSetMaker({ s, me, token, back }: { s: Shipment; me: Me; token?: string; back: { href: string; label: string } }) {
  const { lang } = useT();
  const say = useSay();
  const router = useRouter();
  const st = me.st;
  const [picked, setPicked] = useState<string[]>(() => bankSetDefault(st, s));
  // the seller's: the bank the credit is available with, where it names one
  const [bank, setBank] = useState("");
  const [ref, setRef] = useState("");
  const k = creditOf(st, s);
  const lc = s.payment === "lc";
  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  // the seller's own bank, when it named one on the file: the set goes through it
  const own = me.org.id === s.exporter && s.sellerBank ? st.orgs[s.sellerBank] : undefined;
  const make = async () => {
    const id = await makeBankSet(me.actor, s.id, picked, { bank: own?.name.en ?? bank.trim(), ref: k?.ref ?? ref });
    if (id) router.replace(bankSetHref(me, s, id, token));
  };
  // the page as its model lays it out (set-page.ts setMakerPage): what it is for, the documents to pick, the bank
  const page = setMakerPage(st, s, me.org.id);
  const docs = page.find((b) => b.id === "the documents")?.rows?.filter((r) => r.kind === "to pick") ?? [];
  const draw = (b: PageBlock) => {
    switch (b.id) {
      case "the heading": return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-1 text-[13px] text-muted">{say(BANK_SET_UI.shipmentFile)} <span className="ltr font-mono text-[12.5px]">{s.id}</span></div>
            {b.title && <h1 className="title text-[22px] text-fg sm:text-[26px]">{say(b.title)}</h1>}
            {b.line && <p className="mt-1.5 text-[13.5px] text-muted">{say(b.line)}</p>}
          </div>
          <HasOwnBack /><Link href={back.href} className={btn.ghost}><ArrowLeft className="size-4" />{back.label}</Link>
        </div>
      );
      case "the documents": return (
        <Card>
          <BlockHeader title={b.title} sub={pickedOf(picked.length, docs.length)} />
          <ul className="divide-y divide-line">
            {(b.rows ?? []).map((r) => r.kind === "to pick" ? (
              <li key={r.key}>
                <label className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-surface-2">
                  <input type="checkbox" checked={picked.includes(r.key!)} onChange={() => toggle(r.key!)} className="size-4 shrink-0 accent-sea-500" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{say(r.heading)}</span>
                    <span className="block truncate text-[12px] text-muted"><span className="ltr font-mono">{r.meta?.ref}</span>{r.meta?.who && <> · {say(r.meta.who)}</>}{r.meta?.at && <> · {fmtDate(r.meta.at, lang)}</>}</span>
                  </span>
                  {r.more?.map((x, i) => <span key={i} className="shrink-0 text-[12px] text-muted">{say(x)}</span>)}
                </label>
              </li>
            ) : (
              <li key={r.key} className="flex items-center gap-3 px-5 py-3">
                <Minus className="size-4 shrink-0 text-faint" />
                <span className="min-w-0 flex-1 text-[13px] text-muted">{say(r.heading)}</span>
                {r.line && <span className="shrink-0 text-[12px] text-warn">{say(r.line)}</span>}
              </li>
            ))}
          </ul>
        </Card>
      );
      case "the bank": return (
        <Card className="lg:sticky lg:top-6">
          <BlockHeader title={b.title} />
          <div className="space-y-3 px-5 py-4 text-[13px]">
            {(b.rows?.length ?? 0) > 0 && (
              <dl className="space-y-2 text-[12.5px]">
                {b.rows!.map((r, i) => <div key={i} className="flex justify-between gap-3"><dt className="text-muted">{say(r.heading)}</dt><dd className="text-end">{r.line && say(r.line)}</dd></div>)}
              </dl>
            )}
            {!own && me.org.id !== s.exporter && <div><label className={label} htmlFor="bs-bank">{say(toBankLabel(s))}</label><input id="bs-bank" value={bank} onChange={(e) => setBank(e.target.value)} placeholder={say(BANK_SET_UI.yourBank)} className={field} /></div>}
            {!k && <div><label className={label} htmlFor="bs-ref">{lc ? say(BANK_SET_UI.creditNumber) : say(BANK_SET_UI.collectionReferenceIfYouHave)}</label><input id="bs-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>}
            <button disabled={!picked.length} onClick={make} className={cx(btn.primary, "w-full")}><FileStack className="size-4" />{say(BANK_SET_UI.makeTheSet)}</button>
            {b.text?.map((x, i) => <p key={i} className="text-[12px] text-muted">{say(x)}</p>)}
          </div>
        </Card>
      );
    }
  };
  // (the heading over the page, the bank's card beside the documents)
  const drawn = (where: "top" | "main" | "side") => page.filter((b) => b.shown && (b.id === "the heading" ? "top" : b.id === "the bank" ? "side" : "main") === where).map((b) => <Fragment key={b.id}>{draw(b)}</Fragment>);
  return (
    <>
      {drawn("top")}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">{drawn("main")}</div>
        {drawn("side")}
      </div>
    </>
  );
}

/** One printed page: a white A4 sheet on screen, a page of its own on paper. */
function Page({ children }: { children: React.ReactNode }) {
  return <section className="pkg-page mx-auto w-full max-w-[794px] bg-white px-6 py-7 text-fg shadow-[0_20px_60px_-30px_rgb(6_18_42/0.4)] sm:px-10 sm:py-9">{children}</section>;
}

/**
 * The set as one PDF: a schedule (the case, the parties, Sila's pre-check against the terms, the documents with their
 * fingerprints, and the set's reference to verify), then every document in it.
 */
export function BankSetPrint({ s, me, set, token, back }: { s: Shipment; me: Me; set: BankSet; token?: string; back: { href: string; label: string } }) {
  const { L, lang } = useT();
  const say = useSay();
  const st = me.st;
  const k = creditOf(st, s);
  const lc = s.payment === "lc";
  const docs = set.docs.map((id) => st.docs[id]).filter(Boolean);
  const all = Object.values(st.docs);
  const newer = (id: string) => newerIn(all, id);
  const maker = st.orgs[set.org];
  const inv = docs.find((d) => d.type === "INV") ?? docOf(st, s, "INV");
  const short = (org?: string) => L(st.orgs[org ?? ""]?.short ?? { en: "—" });
  const transport = setTransport(docs);
  const to = set.to ?? (set.org === s.exporter ? s.bank : undefined);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // the page as its model has it (set-page.ts bankSetPage): its heading, where it stands at the bank, the checks against
  // the terms for the seller who made it, and the set as printed; each said once
  const page = bankSetPage(st, s, set, me.org.id, me.actor) ?? [];
  // (the set as printed, as its block carries it: each document replaced since, as the walks read it)
  const printed = page.find((b) => b.id === "the set as printed")?.card as ReturnType<typeof setPage> | undefined;
  const replaced = (d: { id: string }, i: number) => printed?.replaced[i] ?? (newer(d.id) ? replacedSince(newer(d.id)!.version) : undefined);
  // a collection's reference is the collecting bank's own: given when it took it on, or with its presentation
  const colRef = s.payment === "cad" && set.to === s.bank ? (collectingOf(s)?.ref || actsOf(set)?.find((x) => x.kind === "presented")?.ref) : undefined;
  const facts: [string, React.ReactNode][] = [
    [lc ? say(DOC.LC.name) : say(BANK_SET_UI.collectionReference), (k?.ref ?? (set.ref || colRef)) ? <span key="r" className="ltr font-mono">{k?.ref ?? (set.ref || colRef)}</span> : "—"],
    ...(k?.bank ? [[say(BANK_SET_UI.issuingBank), L(k.bank)] as [string, React.ReactNode]] : []),
    // the seller's set goes to the buyer's bank on the file, through the seller's own bank (named when it made the set)
    [say(toBankLabel(s)), to ? L(st.orgs[to]?.name ?? { en: "—" }) : set.bank ?? "—"],
    ...(to && (set.through ?? set.bank) ? [[say(BANK_SET_UI.through), set.through ?? set.bank] as [string, React.ReactNode]] : []),
    [lc ? say(BANK_SET_UI.applicant) : say(BANK_SET_UI.drawee), <OrgLine key="a" org={st.orgs[s.importer]} />],
    [lc ? say(BANK_SET_UI.beneficiary) : say(BANK_SET_UI.drawer), <OrgLine key="b" org={st.orgs[s.exporter]} />],
    [say(BANK_SET_UI.amount), k?.amount ? money(st, s, k.amount, lang) : inv?.total ? money(st, s, inv.total, lang, inv.currency) : "—"],
    // as the invoice presented states them
    [say(BANK_SET_UI.termsOfSale), L(statedTermsWords(s, inv?.incoterm))],
    ...(k?.latestShipment ? [[say(BANK_SET_UI.latestShipment), fmtDate(k.latestShipment, lang)] as [string, React.ReactNode]] : []),
    ...(k?.expiry ? [[say(BANK_SET_UI.expiry), fmtDate(k.expiry, lang)] as [string, React.ReactNode]] : []),
    [say(BANK_SET_UI.goods), L(setGoods(s))],
    [say(BANK_SET_UI.madeBy), <>{L(listBi([personName(st, set.by), maker?.short].filter((x): x is Bi => !!x), { and: false })) || "—"}<span className="text-muted"> · {fmtDate(set.at, lang, true)}</span></>],
  ];
  const draw = (b: PageBlock) => {
    switch (b.id) {
      case "the set's heading": return (
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="min-w-0 max-w-2xl">
          <div className="mb-1 text-[13px] text-muted">{say(BANK_SET_UI.shipmentFile)} <span className="ltr font-mono text-[12.5px]">{s.id}</span></div>
          {/* to the importer, a collection's documents its bank presented to it, to pay for */}
          {b.title && <h1 className="title text-[22px] text-fg sm:text-[26px]">{say(b.title)}</h1>}
          <p className="mt-1.5 text-[13.5px] text-muted"><span className="ltr font-mono">{set.id}</span>{b.line && <> · {say(b.line)}</>}</p>
          {failed && <p role="alert" className="mt-1 text-[13px] text-bad">{say(BANK_SET_UI.thePdfCouldnTBe)}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <HasOwnBack /><Link href={back.href} className={btn.ghost}><ArrowLeft className="size-4" />{back.label}</Link>
          {canMakeBankSet(st, s, me.actor) && <Link href={bankSetHref(me, s, undefined, token)} className={btn.secondary}><Plus className="size-4" />{say(BANK_SET_UI.makeAnother)}</Link>}
          {/* the product: Sila's own PDF of the set, made on the server from the documents' files and kept with its
              fingerprint; the demo prints the page */}
          <button disabled={saving} onClick={() => {
            if (!LIVE) { window.print(); return; }
            setSaving(true); setFailed(false);
            void download(`/api/bank-sets/${encodeURIComponent(set.id)}/pdf`, `${set.id}.pdf`).catch(() => setFailed(true)).finally(() => setSaving(false));
          // (a copy to keep, never the page's one thing to do: the bank's decision, or the seller's set, leads; by-hand review)
          }} className={btn.secondary}><FileDown className="size-4" />{saving ? say(BANK_SET_UI.preparing) : say(BANK_SET_UI.saveAsPdf)}</button>
        </div>
      </div>
      );
      case "at the bank": return <SetAtBank s={s} me={me} set={set} block={b} />;
      // Sila's own pre-check, for the seller making the set: the bank examines the documents itself, and the set's PDF
      // carries the documents alone
      case "against the terms": return (
        <Card className="mb-6 print:hidden">
          <BlockHeader title={b.title} sub={b.line} />
          <ul className="divide-y divide-line text-[12.5px]">
            {(b.rows ?? []).map((r, i) => (
              <li key={i} className="flex items-start gap-2.5 px-5 py-2.5">
                {r.kind === "not checked" ? <Minus className="mt-0.5 size-4 shrink-0 text-faint" /> : r.kind === "agrees" ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-bad" />}
                <div className="min-w-0 flex-1"><div className="font-medium">{say(r.heading)}</div>{r.line && <div className={r.kind === "differs" ? "text-bad" : "text-muted"}>{say(r.line)}</div>}</div>
                <span className={cx("shrink-0 text-[11.5px] font-medium", r.kind === "not checked" ? "text-faint" : r.kind === "agrees" ? "text-ok" : "text-bad")}>{r.kind === "not checked" ? say(BANK_SET_UI.notChecked) : r.kind === "agrees" ? say(BANK_SET_UI.agrees) : say(BANK_SET_UI.differs)}</span>
              </li>
            ))}
          </ul>
        </Card>
      );
      case "the set as printed": return (
      <div className="space-y-6 print:space-y-0">
        <Page>
          <div className="flex items-start justify-between gap-6 border-b border-line pb-4">
            <div className="min-w-0">
              <Logo lang={lang} size="sm" />
              <h2 className="mt-3 text-[21px] font-semibold">{lc ? say(BANK_SET_UI.documentsPresentedUnderALetter) : say(BANK_SET_UI.documentsForCollection)}</h2>
              <div className="ltr mt-1 text-start font-mono text-[13px] text-muted">{set.id}</div>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-[12px] sm:grid-cols-2">
            {facts.map(([key, v], i) => <div key={i}><dt className="text-[11.5px] text-muted">{key}</dt><dd className="mt-0.5">{v}</dd></div>)}
          </dl>

          <h3 className="mt-5 text-[14px] font-semibold">{say(BANK_SET_UI.documentsInThisSet)}</h3>
          {/* on a phone, one document to a line; the table from a tablet up, and in print */}
          <ul className="mt-1.5 divide-y divide-line border-y border-line text-[12px] sm:hidden print:hidden">
            {docs.map((d, i) => (
              <li key={d.id} className="flex gap-3 py-2">
                <span className="w-4 shrink-0 tabular-nums text-muted">{i + 2}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{L(withVersion(docAs(s, d), d.version))}</span>
                  <span className="block text-muted"><span className="ltr font-mono">{d.number}</span> · {fmtDate(d.date, lang)}</span>
                  {replaced(d, i) && <span className="block text-warn">{say(replaced(d, i)!)}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-1.5 hidden overflow-x-auto sm:block print:block">
            <table className="w-full min-w-[560px] text-[11.5px]">
              <thead className="border-b border-line text-muted"><tr>
                <th className="py-1.5 pe-3 text-start font-medium">{say(BANK_SET_UI.page)}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{say(BANK_SET_UI.document)}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{say(BANK_SET_UI.number)}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{say(BANK_SET_UI.dated)}</th>
                <th className="py-1.5 pe-3 text-start font-medium">{say(BANK_SET_UI.issuedBy)}</th>
                <th className="py-1.5 text-start font-medium">{say(BANK_SET_UI.fingerprint)}</th>
              </tr></thead>
              <tbody className="divide-y divide-line">
                {docs.map((d, i) => (
                  <tr key={d.id}>
                    <td className="py-1 pe-3 tabular-nums text-muted">{i + 2}</td>
                    <td className="py-1 pe-3">{L(withVersion(docAs(s, d), d.version))}{replaced(d, i) && <span className="block text-warn print:hidden">{say(replaced(d, i)!)}</span>}</td>
                    <td className="ltr py-1 pe-3 text-start font-mono">{d.number}</td>
                    <td className="py-1 pe-3 whitespace-nowrap">{fmtDate(d.date, lang)}</td>
                    {/* a certificate is issued by its chamber or authority; the company that sent it is on its page */}
                    {/* (a transport document the shipper uploaded is the carrier's: it is named as sent, never as the shipper's own) */}
                    <td className="py-1 pe-3">{d.issuingBody?.en || d.issuingBody?.ru ? L(d.issuingBody) : d.type === "INSCERT" || d.type === "INSPOL" ? say(BANK_SET_UI.insurerNotStated) : CARRIAGE_TYPES.includes(d.type) && st.orgs[d.issuer ?? ""]?.kind !== "carrier" && st.orgs[d.issuer ?? ""]?.profile !== "forwarder" ? say(sentByOrg(st, d.issuer)) : short(d.issuer)}</td>
                    <td className="ltr py-1 text-start font-mono text-muted">{shortHash(d.fingerprint)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 border-t border-line pt-2.5 text-[10.5px] leading-relaxed text-muted">
            {L(setFooter(s, transport, set.id, verifyHost()))}
          </p>
        </Page>

        {docs.map((d, i) => (
          <section key={d.id} className="pkg-page mx-auto w-full max-w-[794px]">
            <div className="mb-2 flex justify-between text-[11.5px] text-muted print:mb-3">
              <span>{say(docOfSet(i + 1, docs.length))} · {L(docAs(s, d))}</span>
              <span className="tabular-nums">{say(pageNo(i + 2))}</span>
            </div>
            {LIVE && d.file?.sha256 ? <Original sha256={d.file.sha256} fallback={<Paper doc={d} st={st} />} /> : <Paper doc={d} st={st} />}
          </section>
        ))}
      </div>
      );
    }
  };
  return <>{page.filter((b) => b.shown).map((b) => <Fragment key={b.id}>{draw(b)}</Fragment>)}</>;
}

/** The set for a page: a new one to make, or one already made (seen by its maker and the importer's side). */
export function BankSetScreen({ s, me, setId, token, back }: { s: Shipment; me: Me; setId?: string; token?: string; back: { href: string; label: string } }) {
  const say = useSay();
  const set = setId ? (me.st.bankSets ?? []).find((x) => x.id === setId && x.shipment === s.id && seesSet(s, x, me.org.id)) : undefined;
  if (set) return <BankSetPrint s={s} me={me} set={set} token={token} back={back} />;
  if (setId || !canMakeBankSet(me.st, s, me.actor)) return <Card><Empty icon="inbox" title={say(BANK_SET_UI.setNotFound)} action={<Link href={back.href} className={btn.secondary}>{back.label}</Link>} /></Card>;
  return <BankSetMaker s={s} me={me} token={token} back={back} />;
}
