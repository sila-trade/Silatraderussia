"use client";
import { Minus, Plus } from "lucide-react";
import { SEA_BILL_FIELDS } from "@/lib/sila/mode-words";
import { EBL_RULEBOOK_VERSION } from "@/lib/sila/parties";
import { fmtDate, fmtNum, homeDay } from "@/lib/format";
import { COUNTRY, DOC, POSTS, sellerCarries } from "@/lib/sila/catalog";
import { blDraft, containerSlip, creditBank } from "@/lib/sila/engine";
import type { BlForm, BlKind, Shipment, State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, field, label, Select } from "../ui";
import { useSay } from "./bits";
import { billVersionWords, eblClauseWords, freightByTermsWords, originalsWords, packagesWords, shipperOrderPath, shipperOrderWords } from "@/lib/sila/bl-words";
import { PortPicker } from "./place-picker";
import { onDay } from "./sailing";
import { BILL_UI } from "@/lib/sila/bill-ui";
import { HOME } from "@/lib/sila/home";
import { billIssuedOnce } from "@/lib/sila/bills";
import { docIn } from "@/lib/sila/rows";

// the originals issued, in words as a bill states them

/** The bill of lading as it will be issued: the paper the issuer, the shipper and later the holder see. */
export function BlPaper({ f, st, kind, className }: { f: BlForm; st: State; kind?: BlKind; className?: string }) {
  const { L, lang } = useT();
  const say = useSay();
  const n = (x: number) => fmtNum(x, lang);
  const org = (id: string) => st.orgs[id];
  const party = (id: string, order = false) => {
    const o = org(id);
    if (!o) return "—";
    const country = COUNTRY[o.country] ? L(COUNTRY[o.country]) : "";
    const city = o.city?.en ? L(o.city) : "";
    return `${order ? say(BILL_UI.toTheOrderOf) : ""}${L(o.name)}${city ? `, ${city}` : ""}${country && !city.includes(country) ? `, ${country}` : ""}`;
  };
  const k = kind ?? f.kind ?? "ebl";
  const title = k === "swb" ? say(DOC.SWB.name) : f.house ? say(DOC.HBL.name) : say(DOC.BL.name);
  const box = (head: string, body: React.ReactNode, wide = false) => (
    <div className={cx("border-line-strong px-3 py-2", wide && "col-span-2")}><div className="text-[10.5px] font-medium text-muted">{head}</div><div className="mt-0.5 text-[12px] leading-snug text-fg">{body}</div></div>
  );
  const pkgs = f.goods.reduce((a, g) => a + (Number(g.packages) || 0), 0), gross = f.goods.reduce((a, g) => a + (Number(g.grossKg) || 0), 0);
  return (
    <div className={cx("overflow-hidden rounded-xl border border-line-strong bg-white text-fg shadow-[0_10px_30px_-20px_rgb(6_18_42/0.4)]", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-line-strong px-3 py-3">
        <div>
          <div className="text-[15px] font-semibold">{title}</div>
          {/* the bill names its carrier and is signed as carrier: the line's own, or a forwarder's house bill issued as carrier (UCP 600 Art. 14(l), 20(a)(i)) */}
          <div className="text-[12px] text-muted">{L(org(f.issuer)?.name ?? { en: "", ar: "" })}{say(BILL_UI.asCarrier)}</div>
        </div>
        <div className="text-end"><div className="text-[10.5px] text-muted">{say(BILL_UI.number)}</div><div className="ltr font-mono text-[12.5px] font-semibold">{f.number}</div>{f.version > 1 && <div className="text-[10.5px] text-muted">{say(billVersionWords(f.version))}</div>}</div>
      </div>
      <div className="grid grid-cols-2 divide-x divide-y divide-line-strong border-b border-line-strong rtl:divide-x-reverse [&>*]:border-line-strong">
        {box(say(BILL_UI.shipper), party(f.shipper), true)}
        {box(say(BILL_UI.consignee), party(f.consignee, f.toOrder && k !== "swb"), true)}
        {box(say(BILL_UI.notifyParty), party(f.notify), true)}
        {box(say(SEA_BILL_FIELDS.vesselAndVoyage), <span className="ltr">{[f.vessel, f.voyage].filter(Boolean).join(" · ") || "—"}</span>)}
        {box(say(BILL_UI.shippedOnBoard), f.onBoard ? fmtDate(f.onBoard, lang) : "—")}
        {box(say(BILL_UI.expectedArrival), f.eta ? fmtDate(f.eta, lang) : "—")}
        {box(say(SEA_BILL_FIELDS.portOfLoading), f.pol || "—")}
        {box(say(SEA_BILL_FIELDS.portOfDischarge), POSTS[f.pod] ? `${L(POSTS[f.pod].name)}, ${L(COUNTRY[HOME.country])}` : f.pod)}
      </div>
      <div className="border-b border-line-strong px-3 py-2">
        <div className="text-[10.5px] font-medium text-muted">{say(BILL_UI.containersAndSeals)}</div>
        <div className="ltr mt-0.5 text-start font-mono text-[12px]">{f.containers.length ? f.containers.map((c) => `${c.no} / ${c.seal}`).join(" · ") : <span className="font-sans text-[12px] text-muted">{f.shared ? say(BILL_UI.partOfASharedContainer) : say(BILL_UI.notStatedYet)}</span>}</div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-[12px]">
          <thead className="border-b border-line-strong text-[10.5px] text-muted"><tr><th className="px-3 py-1.5 text-start font-medium">{say(BILL_UI.marks)}</th><th className="px-3 py-1.5 text-start font-medium">{say(BILL_UI.packagesAndGoods)}</th><th className="px-3 py-1.5 text-end font-medium">{say(BILL_UI.grossKg)}</th><th className="px-3 py-1.5 text-end font-medium">m³</th></tr></thead>
          <tbody className="divide-y divide-line">
            {f.goods.map((g, i) => (
              <tr key={i}>
                <td className="px-3 py-1.5 align-top text-muted">{i === 0 ? f.marks : ""}</td>
                <td className="px-3 py-1.5 align-top">{n(Number(g.packages) || 0)} {g.kind} · {g.desc}{g.hs ? <span className="ltr text-muted"> · HS {g.hs}</span> : null}</td>
                <td className="px-3 py-1.5 text-end align-top tabular-nums">{n(Number(g.grossKg) || 0)}</td>
                {/* (a volume not declared is left blank, as the DCSA record leaves it out: never a measurement of 0) */}
                <td className="px-3 py-1.5 text-end align-top tabular-nums">{Number(g.cbm) > 0 ? n(Number(g.cbm)) : ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line-strong font-semibold"><tr><td className="px-3 py-1.5" /><td className="px-3 py-1.5">{say(packagesWords(pkgs))}</td><td className="px-3 py-1.5 text-end tabular-nums">{n(gross)}</td><td /></tr></tfoot>
        </table>
      </div>
      <div className="grid grid-cols-2 divide-x divide-line-strong border-t border-line-strong rtl:divide-x-reverse">
        {box(say(BILL_UI.freight), f.freight === "prepaid" ? say(BILL_UI.prepaid) : say(BILL_UI.collect))}
        {box(say(BILL_UI.originals), k === "ebl" ? say(BILL_UI.oneElectronicOriginalHeldIn) : k === "swb" ? say(BILL_UI.noneNonNegotiable) : f.originals ? say(originalsWords(f.originals)) : "—")}
      </div>
      <div className="border-t border-line-strong px-3 py-2 text-[10.5px] leading-relaxed text-muted">
        {k === "ebl" ? say(eblClauseWords(EBL_RULEBOOK_VERSION))
          : k === "swb" ? say(BILL_UI.nonNegotiableGoodsAreDelivered)
          : say(BILL_UI.shippedOnBoardInApparent)}
      </div>
    </div>
  );
}

/** The issuer's form: pre-filled from the file; the issuer adds the vessel, containers and seals and checks the rest. */
export function BlFields({ f, set, s, st, readOnly, titleFixed }: { f: BlForm; set: (p: Partial<BlForm>) => void; s: Shipment; st: State; readOnly?: boolean; titleFixed?: boolean }) {
  const { L } = useT();
  const say = useSay();
  // the issuer says whether the goods have containers of their own or share one: never assumed from a gap
  const shared = f.shared === true;
  const parties = [s.importer, ...(s.broker ? [s.broker] : [])];
  const sec = (title: string, children: React.ReactNode) => (
    <section className="border-t border-line pt-4 first:border-t-0 first:pt-0"><h3 className="mb-3 text-[14px] font-semibold">{title}</h3>{children}</section>
  );
  const inp = (id: string, lab: string, value: string, on: (v: string) => void, opts: { ltr?: boolean; type?: string; disabled?: boolean } = {}) => (
    <div><label className={label} htmlFor={id}>{lab}</label><input id={id} type={opts.type} disabled={readOnly || opts.disabled} value={value} onChange={(e) => on(e.target.value)} className={cx(field, opts.ltr && "ltr")} /></div>
  );
  const place = { CY: say(BILL_UI.containerYard), CFS: say(BILL_UI.freightStation), SD: say(BILL_UI.storeDoor) };
  const goods = (i: number, p: Partial<BlForm["goods"][number]>) => set({ goods: f.goods.map((g, j) => (j === i ? { ...g, ...p } : g)) });
  // the bill may be made out to the importer, to the shipper's own order (not a sea waybill), or under a credit or a
  // collection to the order of the bank it goes through, as the parties instructed
  const bank = creditBank(st, s);
  const consignees = [s.importer, ...(s.billKind !== "swb" ? [s.exporter] : []), ...(bank ? [bank] : [])];
  // the shipper's invoice (and its packing list, where the invoice doesn't stand for one) came in after the draft was
  // started: their lines, on request
  const fromDocs = readOnly ? [] : blDraft(st, s, f.issuer).goods.filter((g) => g.packages > 0);
  const listed = s.checklist.some((i) => i.type === "PL" && docIn(i));
  const blank = f.goods.every((g) => !g.packages && !g.grossKg);
  return (
    <fieldset disabled={readOnly} className="space-y-5">
      {sec(say(BILL_UI.parties), (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><span className={label}>{say(BILL_UI.shipper)}</span><div className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-[13.5px]">{L(st.orgs[f.shipper]?.name ?? { en: "", ar: "" })}</div></div>
          <div><label className={label} htmlFor="bl-consignee">{say(BILL_UI.consignee)}</label>
            {titleFixed
              // (an amendment keeps the consignee as issued: shown fixed, as the shipper is)
              ? <div id="bl-consignee" className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-[13.5px]">{L(st.orgs[f.consignee]?.name ?? { en: "", ar: "" })}</div>
              : <Select id="bl-consignee" value={f.consignee} onChange={(e) => set({ consignee: e.target.value, ...(e.target.value === s.exporter ? { toOrder: true } : {}) })} className={field}>{consignees.map((id) => <option key={id} value={id}>{id === s.exporter ? say(shipperOrderWords(st.orgs[id].short)) : L(st.orgs[id].name)}{id === bank ? (s.payment === "lc" ? say(BILL_UI.theCreditSBank) : say(BILL_UI.theCollectingBank)) : ""}</option>)}</Select>}
            {f.consignee === s.exporter ? <p className="mt-2 text-[12.5px] text-muted">{say(shipperOrderPath(s))}</p>
              : <label className="mt-2 flex items-center gap-2 text-[12.5px] text-muted"><input type="checkbox" disabled={titleFixed} checked={f.toOrder} onChange={(e) => set({ toOrder: e.target.checked })} className="size-4 accent-sea-500" />{say(BILL_UI.toTheOrderOfThe)}</label>}
            {/* (an amendment of an issued bill keeps its consignee and form: title passes as issued) */}
            {titleFixed && <p className="mt-1 text-[12px] text-muted">{say(BILL_UI.asIssuedAnAmendmentKeeps)}</p>}
            {f.consignee === bank && s.payment === "cad" && <p className="mt-1 text-[12px] text-muted">{say(BILL_UI.consignTheGoodsToThe)}</p>}
          </div>
          <div><label className={label} htmlFor="bl-notify">{say(BILL_UI.notifyParty)}</label>
            <Select id="bl-notify" value={f.notify} onChange={(e) => set({ notify: e.target.value })} className={field}>{parties.map((id) => <option key={id} value={id}>{L(st.orgs[id].name)}</option>)}</Select></div>
        </div>
      ))}
      {sec(say(BILL_UI.bookingAndTerms), (
        <div className="grid gap-3 sm:grid-cols-2">
          {inp("bl-booking", say(BILL_UI.bookingReference), f.booking ?? "", (v) => set({ booking: v.toUpperCase() }), { ltr: true })}
          {/* (a row of their own, so "Container yard" shows whole) */}
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <div><label className={label} htmlFor="bl-receipt">{say(BILL_UI.takenAt)}</label>
              <Select id="bl-receipt" value={f.receipt ?? "CY"} onChange={(e) => set({ receipt: e.target.value as BlForm["receipt"] })} className={field}>{(["CY", "CFS", "SD"] as const).map((k) => <option key={k} value={k}>{place[k]}</option>)}</Select></div>
            <div><label className={label} htmlFor="bl-delivery">{say(BILL_UI.handedOverAt)}</label>
              <Select id="bl-delivery" value={f.delivery ?? "CY"} onChange={(e) => set({ delivery: e.target.value as BlForm["delivery"] })} className={field}>{(["CY", "CFS", "SD"] as const).map((k) => <option key={k} value={k}>{place[k]}</option>)}</Select></div>
          </div>
          <div className="sm:col-span-2"><label className={label} htmlFor="bl-terms">{say(BILL_UI.termsAndConditionsAsPrinted)}</label>
            <textarea id="bl-terms" rows={3} disabled={readOnly} value={f.terms ?? ""} onChange={(e) => set({ terms: e.target.value })} className={field} /></div>
        </div>
      ))}
      {sec(say(BILL_UI.transport), (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2 sm:max-w-[50%] sm:pe-1.5">{inp("bl-number", (f.kind ?? s.billKind) === "swb" ? say(BILL_UI.seaWaybillNumber) : say(BILL_UI.billOfLadingNumber), f.number, (v) => set({ number: v.toUpperCase().replace(/\s+/g, "") }), { ltr: true, disabled: billIssuedOnce(s) })}</div>
          {inp("bl-vessel", say(SEA_BILL_FIELDS.vessel), f.vessel, (v) => set({ vessel: v }))}
          {inp("bl-voyage", say(SEA_BILL_FIELDS.voyage), f.voyage, (v) => set({ voyage: v.toUpperCase() }), { ltr: true })}
          {readOnly ? inp("bl-pol", say(SEA_BILL_FIELDS.portOfLoading), f.pol, () => {})
            : <PortPicker id="bl-pol" label={say(SEA_BILL_FIELDS.portOfLoading)} mode="sea" from={s.origin.from ?? s.origin.country} also={s.origin.country} code={f.polCode} name={f.pol}
              onChange={(p) => set({ pol: p?.name ?? "", polCode: p?.code })} />}
          <div><label className={label} htmlFor="bl-pod">{say(SEA_BILL_FIELDS.portOfDischarge)}</label>
            <Select id="bl-pod" value={f.pod} onChange={(e) => set({ pod: e.target.value })} className={field}>{Object.entries(POSTS).filter(([, p]) => p.mode === "sea").map(([k, p]) => <option key={k} value={k}>{L(p.name)}</option>)}</Select></div>
          {inp("bl-onboard", say(BILL_UI.shippedOnBoardDate), f.onBoard ? homeDay(f.onBoard) : "", (v) => set({ onBoard: v ? onDay(f.onBoard || s.etd, v) : "" }), { type: "date" })}
          {inp("bl-eta", say(BILL_UI.expectedArrival), f.eta ? homeDay(f.eta) : "", (v) => set({ eta: v ? onDay(f.eta || s.eta, v) : "" }), { type: "date" })}
        </div>
      ))}
      {sec(say(BILL_UI.containersAndSeals), (
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-[12.5px] text-muted"><input type="checkbox" checked={shared} onChange={(e) => set({ shared: e.target.checked, containers: e.target.checked ? [] : [{ no: "", seal: "" }] })} className="size-4 accent-sea-500" />{say(BILL_UI.partOfASharedContainer2)}</label>
          {!shared && f.containers.map((c, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
              {inp(`bl-c${i}`, i === 0 ? say(BILL_UI.containerNumber) : "", c.no, (v) => set({ containers: f.containers.map((x, j) => (j === i ? { ...x, no: v.toUpperCase() } : x)) }), { ltr: true })}
              {inp(`bl-s${i}`, i === 0 ? say(BILL_UI.seal) : "", c.seal, (v) => set({ containers: f.containers.map((x, j) => (j === i ? { ...x, seal: v.toUpperCase() } : x)) }), { ltr: true })}
              <button type="button" aria-label={say(BILL_UI.removeTheContainer)} onClick={() => set({ containers: f.containers.filter((_, j) => j !== i) })} className={cx(btn.ghost, "px-2 py-2")}><Minus className="size-4" /></button>
              {containerSlip(c.no) && <p className="col-span-3 text-[12px] text-warn">{say(containerSlip(c.no)!)}</p>}
            </div>
          ))}
          {!shared && <button type="button" onClick={() => set({ containers: [...f.containers, { no: "", seal: "" }] })} className={cx(btn.ghost, "px-2 py-1 text-[12.5px]")}><Plus className="size-4" />{say(BILL_UI.addAContainer)}</button>}
        </div>
      ))}
      {sec(say(BILL_UI.goods), (
        <div className="space-y-3">
          {blank && fromDocs.length > 0 && (
            <button type="button" onClick={() => set({ goods: fromDocs })} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{listed ? say(BILL_UI.fillFromTheShipperS) : say(BILL_UI.fillFromTheShipperS2)}</button>
          )}
          {f.goods.map((g, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-6">
              <div className="sm:col-span-6">{inp(`bl-g${i}`, say(BILL_UI.description), g.desc, (v) => goods(i, { desc: v }))}</div>
              <div className="sm:col-span-2">{inp(`bl-p${i}`, say(BILL_UI.packages), String(g.packages), (v) => goods(i, { packages: Number(v.replace(/\D/g, "")) || 0 }), { ltr: true })}</div>
              <div className="sm:col-span-2">{inp(`bl-k${i}`, say(BILL_UI.kind), g.kind, (v) => goods(i, { kind: v }))}</div>
              <div className="sm:col-span-2">{inp(`bl-h${i}`, say(BILL_UI.hsCode), g.hs, (v) => goods(i, { hs: v.replace(/\D/g, "").slice(0, 6) }), { ltr: true })}</div>
              <div className="sm:col-span-3">{inp(`bl-w${i}`, say(BILL_UI.grossWeightKg), String(g.grossKg), (v) => goods(i, { grossKg: Number(v.replace(/[^\d.]/g, "")) || 0 }), { ltr: true })}</div>
              <div className="sm:col-span-3">{inp(`bl-m${i}`, say(BILL_UI.volumeM), g.cbm > 0 ? String(g.cbm) : "", (v) => goods(i, { cbm: Number(v.replace(/[^\d.]/g, "")) || 0 }), { ltr: true })}</div>
              {f.containers.length > 1 && <div className="sm:col-span-6"><label className={label} htmlFor={`bl-cn${i}`}>{say(BILL_UI.inContainer)}</label>
                <Select id={`bl-cn${i}`} value={g.container ?? ""} onChange={(e) => goods(i, { container: e.target.value || undefined })} className={cx(field, "ltr font-mono")}>
                  <option value="">—</option>{f.containers.filter((c) => c.no.trim()).map((c) => <option key={c.no} value={c.no}>{c.no}</option>)}
                </Select></div>}
            </div>
          ))}
          <div className="grid gap-3 sm:grid-cols-2">
            {inp("bl-marks", say(BILL_UI.marksAndNumbers), f.marks, (v) => set({ marks: v }))}
            <div><label className={label} htmlFor="bl-freight">{say(BILL_UI.freight)}</label>
              <Select id="bl-freight" value={f.freight} onChange={(e) => set({ freight: e.target.value as BlForm["freight"] })} className={field}><option value="prepaid">{say(BILL_UI.prepaid)}</option><option value="collect">{say(BILL_UI.collect)}</option></Select>
              {f.freight === "collect" && sellerCarries(s.incoterm)
                ? <p className="mt-1 text-[12px] text-warn">{say(freightByTermsWords(s.incoterm, true))}</p>
                : <p className="mt-1 text-[12px] text-faint">{say(freightByTermsWords(s.incoterm, false))}</p>}</div>
            {s.billKind !== "ebl" && s.billKind !== "swb" && <OriginalsCount id="bl-orig" disabled={readOnly} value={f.originals} onChange={(v) => set({ originals: v })} />}
          </div>
        </div>
      ))}
    </fieldset>
  );
}

// how a paper bill's originals travel (originals.ts)
export { originalsRoute } from "@/lib/sila/originals";

/** The originals issued on paper: one to nine, the full set. */
export function OriginalsCount({ id, value, onChange, disabled }: { id: string; value?: number; onChange: (v?: number) => void; disabled?: boolean }) {
  const say = useSay();
  return (
    <div><label className={label} htmlFor={id}>{say(BILL_UI.originalsIssued)}</label>
      <Select id={id} disabled={disabled} value={value ?? ""} onChange={(e) => onChange(Number(e.target.value) || undefined)} className={field}>
        <option value="">—</option>{Array.from({ length: 9 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </Select></div>
  );
}
