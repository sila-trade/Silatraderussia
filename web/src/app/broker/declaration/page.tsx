"use client";
import { afterFilingOn } from "@/lib/sila/env";
import Link from "next/link";
import { WcoDownload } from "@/components/sila/wco";
import { flags, numberBlockers, refusals } from "@/lib/sila/procedure";
import { GoAhead } from "@/components/sila/go-ahead";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, CircleCheck, CircleX, Copy, FileCheck2, FileDown, FileUp, PenLine, ShieldAlert, TriangleAlert } from "lucide-react";
import { btn, Card, CardHeader, cx, Empty, field, More, Select } from "@/components/ui";
import { HasOwnBack } from "@/components/shell";
import { Cites } from "@/components/sila/law";
import { OrgLine, RouteLine, useSay, useTx } from "@/components/sila/bits";
import { dutyEstWords, printoutWords, usedBeforeWords } from "@/lib/sila/broker-words";
import { approveTitle } from "@/lib/sila/broker-words";
import { declarationCard } from "@/lib/sila/declaration-card";
import { MetaLine, StepList } from "@/components/sila/steps";
import { declarationSheetPage, declarationSteps } from "@/lib/sila/declaration-page";
import { AfterFiling, FilingUndone } from "@/components/sila/after-filing";
import { EndingCard } from "@/components/sila/ending";
import { DeclarationBoxes } from "@/components/sila/declaration-boxes";
import { attachOnItsOwn, box31, consignmentOf, consignments, declItems, itemOfLine, prefClaimUnmet, govChecks, packagesIn, packedLines, reportIdOf, SHEET_GROUPS, sheetDuty, sheetRows, sheetSource, tariffQty, tariffUnitWord, tnvedHint, type SheetRow } from "@/lib/sila/filing";
import { SignDrawer } from "@/components/sign-drawer";
import { fmtDate, fmtHome, fmtHomeNum, fmtMoney, fmtNum, fmtPct } from "@/lib/format";
import { dutyRateText, dutyUnsure, lineOf, isTariffCode } from "@/lib/sila/tariff";
import { SaveFile } from "@/components/live/file";
import {  COUNTRY, docNamed, docOn } from "@/lib/sila/catalog";
import { chosenMethod, declStage, docOf, goodsLines, shippedInvoice } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { shipmentsAskedOf } from "@/components/sila/appoint";
import { AskedOfYou } from "@/components/sila/asked-of-you";
import { canChooseValuationMethod, canRecordEarlyRelease, canRecordRelease, canUndoFiling } from "@/lib/sila/policy";
import { chooseValuationMethod, prepareDeclaration, recordFiled, signedAct, runSigned } from "@/lib/sila/store";
import { VALUATION_METHODS, type ValuationMethod } from "@/lib/sila/classifiers";
import { dts1 } from "@/lib/sila/dts";
import { box47Of, itemBoxes } from "@/lib/sila/item-boxes";
import { MarkReleasedButton } from "@/components/sila/released-mark";
import type { Doc, Shipment } from "@/lib/sila/types";
import { kgIn, plainText, unitIn, listIn } from "@/lib/i18n";
import { useT } from "@/components/i18n-provider";
import { uploadChosen, uploadTrouble, useFileById } from "@/lib/live/state";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { TermHelp } from "@/components/sila/explain";
import { useTariff } from "@/components/sila/tariff-codes";
import { DECLARATION_UI, DTS1_LAW, FILING_UNDONE_UI, GOODS_UI } from "@/lib/sila/broker-ui";
import { rowDoc, rowDocId } from "@/lib/sila/rows";
import { msg, renderBi } from "@/lib/sila/msg";

/** A document's file saved under what it is: "SF-26-01016 Commercial invoice INV-0412.pdf". */
const savedName = (s: Shipment, d: Doc) => {
  const ext = /\.[a-z0-9]{2,5}$/i.exec(d.file?.name ?? "")?.[0] ?? (d.file?.mime === "application/pdf" ? ".pdf" : "");
  return `${s.id} ${docOn(s, d.type).en} ${d.number}`.replace(/[\\/:*?"<>|]+/g, "-").trim() + ext;
};


function CopyBtn({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(plainText(value)).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 1200); }}
      className="shrink-0 rounded-md p-1 text-faint max-sm:-m-3 max-sm:p-[15px] hover:bg-surface-2 hover:text-fg" aria-label="copy">
      {done ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
    </button>
  );
}

/**
 * The declaration sheet: the data for the customs system, built from the checked documents, with the maker/checker steps. Sila
 * isn't connected to the customs system: the authorised signatory's approval is Sila's last step, and the broker keys the values
 * there and attaches the filing package. What the customs system gives back stays in the customs system.
 */

function Inner() {
  const params = useSearchParams(), id = params.get("id") ?? "";
  // a file finished long ago isn't in the state until asked for by its address
  const waiting = useFileById(id);
  // the whole tariff, for each line's rate and unit
  useTariff();
  const me = useMe();
  const { L, lang } = useT();
  const tx = useTx(), say = useSay();
  const [sign, setSign] = useState(false);
  const [filedNo, setFiledNo] = useState("");
  // the customs system's printout, when the broker takes the number from it: read here, kept on the file as the declaration
  const [printout, setPrintout] = useState<{ name: string; size: number; sha256: string; mime: string } | null>(null);
  const [readNote, setReadNote] = useState<"reading" | "read" | "none" | "failed" | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const fromPrintout = async (fs: File[]) => {
    if (!fs.length) return;
    setReadNote("reading"); setTrouble(null);
    // (why an upload failed, as every upload says it: state.ts uploadTrouble; a printout that uploaded and wasn't read
    // is the reader's to say)
    let up: Awaited<ReturnType<typeof uploadChosen>>["up"];
    try { up = (await uploadChosen(fs)).up; } catch (e) { setReadNote(null); setTrouble(uploadTrouble(fs, tx, e)); return; }
    try {
      setPrintout(up);
      const r = await api<{ number?: string }>("POST", "/api/reader/declaration", { sha256: up.sha256 });
      if (r.number) { setFiledNo(r.number); setReadNote("read"); } else setReadNote("none");
    } catch { setReadNote("failed"); }
  };

  if (!me) return null;
  const st = me.st;
  const whole = st.shipments.find((x) => x.id === id && x.broker === me.org.id);
  // (one a client asked it to take on is in its requests until it answers, as on the file)
  if (!whole && shipmentsAskedOf(st, me.org.id).some((x) => x.id === id)) return <AskedOfYou id={id} />;
  // (a file with several suppliers' goods: a declaration for each consignment, its sheet shown one at a time; QA CF-07)
  const cs = whole ? consignments(st, whole) : [], s = whole && (consignmentOf(st, whole, params.get("c") ?? undefined) ?? cs[0]);
  const one = cs.length > 1 ? s?.exporter : undefined;
  if (!s) return waiting ? null : <Card><Empty icon="drafts" title={say(DECLARATION_UI.fileNotFound)} action={<Link href="/broker/" className={btn.secondary}>{say(DECLARATION_UI.backToTheDesk)}</Link>} /></Card>;
  const imp = st.orgs[s.importer];
  // the goods the declaration states: the file's lines (of an invoice shipped in parts, the part this file carries)
  const inv = docOf(st, s, "INV"), shipped = shippedInvoice(st, s) ?? inv;
  const lines = inv?.lines?.length ? goodsLines(st, s) : [];
  const packed = packedLines(st, s, lines);
  // (each invoice line under the declaration's item it is declared in: the lines by code and origin, RL-05)
  const items = declItems(st, s, lines);
  const src = (r: SheetRow) => { const n = sheetSource(s, r, L); return n ? <span className="mt-0.5 block font-sans text-[12px] font-normal leading-snug text-faint">{n}</span> : null; };
  const history = (hs: string) => st.shipments.filter((o) => o.id !== s.id && o.importer === s.importer && o.checklist.some((i) => i.type === "INV" && rowDocId(i) && rowDoc(st, i)?.lines?.some((l) => l.hs === hs))).length;
  const n = (x: number) => fmtNum(x, lang);
  const header = sheetRows(st, s, me.org, { L, tx, lang });
  const est = sheetDuty(st, s);
  const valuation = dts1(st, s), boxes = itemBoxes(st, s);
  // (an EAEU line whose duty-free claim the certificate doesn't bear out says so beside its 0%, as the duty above does)
  const unmet = prefClaimUnmet(st, s);
  const prefWords = say(unmet ? GOODS_UI.preferenceUnmet : GOODS_UI.preference);
  const reportId = reportIdOf(s);
  const pkg = `/broker/package/?id=${s.id}`;
  // where the declaration stands, what holds the signing and what only flags, as this person reads it
  // (declaration-card.ts): the same for every brokerage
  // (the sheet's lines as its model has them, said once: declaration-page.ts declarationSheetPage, what the walks read)
  const sheet = declarationSheetPage(st, s, me.actor), line = (id: string) => sheet.find((x) => x.id === id)?.line;
  const c = (sheet.find((x) => x.id === "the declaration's steps")?.card as ReturnType<typeof declarationCard> | undefined) ?? declarationCard(st, s, me.actor), { toPrepare } = c.data;
  const status = say(line("the declaration's steps")) || undefined;

  // the steps, as the rules core lays them out (declaration-page.ts): approve and sign (Sila fills the sheet in: nothing
  // to prepare; the owner, 2 November), filing in the customs system from this sheet, recorded here with the customs system's number, and
  // the release; what each says is the model's, the page adds the buttons and the form
  // what is wrong with the number typed, said under it once something is typed (QA LB-16)
  const wrongNo = numberBlockers(s, filedNo), noOk = !refusals(wrongNo).length;
  const model = declarationSteps(st, s, me.actor), text = (k: string) => model.find((x) => x.key === k)?.text ?? [];
  const bodies: Record<string, React.ReactNode> = {
    sign: c.licensed
      ? <>{c.sign && <p className="text-muted">{say(c.sign.lead)}</p>}
        {/* the arrival comes with the transport document, from whoever books the carriage: until then, not approvable */}
        {c.sign && c.sign.held.length > 0 && <ul className="space-y-1.5 rounded-xl bg-warn-soft px-3 py-2.5 text-[12.5px] text-fg">{c.sign.held.map((x, i) => <li key={i}>{say(x)}</li>)}</ul>}
        {c.sign?.flagged.map((x, i) => <p key={i} className="text-[12.5px] text-warn">{say(x)}</p>)}
        {c.sign?.orderFirst && <p className="text-muted">{say(c.sign.orderFirst)}</p>}
        {/* (the one thing to do first; one column in the sheet's narrow side column, where two cut the package's label to three lines) */}
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
          {/* (from the sheet as Sila filled it in: past what only flags, once confirmed; signing prepares and approves) */}
          {declStage(s) === "not_ready"
            ? <GoAhead disabled={!!c.sign?.blocked} open={flags(toPrepare)} listed anyway={say(DECLARATION_UI.signItAnyway)} onGo={() => setSign(true)} className={cx(btn.primary, "w-full")}><PenLine className="size-4" />{say(DECLARATION_UI.approveAndSign)}</GoAhead>
            : <button disabled={!!c.sign?.blocked} onClick={() => setSign(true)} className={cx(btn.primary, "w-full")}><PenLine className="size-4" />{say(DECLARATION_UI.approveAndSign)}</button>}
          <Link href={pkg} className={cx(btn.secondary, "w-full")}><FileDown className="size-4" />{say(DECLARATION_UI.reviewTheFilingPackage)}</Link>
        </div></>
      // (without the licence: it passes the sheet to the brokerage's authorised signatories, who are told)
      : declStage(s) === "draft"
        ? <p className="text-muted">{say(c.unlicensed)}</p>
        : <><p className="text-muted">{say(c.unlicensed)}</p>
          <GoAhead open={flags(toPrepare)} listed anyway={say(DECLARATION_UI.sendItAnyway)} onGo={() => prepareDeclaration(me.actor, s.id, one)} className={cx(btn.primary, "w-full")}><FileCheck2 className="size-4" />{say(DECLARATION_UI.sendToALicensedBroker)}</GoAhead></>,
    file: <>
      {text("file").map((x, i) => <p key={i} className="text-muted">{say(x)}</p>)}
      <Link href={pkg} className={cx(btn.secondary, "w-full")}><FileDown className="size-4" />{say(DECLARATION_UI.openTheFilingPackage)}</Link>
      <form onSubmit={(e) => { e.preventDefault(); if (noOk) recordFiled(me.actor, s.id, filedNo.trim(), printout ?? undefined, one); }} className="mt-3 space-y-2 border-t border-line pt-3">
        <label htmlFor="filed-no" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.temporaryDeclarationNumberInThe)}</label>
        <input id="filed-no" value={filedNo} onChange={(e) => setFiledNo(e.target.value)} autoComplete="off" spellCheck={false} aria-describedby="filed-no-why" className={cx(field, "ltr font-mono")} />
        {filedNo.trim() && wrongNo.map((x) => <p key={x.code} id="filed-no-why" className="text-[12px] text-warn">{say(x.reason)}</p>)}
        {LIVE && <>
          <label className="flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-accent-text">
            <FileUp className="size-4" />{printout ? say(printoutWords(printout.name)) : say(DECLARATION_UI.orTakeItFromThe)}
            <input type="file" accept=".pdf,image/*" multiple className="hidden" onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ""; void fromPrintout(fs); }} />
          </label>
          {trouble && <p role="alert" className="text-[12px] text-bad">{trouble}</p>}
          {readNote && <p className={cx("text-[12px]", readNote === "read" ? "text-muted" : readNote === "reading" ? "text-faint" : "text-warn")}>{
            readNote === "reading" ? say(DECLARATION_UI.readingThePrintout)
            : readNote === "read" ? say(DECLARATION_UI.readFromThePrintoutCheck)
            : readNote === "none" ? say(DECLARATION_UI.silaCouldnTFindThe)
            : say(DECLARATION_UI.silaCouldnTReadThePrintout)}</p>}
        </>}
        <button disabled={!noOk} className={cx(btn.primary, "w-full")}><Check className="size-4" />{say(DECLARATION_UI.recordAsFiled)}</button>
      </form>
    </>,
    release: canRecordRelease(st, me.actor, s) || canRecordEarlyRelease(st, me.actor, s) ? <MarkReleasedButton s={s} me={me} className={cx(btn.primary, "w-full")} />
      : text("release").length ? <>{text("release").map((x, i) => <p key={i} className="text-muted">{say(x)}</p>)}</> : undefined,
  };

  const passing = govChecks(s).filter((c) => c.state === "pass");
  const pw = c.package;
  const check = (c: (typeof passing)[number]) => <li key={c.key} className="flex items-center gap-1.5"><CircleCheck className="size-3.5 shrink-0 text-ok" /><span className="text-fg">{L(c.label)}</span></li>;
  // a check to note, with what it found under its name (declaration-card.ts)
  const note = (n: (typeof c.notes)[number]) => <li key={n.key} className="flex items-start gap-1.5">{n.state === "fail" ? <CircleX className="mt-0.5 size-3.5 shrink-0 text-bad" /> : <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warn" />}<span className="min-w-0"><span className={cx("block", n.state === "fail" ? "text-bad" : "text-fg")}>{L(n.label)}</span>{L(n.found) && <span className={cx("mt-0.5 block leading-relaxed", n.state === "fail" ? "text-bad" : "text-warn")}>{L(n.found)}</span>}</span></li>;
  return (
    <>
      <div className="rise mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-1 text-[13px] text-muted">{say(DECLARATION_UI.shipmentFile)} <span className="ltr font-mono text-[12.5px]">{s.id}</span></div>
            <h1 className="title text-[22px] text-fg sm:text-[26px]">{say(DECLARATION_UI.declarationSheet)}</h1>
            <div className="mt-1.5 text-[14px]">{L(s.goods)} · <OrgLine org={imp} /></div>
            <div className="mt-1"><RouteLine s={s} /></div>
            {cs.length > 1 && <div className="mt-3 max-w-2xl">
              <p className="text-[13px] text-muted">{say(renderBi(msg("declaration.consignments")))}</p>
              <nav className="mt-2 flex flex-wrap gap-2">{cs.map((x, k) => <Link key={x.exporter} href={`/broker/declaration/?id=${x.id}&c=${x.exporter}`} aria-current={x.exporter === s.exporter ? "page" : undefined}
                className={cx(x.exporter === s.exporter ? btn.secondary : btn.ghost, "text-[13px]")}>{say(renderBi(msg("declaration.consignment", { n: { code: String(k + 1) }, of: { code: String(cs.length) }, org: { org: x.exporter } }), { st }))}</Link>)}</nav>
            </div>}
          </div>
          <HasOwnBack /><Link href={`/broker/file/?id=${s.id}`} className={btn.ghost}><ArrowLeft className="size-4" />{say(DECLARATION_UI.backToTheFile)}</Link>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:grid-rows-[auto_1fr]">
        {/* the steps come first on a phone: where the declaration stands and the one thing to do now */}
        <div className="xl:col-start-2 xl:row-start-1">
          <StepList title={say(DECLARATION_UI.steps)} status={status}
            steps={model.map((x) => ({ name: say(x.name), done: say(x.done), hint: x.hint && say(x.hint), meta: <MetaLine m={x.meta} />, body: bodies[x.key], state: x.state }))} />
          {/* what customs decided after the filing, as the customs system shows it: recorded by choice */}
          {declStage(s) === "filed" && afterFilingOn() && <Card className="mt-6"><CardHeader title={say(DECLARATION_UI.afterTheFiling)} /><div className="px-5 py-4"><AfterFiling s={s} me={me} /></div></Card>}
          {/* the filing came to nothing: customs refused it, it was withdrawn, or the release was refused (QA WL-03) */}
          {declStage(s) === "filed" && canUndoFiling(me.st, me.actor, s) && <Card className="mt-6"><CardHeader title={say(FILING_UNDONE_UI.title)} /><div className="px-5 py-4"><FilingUndone s={s} me={me} /></div></Card>}
          <EndingCard s={s} me={me} className="mt-6" />
        </div>

        <div className="min-w-0 space-y-6 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          {toPrepare.length > 0 && (
            <Card className="border-warn/30">
              <CardHeader title={say(DECLARATION_UI.stillOpen)} count={toPrepare.length}
                sub={say(line("still open"))}
                action={<TriangleAlert className="size-5 text-warn" />} />
              <ul className="divide-y divide-line text-[12.5px]">
                {toPrepare.map((x, i) => <li key={i} className={cx("px-5 py-2.5", x.code === "check_fails" && "text-bad")}>{say(x.reason)}</li>)}
              </ul>
            </Card>
          )}

          {/* goods with no sale: the broker chooses the valuation method, графа 43 (WL-10) */}
          {s.payment === "ncv" && canChooseValuationMethod(s, me.actor) && (
            <Card>
              <CardHeader title={say(DECLARATION_UI.valuationMethod)} sub={say(DECLARATION_UI.noSaleNoMethod1)} />
              <div className="px-5 py-4">
                <Select aria-label={say(DECLARATION_UI.valuationMethod)} className={field} value={chosenMethod(s) ?? ""} onChange={(e) => chooseValuationMethod(me.actor, s.id, Number(e.target.value) as ValuationMethod, one)}>
                  {chosenMethod(s) === undefined && <option value="" disabled>{say(DECLARATION_UI.noMethodYet)}</option>}
                  {([2, 3, 4, 5, 6] as const).map((m) => <option key={m} value={m}>{m} · {L(VALUATION_METHODS[m])}</option>)}
                </Select>
              </div>
            </Card>
          )}

          <DeclarationBoxes st={me.st} actor={me.actor} s={s} consignor={one} />

          <Card>
            <CardHeader title={say(DECLARATION_UI.valuesForTheCustomsSystem)} sub={say(DECLARATION_UI.groupedAsOnTheCustoms)} />
            <dl className="divide-y divide-line text-[13px]">
              {header.map((h, i) => (<div key={i}>
                {h.group !== header[i - 1]?.group && <div className="bg-surface-2/60 px-5 py-1.5 text-[12px] font-semibold text-muted">{L(SHEET_GROUPS[h.group])}</div>}
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-5 py-2.5 sm:grid-cols-[13rem_minmax(0,1fr)_auto]">
                  <dt className="col-span-2 text-[12px] text-muted sm:col-span-1 sm:text-[13px]">{h.k}</dt>
                  <dd className="min-w-0"><span className={cx("block break-words font-medium", h.id && h.v !== "—" && "ltr text-start font-mono text-[12.5px]")}>{h.v}</span>{src(h)}</dd>
                  <CopyBtn value={h.v} />
                </div>
              </div>))}
            </dl>
          </Card>

          {/* the declaration of customs value by the first method, by item, in roubles (DT-09) */}
          {valuation && (
            <Card>
              <CardHeader title={say(DECLARATION_UI.dts1)} sub={<>{say(DECLARATION_UI.dts1Sub)} <Cites cs={DTS1_LAW} /></>} />
              <div className="overflow-x-auto">
                {/* (the boxes down, the items across, as the form ДТС-1 itself has them: nine columns across the sheet's
                    narrow column hid the customs value behind a scroll) */}
                <table className="w-full text-[12.5px]">
                  <thead className="border-b border-line text-[11.5px] text-muted">
                    <tr>
                      <th className="sticky start-0 bg-surface-solid px-3 py-2 text-start font-medium">{say(DECLARATION_UI.dts1Columns[0])}</th>
                      {valuation.map((x) => <th key={x.no} className="ltr whitespace-nowrap px-3 py-2 text-end font-mono font-medium">{x.no} · {x.hs}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {([
                      (x) => x.price.currency ? fmtMoney(x.price.amount ?? 0, x.price.currency, lang) : "—",
                      (x) => fmtHome(x.box12, lang), (x) => fmtHome(x.box17, lang), (x) => fmtHome(x.box19, lang), (x) => fmtHome(x.box24, lang),
                      (x) => fmtHome(x.box25.rub, lang), (x) => x.box25.usd !== undefined ? fmtMoney(x.box25.usd, "USD", lang) : "—",
                    ] as ((x: NonNullable<typeof valuation>[number]) => string)[]).map((cell, i) => (
                      <tr key={i} className={cx(i === 5 && "font-semibold")}>
                        <td className="sticky start-0 bg-surface-solid px-3 py-2 text-muted">{say(DECLARATION_UI.dts1Columns[i + 2])}</td>
                        {valuation.map((x) => <td key={x.no} className="ltr whitespace-nowrap px-3 py-2 text-end font-mono">{cell(x)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* the items' own boxes, each from the file's one reading of its fact (DT-06) */}
          {boxes.length > 0 && (
            <Card>
              <CardHeader title={say(DECLARATION_UI.itemBoxes)} sub={say(DECLARATION_UI.itemBoxesSub)} />
              <div className="overflow-x-auto">
                <table className="w-full text-[12.5px]">
                  <thead className="border-b border-line text-[11.5px] text-muted">
                    <tr>
                      <th className="sticky start-0 bg-surface-solid px-3 py-2 text-start font-medium">{say(DECLARATION_UI.itemBoxesColumns[0])}</th>
                      {boxes.map((x) => <th key={x.no} className="ltr whitespace-nowrap px-3 py-2 text-end font-mono font-medium">{x.no} · {x.hs}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {([
                      [2, (x) => x.box36 ?? "—"], [3, (x) => x.box37 ?? "—"],
                      [4, (x) => x.box45 !== undefined ? fmtHome(x.box45, lang) : "—"], [5, (x) => x.box46 !== undefined ? fmtMoney(x.box46, "USD", lang) : "—"],
                      [6, (x) => box47Of(x.box47, "2010") !== undefined ? fmtHome(box47Of(x.box47, "2010")!, lang) : "—"], [7, (x) => box47Of(x.box47, "5010") !== undefined ? fmtHome(box47Of(x.box47, "5010")!, lang) : "—"],
                      ...(boxes.some((x) => box47Of(x.box47, "excise") !== undefined) ? [[8, (x: (typeof boxes)[number]) => box47Of(x.box47, "excise") !== undefined ? fmtHome(box47Of(x.box47, "excise")!, lang) : "—"] as const] : []),
                      ...(boxes.some((x) => box47Of(x.box47, "2050") !== undefined) ? [[9, (x: (typeof boxes)[number]) => box47Of(x.box47, "2050") !== undefined ? fmtHome(box47Of(x.box47, "2050")!, lang) : "—"] as const] : []),
                    ] as (readonly [number, (x: (typeof boxes)[number]) => string])[]).map(([col, cell]) => (
                      <tr key={col}>
                        <td className="sticky start-0 bg-surface-solid px-3 py-2 text-muted">{say(DECLARATION_UI.itemBoxesColumns[col])}</td>
                        {boxes.map((x) => <td key={x.no} className="ltr whitespace-nowrap px-3 py-2 text-end font-mono">{cell(x)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6 xl:col-start-2 xl:row-start-2">
          <Card>
            <CardHeader title={<span className="inline-flex items-center gap-1">{say(DECLARATION_UI.filingPackage)}<TermHelp term="filingPackage" /></span>} sub={say(line("the filing package"))} />
            {/* (the report's number above what it found: beside it, it squeezed the findings into a column a word wide) */}
            <div className="space-y-2 px-5 py-4">
              <div className="ltr font-mono text-[11px] text-muted">{reportId}</div>
              {/* what needs attention is listed; the checks that passed open on demand */}
              <div className="min-w-0 space-y-1.5 text-[12px]">
                {c.notes.length > 0 && <ul className="space-y-1.5">{c.notes.map(note)}</ul>}
                {passing.length > 0 && <More show={say(pw.passed)} hide={say(DECLARATION_UI.hide)}><ul className="space-y-1.5">{passing.map(check)}</ul></More>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3"><Link href={pkg} className={btn.secondary}><FileDown className="size-4" />{say(DECLARATION_UI.openTheFilingPackage)}</Link><WcoDownload s={s} st={st} /></div>
            {/* the customs system takes each document in its own place: the originals one by one, named for what they are */}
            <details id="one-by-one" className="border-t border-line">
              <summary className="cursor-pointer px-5 py-3 text-[13px] font-medium text-accent-text">{say(pw.each)}</summary>
              <ul className="divide-y divide-line border-t border-line text-[12.5px]">
                {attachOnItsOwn(st, s).map(({ doc: x, save }) => (
                  <li key={x.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <div className="min-w-0"><div className="font-medium">{L(docNamed(s, x))}</div><div className="text-muted"><span className="ltr font-mono">{x.number}</span>{x.date && <> · {fmtDate(x.date, lang)}</>}</div></div>
                    {!save ? <Link href={pkg} className="shrink-0 text-[12px] text-accent-text">{say(pw.inPackage)}</Link>
                      : LIVE && save.sha256 && <SaveFile sha256={save.sha256} name={savedName(s, x)} label={say(pw.save(x))} />}
                  </li>
                ))}
              </ul>
            </details>
          </Card>
        </div>
      </div>
      <Card className="mt-6">
        <CardHeader title={say(DECLARATION_UI.items)} count={items.length} sub={say(DECLARATION_UI.hsCodesFromTheGoods)} />
        {lines.length > 0 && (
          // on a phone, each line as a short block with the values to copy; the full table from md
          <ul className="divide-y divide-line text-[12.5px] md:hidden">
            {lines.map((l, i) => {
              const plLine = packed.lines[i];
              const e = est.each[i];
              const tq = tariffQty(l, plLine);
              const kw = lineOf(l.hs);
              return (
                <li key={i} className="space-y-1.5 px-5 py-3">
                  <div className="flex items-start justify-between gap-2"><span className="font-medium"><span className="text-faint">{itemOfLine(items, i)}. </span>{L(box31(l))}</span><CopyBtn value={L(box31(l))} /></div>
                  {kw && <div className="text-[12px] text-muted">{say(DECLARATION_UI.tnvedLine)}: {L(tnvedHint(l)!)}</div>}
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">{say(DECLARATION_UI.hsCode)} · {L(COUNTRY[l.origin] ?? { en: l.origin })}</span><span className="flex items-center gap-1"><span className={cx("ltr font-mono", !isTariffCode(l.hs) && "text-bad")}>{l.hs}</span><CopyBtn value={l.hs} /></span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">{say(DECLARATION_UI.packagesTariffQuantity)}</span><span className="flex items-center gap-1 tabular-nums">{packagesIn(plLine.packages, plLine.kind, lang)} · {tq && tq.unit.en !== "kg" ? `${n(tq.qty)} ${L(tariffUnitWord(tq.qty, tq.unit))}` : "—"}{tq && tq.unit.en !== "kg" && <CopyBtn value={String(tq.qty)} />}</span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">{say(DECLARATION_UI.quantityNetGross)}</span><span className="tabular-nums">{n(l.qty)} {unitIn(l.unit, lang)} · {n(plLine.netKg)} · {kgIn(n(plLine.grossKg), lang)}</span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">{say(DECLARATION_UI.value)} ({inv?.currency})</span><span className="flex items-center gap-1 tabular-nums">{n(l.value)}<CopyBtn value={String(l.value)} /></span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">{say(DECLARATION_UI.rateDutyEst)}</span><span className={cx("tabular-nums", (dutyUnsure(e) || (!!e.pref && unmet)) && "text-warn")}>{`${dutyRateText(e, lang)}${e.pref ? ` · ${prefWords}` : ""}`} · {fmtHome(e.rub + e.adRub, lang)}</span></div>
                </li>
              );
            })}
            <li className="flex items-center justify-between gap-2 px-5 py-3 font-semibold"><span>{say(DECLARATION_UI.total)}</span><span className="tabular-nums">{fmtMoney(shipped?.total ?? 0, inv?.currency, lang)} · {fmtHome(est.rub + est.adRub, lang)}</span></li>
          </ul>
        )}
        {lines.length === 0 ? <p className="px-5 py-4 text-[12.5px] text-muted">{say(DECLARATION_UI.waitingForTheInvoice)}</p> : (
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1000px] text-[12.5px]">
              <thead className="border-b border-line text-faint"><tr>
                {["#", say(DECLARATION_UI.description), say(DECLARATION_UI.hsCode), say(DECLARATION_UI.origin), say(DECLARATION_UI.packages), say(DECLARATION_UI.quantity), say(DECLARATION_UI.netKg), say(DECLARATION_UI.grossKg), `${say(DECLARATION_UI.value)} (${inv?.currency})`, say(dutyEstWords())].map((h, i) => <th key={i} className={cx("subhead px-3 py-3 font-medium", i >= 4 ? "text-end" : "text-start")}>{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-line">
                {lines.map((l, i) => {
                  const used = history(l.hs);
                  const plLine = packed.lines[i];
                  const tq = tariffQty(l, plLine);
                  const kw = lineOf(l.hs);
                  return (
                    <tr key={i}>
                      <td className="px-3 py-3 text-faint">{itemOfLine(items, i)}</td>
                      <td className="min-w-[200px] px-3 py-3"><div className="flex items-center gap-1.5"><span className="min-w-0">{L(box31(l))}</span><CopyBtn value={L(box31(l))} /></div>{kw && <div className="mt-0.5 text-[12px] text-muted">{say(DECLARATION_UI.tnvedLine)}: {L(tnvedHint(l)!)}</div>}</td>
                      <td className="px-3 py-3"><div className="flex items-center gap-1"><span className={cx("ltr font-mono", !isTariffCode(l.hs) && "text-bad")}>{l.hs}</span><CopyBtn value={l.hs} /></div>{used > 0 && <div className="text-[12px] text-ok">{say(usedBeforeWords(used))}</div>}</td>
                      <td className="px-3 py-3">{L(COUNTRY[l.origin] ?? { en: l.origin })}</td>
                      <td className="px-3 py-3 text-end tabular-nums">{packagesIn(plLine.packages, plLine.kind, lang)}</td>
                      {/* the quantity in the tariff's supplementary unit under it, where the code has one other than the net
                          weight and it differs (box 41), as the filing package says it; manual run 01 */}
                      <td className="px-3 py-3 text-end tabular-nums">{n(l.qty)} {unitIn(l.unit, lang)}{tq && tq.unit.en !== "kg" && tq.qty !== l.qty && <div className="mt-0.5 flex items-center justify-end gap-1 text-muted">= {n(tq.qty)} {L(tariffUnitWord(tq.qty, tq.unit))}<CopyBtn value={String(tq.qty)} /></div>}</td>
                      <td className="px-3 py-3 text-end tabular-nums">{n(plLine.netKg)}</td>
                      <td className="px-3 py-3 text-end tabular-nums">{n(plLine.grossKg)}</td>
                      <td className="px-3 py-3 text-end tabular-nums"><div className="flex items-center justify-end gap-1">{n(l.value)}<CopyBtn value={String(l.value)} /></div></td>
                      {/* the duty, its rate under it: one column, so the table fits a laptop's width; manual run 01 */}
                      <td className="min-w-[170px] px-3 py-3 text-end tabular-nums"><div>{fmtHomeNum(est.each[i].rub + est.each[i].adRub, lang)}</div><div className={cx("mt-0.5 text-[12px] text-muted", (dutyUnsure(est.each[i]) || (!!est.each[i].pref && unmet)) && "text-warn")}>{`${dutyRateText(est.each[i], lang)}${est.each[i].antiDumping ? ` + ${fmtPct(est.each[i].antiDumping!.rate, lang)}` : ""}${est.each[i].pref ? ` · ${prefWords}` : ""}`}</div></td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-line-strong font-semibold"><tr>
                <td className="px-3 py-3" colSpan={4}>{say(DECLARATION_UI.total)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{n(packed.total.packages)}</td>
                <td />
                <td className="px-3 py-3 text-end tabular-nums">{n(packed.total.netKg)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{n(packed.total.grossKg)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{n(shipped?.total ?? 0)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{fmtHomeNum(est.rub + est.adRub, lang)}</td>
              </tr></tfoot>
            </table>
          </div>
        )}
      </Card>
      <SignDrawer open={sign} onClose={() => setSign(false)} tone="broker" act={() => signedAct("approveDeclaration", s.id, one)} title={say(approveTitle(s))}
        fields={[{ label: say(DECLARATION_UI.file), value: s.id, mono: true }, { label: say(DECLARATION_UI.importer), value: L(imp.name) }, { label: say(DECLARATION_UI.lines), value: String(lines.length) }, { label: say(DECLARATION_UI.hsCodes), value: listIn([...new Set(lines.map((l) => l.hs))], "en", { and: false }), mono: true }, { label: say(DECLARATION_UI.invoiceTotal), value: fmtMoney(shipped?.total ?? 0, inv?.currency, lang) }]}
        confirmLabel={say(DECLARATION_UI.approveDeclaration)} onSigned={(a) => void (async () => { if (declStage(s) === "not_ready") await prepareDeclaration(me.actor, s.id, one); await runSigned(me.actor, a); })()} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
