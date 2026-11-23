"use client";
import { useMemo, useState } from "react";
import { useT } from "@/components/i18n-provider";
import { useSay } from "@/components/sila/bits";
import { btn, Card, CardHeader, cx, field, label, Modal, Select } from "@/components/ui";
import { fmtDate, homeDay } from "@/lib/format";
import { upperFirst, listIn } from "@/lib/i18n";
import { COUNTRY } from "@/lib/sila/catalog";
import { clock } from "@/lib/sila/env";
import { isGov } from "@/lib/sila/gov";
import { authorityOf, type BodyId, bodyShort } from "@/lib/sila/law";
import { REQUIREMENT } from "@/lib/sila/regulation";
import { type CircularReading, proposes, readCircular } from "@/lib/sila/regulation/circular";
import { filesUnder, impactOf } from "@/lib/sila/regulation/impact";
import { useMe } from "@/lib/sila/me";
import { liftBan, publishBan } from "@/lib/sila/store";
import { dotted } from "@/lib/sila/tariff";
import type { Measure, RegChange, State } from "@/lib/sila/types";
import { couldntReadWords, fromCountriesWords, liftingCircularWords, liftsWords, removeCountryWords } from "@/lib/sila/watch-words";
import { measureReachesWords } from "@/lib/sila/watch-words";
import { L_CIRCULARS_UI } from "@/lib/sila/library-ui";
import { UI } from "@/lib/sila/ui-words";

// A body's circulars on Sila's rules page (docs/build/REGULATORY-GAPS.md): what a text touches, read by fixed rules
// (the codes and goods it names, the countries, the requirements and the open files); the measure it orders, which Sila
// reads from it (regulation/circular.ts) and Sila's reviewer approves as read or corrects, with the body's reference (a
// ban, or every consignment sampled); and the measures in force, lifted the same way, from the circular that lifts them.
// A measure comes onto Sila only this way: from the body's circular, never from one person's say.

const country = (cc: string) => COUNTRY[cc] ?? { en: cc, ar: cc };

/** What a text touches, as the fixed rules read it. */
export function ImpactOf({ st, text }: { st: State; text: string }) {
  const { L } = useT();
  const say = useSay();
  const x = useMemo(() => impactOf(st, text), [st, text]);
  const none = !x.codes.length && !x.goods.length && !x.countries.length;
  if (none) return <p className="text-[12.5px] text-muted">{say(L_CIRCULARS_UI.itNamesNoTariffCode)}</p>;
  const row = (head: string, body: React.ReactNode) => <div className="grid gap-1 sm:grid-cols-[10rem_1fr]"><dt className="text-faint">{head}</dt><dd>{body}</dd></div>;
  return (
    <dl className="space-y-1.5 text-[12.5px]">
      {x.codes.length > 0 && row(say(L_CIRCULARS_UI.codes), x.codes.map((c) => <span key={c.code} className="me-3 inline-block"><span className="ltr font-mono">{dotted(c.code)}</span> {L(c.name)} <span className="text-faint">({c.lines})</span></span>))}
      {x.goods.length > 0 && row(say(L_CIRCULARS_UI.goodsNamed), x.goods.map((g) => L(g.name)).join(say(L_CIRCULARS_UI.text)))}
      {x.countries.length > 0 && row(say(L_CIRCULARS_UI.countries), x.countries.map((c) => L(country(c))).join(say(L_CIRCULARS_UI.text)))}
      {row(say(L_CIRCULARS_UI.requirements), x.requirements.length ? byBody(x.requirements).map(([body, n]) => `${L(bodyShort(body))} (${n})`).join(say(L_CIRCULARS_UI.text)) : say(L_CIRCULARS_UI.none))}
      {row(say(L_CIRCULARS_UI.openFiles), x.files.length ? listIn(x.files, "en", { and: false }) : say(L_CIRCULARS_UI.none))}
    </dl>
  );
}

/** Requirements by the authority they belong to, the most first: "Rospotrebnadzor (6), the FCS (2)". */
const byBody = (ids: string[]): [BodyId, number][] => {
  const n = new Map<BodyId, number>();
  for (const id of ids) { const a = authorityOf(REQUIREMENT[id].body) as BodyId; n.set(a, (n.get(a) ?? 0) + 1); }
  return [...n].sort((p, q) => q[1] - p[1]);
};

/** What Sila couldn't read in a circular, as the reviewer is asked for it. */
const MISSING: Record<CircularReading["missing"][number], { en: string; ar: string; ru?: string }> = {
  action: { en: "what it orders", ar: "ما يقرّره", ru: "что он предписывает" }, body: { en: "the body that issued it", ar: "الجهة التي أصدرته", ru: "орган, который его выдал" }, ref: { en: "its number", ar: "رقمه", ru: "его номер" },
  issued: { en: "its date", ar: "تاريخه", ru: "его дата" }, product: { en: "the goods", ar: "البضاعة", ru: "товары" }, hazard: { en: "why", ar: "السبب", ru: "причина" }, hs: { en: "the tariff codes", ar: "رموز التعرفة", ru: "коды тарифа" },
  lifts: { en: "the measure it lifts", ar: "الإجراء الذي يرفعه", ru: "мера, которую он отменяет" },
};

/** For a sampling measure the reason it gives is what each consignment is tested for. */
const missingOf = (r: CircularReading, m: CircularReading["missing"][number]) => (m === "hazard" && r.action === "test" ? { en: "what it is tested for", ar: "الفحص المطلوب", ru: "на что проводятся испытания" } : MISSING[m]);

/** What Sila read in a circular, in one line, and what it couldn't read. */
export function ReadingOf({ st, r }: { st: State; r: CircularReading }) {
  const { L, lang } = useT();
  const say = useSay();
  const o = r.body ? st.orgs[r.body] : undefined;
  const head = [o ? L(o.short) : "", r.ref ?? ""].filter(Boolean).join(" ");
  const what = r.action === "lift" ? say(liftsWords(r.lifts ?? []))
    : [r.action === "test" ? say(L_CIRCULARS_UI.everyConsignmentSampled) : r.action === "ban" ? say(L_CIRCULARS_UI.importsSuspended) : "",
      r.product ? L(r.product) : "", r.countries.length ? say(fromCountriesWords(r.countries.map(country))) : "", r.hazard ? upperFirst(L(r.hazard)) : ""].filter(Boolean).join(" · ");
  return (
    <div className="rounded-lg border border-line bg-surface-2/60 px-3 py-2.5 text-[12.5px]">
      <div className="font-medium">{say(L_CIRCULARS_UI.silaRead)}: {head}{head && r.issued ? `, ${fmtDate(r.issued, lang)}` : ""}{head || r.issued ? ": " : ""}{what}</div>
      {r.action !== "lift" && r.hs.length > 0 && <div className="mt-0.5 text-faint"><span className="ltr font-mono">{listIn(r.hs.map(dotted), "en", { and: false })}</span></div>}
      {r.missing.length > 0 && <div className="mt-0.5 text-muted">{say(couldntReadWords(r.missing.map((m) => missingOf(r, m))))}</div>}
    </div>
  );
}

/** Records what Sila read, as it read it: the measure, or the lift. Only a complete reading is approved this way. */
export function approveReading(actor: { org: string; person: string }, r: CircularReading, change?: RegChange) {
  if (r.missing.length || !r.body || !r.ref || !r.issued) return;
  const issued = `${r.issued}T09:00:00+03:00`, from = { ...(change?.url ? { url: change.url } : {}), ...(change ? { change: change.id } : {}) };
  if (r.action === "lift") liftBan(actor, { body: r.body, lifts: r.lifts ?? [], ref: r.ref, issued, ...from });
  else if (r.action && r.product && r.hazard) publishBan(actor, { body: r.body, ref: r.ref, issued, product: r.product, hazard: r.hazard, hs: r.hs, countries: r.countries, action: r.action, ...from });
}

/** The measure the reviewer records from a circular: what Sila read in it, corrected where it needs to be. */
export function BanForm({ st, open, onClose, text, change }: { st: State; open: boolean; onClose: () => void; text: string; change?: RegChange }) {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const r = useMemo(() => change?.proposal ?? readCircular(st, text, change?.source), [st, text, change]);
  const bodies = Object.values(st.orgs).filter((o) => isGov(st, o.id));
  const [f, setF] = useState(() => ({ body: r.body ?? "fts", ref: r.ref ?? "", issued: r.issued ?? homeDay(clock()), url: change?.url ?? "", action: (r.action === "test" ? "test" : "ban") as Measure["action"],
    productEn: r.product?.en ?? "", productAr: r.product?.ar ?? "", hazardEn: r.hazard?.en ?? "", hazardAr: r.hazard?.ar ?? "", hs: listIn(r.hs, "en", { and: false }), countries: r.countries }));
  const hs = f.hs.split(/[\s,،;]+/).map((c) => c.replace(/\D/g, "")).filter(Boolean);
  const reaches = filesUnder(st, hs, f.countries).length;
  const ok = !!f.ref.trim() && !!f.productEn.trim() && !!f.hazardEn.trim() && hs.length > 0;
  const save = () => {
    if (!me) return;
    publishBan(me.actor, { body: f.body, ref: f.ref.trim(), issued: `${f.issued}T09:00:00+03:00`, ...(f.url.trim() ? { url: f.url.trim() } : {}), ...(change ? { change: change.id } : {}),
      product: { en: f.productEn.trim(), ar: f.productAr.trim() || f.productEn.trim() }, hazard: { en: f.hazardEn.trim(), ar: f.hazardAr.trim() || f.hazardEn.trim() }, hs, countries: f.countries, action: f.action });
    onClose();
  };
  const input = (id: string, lab: string, k: keyof typeof f, ltr = false) => (
    <div><label htmlFor={id} className={label}>{lab}</label><input id={id} value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={cx(field, ltr && "ltr")} /></div>
  );
  return (
    <Modal open={open} onClose={onClose} wide title={say(L_CIRCULARS_UI.recordTheBodySMeasure)}
      footer={<><button onClick={onClose} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={!ok} onClick={save} className={btn.primary}>{say(L_CIRCULARS_UI.recordIt)}</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor="ban-body" className={label}>{say(L_CIRCULARS_UI.issuedBy)}</label>
          <Select id="ban-body" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} className={field}>{bodies.map((o) => <option key={o.id} value={o.id}>{L(o.name)}</option>)}</Select></div>
        {input("ban-ref", say(L_CIRCULARS_UI.circularNumber), "ref")}
        <div><label htmlFor="ban-issued" className={label}>{say(L_CIRCULARS_UI.dated)}</label><input id="ban-issued" type="date" value={f.issued} onChange={(e) => setF({ ...f, issued: e.target.value })} className={cx(field, "ltr")} /></div>
        {input("ban-url", say(L_CIRCULARS_UI.whereItIsPublished), "url", true)}
        <fieldset className="sm:col-span-2">
          <legend className={label}>{say(L_CIRCULARS_UI.whatItOrders)}</legend>
          <div className="flex flex-wrap gap-2">
            {(["ban", "test"] as const).map((a) => (
              <label key={a} className={cx("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[13px]", f.action === a ? "border-sea-400 bg-accent-soft" : "border-line")}>
                <input type="radio" name="ban-action" checked={f.action === a} onChange={() => setF({ ...f, action: a })} className="size-4" />
                {a === "ban" ? say(L_CIRCULARS_UI.importsSuspended) : say(L_CIRCULARS_UI.everyConsignmentSampled)}
              </label>
            ))}
          </div>
        </fieldset>
        {input("ban-product", say(L_CIRCULARS_UI.goodsItCoversInEnglish), "productEn")}
        {input("ban-product-ar", say(L_CIRCULARS_UI.goodsItCoversInArabic), "productAr")}
        {/* a sampling measure names what each consignment is tested for ("sampled for aflatoxins"); a suspension, why */}
        {input("ban-hazard", f.action === "test" ? say(L_CIRCULARS_UI.testedForInEnglish) : say(L_CIRCULARS_UI.whyInEnglish), "hazardEn")}
        {input("ban-hazard-ar", f.action === "test" ? say(L_CIRCULARS_UI.testedForInArabic) : say(L_CIRCULARS_UI.whyInArabic), "hazardAr")}
        <div className="sm:col-span-2">{input("ban-hs", say(L_CIRCULARS_UI.tariffCodesItCovers), "hs", true)}</div>
      </div>
      <fieldset className="mt-3">
        <legend className={label}>{say(L_CIRCULARS_UI.countriesItNames)}</legend>
        <Select aria-label={say(L_CIRCULARS_UI.addACountry)} value="" onChange={(e) => e.target.value && setF({ ...f, countries: [...new Set([...f.countries, e.target.value])] })} className={field}>
          <option value="">{say(L_CIRCULARS_UI.addACountry)}</option>
          {Object.entries(COUNTRY).sort((a, b) => L(a[1]).localeCompare(L(b[1]))).map(([cc, n]) => <option key={cc} value={cc}>{L(n)}</option>)}
        </Select>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {f.countries.map((cc) => <button key={cc} type="button" onClick={() => setF({ ...f, countries: f.countries.filter((y) => y !== cc) })} className="rounded-full border border-line px-2.5 py-0.5 text-[12px] hover:bg-surface-2" aria-label={say(removeCountryWords(country(cc)))}>{L(country(cc))} ×</button>)}
        </div>
        {!f.countries.length && <p className="mt-1 text-[12px] text-muted">{say(L_CIRCULARS_UI.noneItCoversTheGoods)}</p>}
      </fieldset>
      <p className="mt-3 text-[12.5px] text-muted">{reaches === 1 ? say(L_CIRCULARS_UI.n1OpenFileHasThese) : say(measureReachesWords(reaches))}</p>
    </Modal>
  );
}

/** The body's circular lifting a measure in force: its number and date, and the measures it lifts. */
export function LiftForm({ st, body, lifts, reading, change, onClose }: { st: State; body: string; lifts: string[]; reading?: CircularReading; change?: RegChange; onClose: () => void }) {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const inForce = [...new Set((st.measures ?? []).filter((m) => m.circular && !m.lifted && m.org === body).map((m) => m.ref))];
  const [f, setF] = useState(() => ({ ref: reading?.ref ?? "", issued: reading?.issued ?? homeDay(clock()), url: change?.url ?? "", lifts }));
  const ok = !!f.ref.trim() && f.lifts.length > 0;
  const save = () => {
    if (!me) return;
    liftBan(me.actor, { body, lifts: f.lifts, ref: f.ref.trim(), issued: `${f.issued}T09:00:00+03:00`, ...(f.url.trim() ? { url: f.url.trim() } : {}), ...(change ? { change: change.id } : {}) });
    onClose();
  };
  const o = st.orgs[body];
  return (
    <Modal open onClose={onClose} title={say(liftingCircularWords(o ? L(o.short) : body))}
      footer={<><button onClick={onClose} className={btn.ghost}>{say(UI.cancel)}</button><button disabled={!ok} onClick={save} className={btn.primary}>{say(L_CIRCULARS_UI.recordTheLift)}</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor="lift-ref" className={label}>{say(L_CIRCULARS_UI.circularNumber)}</label><input id="lift-ref" value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} className={field} /></div>
        <div><label htmlFor="lift-issued" className={label}>{say(L_CIRCULARS_UI.dated)}</label><input id="lift-issued" type="date" value={f.issued} onChange={(e) => setF({ ...f, issued: e.target.value })} className={cx(field, "ltr")} /></div>
        <div className="sm:col-span-2"><label htmlFor="lift-url" className={label}>{say(L_CIRCULARS_UI.whereItIsPublished)}</label><input id="lift-url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} className={cx(field, "ltr")} /></div>
      </div>
      <fieldset className="mt-3">
        <legend className={label}>{say(L_CIRCULARS_UI.theMeasuresItLifts)}</legend>
        <div className="space-y-1">
          {inForce.map((ref) => (
            <label key={ref} className="flex cursor-pointer items-center gap-2 text-[13px]">
              <input type="checkbox" checked={f.lifts.includes(ref)} onChange={(e) => setF({ ...f, lifts: e.target.checked ? [...f.lifts, ref] : f.lifts.filter((x) => x !== ref) })} className="size-4" />{ref}
            </label>
          ))}
        </div>
      </fieldset>
    </Modal>
  );
}

/** A circular a reviewer pastes, what Sila reads in it and what it touches, and the measures recorded from circulars that are in force. */
export function Circulars({ st }: { st: State }) {
  const me = useMe();
  const { L, lang } = useT();
  const say = useSay();
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [recording, setRecording] = useState(false);
  const [lifting, setLifting] = useState<{ body: string; lifts: string[]; reading?: CircularReading } | null>(null);
  const reading = useMemo(() => (text.trim() ? readCircular(st, text) : undefined), [st, text]);
  if (!me) return null;
  // one line per circular: its body and number, with what it covers
  const byRef = new Map<string, Measure[]>();
  for (const m of (st.measures ?? []).filter((x) => x.circular && !x.lifted)) byRef.set(`${m.org}|${m.ref}`, [...(byRef.get(`${m.org}|${m.ref}`) ?? []), m]);
  const close = () => { setChecking(false); setText(""); };
  const complete = !!reading && proposes(reading) && !reading.missing.length;
  // a lift opens with the measures Sila read it lifts; a measure with the form, filled with what Sila read
  const correct = () => { if (reading?.action === "lift") setLifting({ body: reading.body ?? "fts", lifts: reading.lifts ?? [], reading }); else setRecording(true); };
  return (
    <Card>
      <CardHeader title={say(L_CIRCULARS_UI.measuresFromCirculars)} count={byRef.size}
        action={<button onClick={() => setChecking(true)} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}>{say(L_CIRCULARS_UI.checkACircular)}</button>} />
      {byRef.size === 0 ? <p className="px-5 py-3.5 text-[12.5px] text-muted">{say(L_CIRCULARS_UI.noneInForce)}</p> : (
        <ul className="divide-y divide-line">
          {[...byRef.values()].map((ms) => {
            const m = ms[0], o = st.orgs[m.org];
            const codes = [...new Set(ms.map((x) => x.hs))], lands = [...new Set(ms.map((x) => x.country).filter((c): c is string => !!c))];
            return (
              <li key={`${m.org}|${m.ref}`} className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-3.5">
                <div className="min-w-0 flex-1 basis-72 text-[12.5px]">
                  <div className="text-[13.5px] font-semibold">{o ? L(o.short) : m.org} {m.ref}</div>
                  <div className="mt-0.5 text-muted">{m.action === "test" ? say(L_CIRCULARS_UI.everyConsignmentSampled2) : say(L_CIRCULARS_UI.importsSuspended2)} · {L(m.product)} · {upperFirst(L(m.hazard))} · {fmtDate(m.since, lang)}</div>
                  <div className="mt-0.5 text-faint"><span className="ltr font-mono">{listIn(codes.map(dotted), "en", { and: false })}</span>{lands.length ? ` · ${lands.map((c) => L(country(c))).join(say(L_CIRCULARS_UI.text))}` : ""}</div>
                </div>
                <button onClick={() => setLifting({ body: m.org, lifts: [m.ref] })} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(L_CIRCULARS_UI.theBodyLiftedIt)}</button>
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={checking} onClose={close} wide title={say(L_CIRCULARS_UI.checkACircular)}
        footer={<><button onClick={close} className={btn.ghost}>{say(L_CIRCULARS_UI.close)}</button>
          <button disabled={!text.trim()} onClick={correct} className={complete ? btn.secondary : btn.primary}>{complete ? say(L_CIRCULARS_UI.correctIt) : reading?.action === "lift" ? say(L_CIRCULARS_UI.recordTheLift) : say(L_CIRCULARS_UI.recordAMeasureFromIt)}</button>
          {complete && <button onClick={() => { approveReading(me.actor, reading); close(); }} className={btn.primary}>{say(L_CIRCULARS_UI.approve)}</button>}</>}>
        <label htmlFor="circ-text" className={label}>{say(L_CIRCULARS_UI.theCircularSText)}</label>
        <textarea id="circ-text" dir="auto" value={text} onChange={(e) => setText(e.target.value)} rows={6} className={field} />
        {reading && reading.action && <div className="mt-3"><ReadingOf st={st} r={reading} /></div>}
        {text.trim() && <div className="mt-3"><ImpactOf st={st} text={text} /></div>}
      </Modal>
      {recording && <BanFormFor st={st} text={text} onClose={() => { setRecording(false); close(); }} />}
      {lifting && <LiftForm st={st} body={lifting.body} lifts={lifting.lifts} reading={lifting.reading} onClose={() => { setLifting(null); close(); }} />}
    </Card>
  );
}

/** The measure form, opened for a text (and the change it was found in). */
export function BanFormFor({ st, text, change, onClose }: { st: State; text: string; change?: RegChange; onClose: () => void }) {
  return <BanForm st={st} open onClose={onClose} text={text} change={change} />;
}
