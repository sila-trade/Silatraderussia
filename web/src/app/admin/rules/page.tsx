"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { btn, Card, CardHeader, cx, field, label, Modal, PageHeader, Select, Tabs } from "@/components/ui";
import { RegChanges, RegSources } from "@/components/sila/regulation";
import { Circulars } from "@/components/sila/circulars";
import { LawCorpus } from "@/components/sila/law-corpus";
import { LIVE } from "@/lib/mode";
import { useSay } from "@/components/sila/bits";
import { COUNTRY, DOC, GOODS, GOODS_ORDER, LAYER, MILESTONE, MILESTONES, MODE, PROFILE, tariffCodes } from "@/lib/sila/catalog";
import { requirementsFor } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { addRule } from "@/lib/sila/store";
import { DOC_TYPES, type DocType, type Goods, type Layer, type Milestone, type Mode, type OriginGroup, type Rule, type State } from "@/lib/sila/types";
import { useT } from "@/components/i18n-provider";
import { AD_RULES_UI } from "@/lib/sila/admin-ui";
import { UI } from "@/lib/sila/ui-words";


/** Russia's document rules: the source of every checklist (07 §5.2). In the pilot, the FCS approves them for its lane. */
export default function Rules() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<"rules" | "sources" | "law">("rules");
  const blank = { type: "HEALTH" as DocType, layer: "goods" as Layer, mode: "sea" as Mode, origin: "other" as OriginGroup, goods: "food" as Goods, owner: "exporter" as Rule["owner"], due: "before_arrival" as Milestone, note: "", source: "", hs: "" };
  const [f, setF] = useState(blank);
  if (!me) return null;
  const st = me.st;
  const save = () => {
    // a goods rule limited to tariff codes (headings or lines) is weighed on those codes alone, else on the kind of goods
    const codes = tariffCodes(f.hs);
    const when: Rule["when"] = f.layer === "mode" ? { modes: [f.mode] } : f.layer === "origin" ? { origin: f.origin } : f.layer === "goods" ? (codes.length ? { hs: codes } : { goods: [f.goods] }) : {};
    addRule(me.actor, { layer: f.layer, type: f.type, owner: f.owner, due: f.due, when, note: { en: f.note.trim() }, source: { en: f.source.trim() } });
    setF(blank); setAdding(false);
  };
  const sel = (id: string, lab: string, value: string, on: (v: string) => void, opts: { v: string; l: string }[]) => (
    <div><label className={label} htmlFor={id}>{lab}</label><Select id={id} value={value} onChange={(e) => on(e.target.value)} className={field}>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</Select></div>
  );
  const owners: Rule["owner"][] = ["exporter", "forwarder", "importer", "broker", "agent", "freight", "carriage"];
  const ownerName = (o: Rule["owner"]) => (o === "broker" ? say(AD_RULES_UI.broker) : o === "agent" ? say(AD_RULES_UI.shippingAgent) : o === "freight" ? say(AD_RULES_UI.forwarderElseImporter) : o === "carriage" ? say(AD_RULES_UI.forwarderElseCarriage) : L(PROFILE[o]));
  return (
    <>
      <PageHeader title={say(AD_RULES_UI.documentRules)}
        sub={say(AD_RULES_UI.aBaselineForEveryImport)}
        actions={<button onClick={() => setAdding(true)} className={btn.primary}><Plus className="size-4" />{say(AD_RULES_UI.addARule)}</button>} />
      <Modal open={adding} onClose={() => setAdding(false)} title={say(AD_RULES_UI.addARule)} wide
        footer={<><button onClick={() => setAdding(false)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!f.note.trim() || !f.source.trim() || (!!f.hs.trim() && !tariffCodes(f.hs).length)} onClick={save} className={btn.primary}>{say(AD_RULES_UI.addTheRule)}</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {sel("ru-type", say(AD_RULES_UI.document), f.type, (v) => setF({ ...f, type: v as DocType }), DOC_TYPES.map((t) => ({ v: t, l: L(DOC[t].name) })))}
          {sel("ru-layer", say(AD_RULES_UI.appliesTo), f.layer, (v) => setF({ ...f, layer: v as Layer }), (["baseline", "origin", "mode", "goods"] as Layer[]).map((x) => ({ v: x, l: L(LAYER[x]) })))}
          {f.layer === "mode" && sel("ru-mode", say(AD_RULES_UI.transport), f.mode, (v) => setF({ ...f, mode: v as Mode }), (["sea", "air", "land", "rail"] as Mode[]).map((m) => ({ v: m, l: L(MODE[m]) })))}
          {f.layer === "origin" && sel("ru-origin", say(AD_RULES_UI.origin), f.origin, (v) => setF({ ...f, origin: v as OriginGroup }), [{ v: "other", l: say(AD_RULES_UI.otherOrigin) }, { v: "developing", l: say(AD_RULES_UI.developingOrigin) }, { v: "least", l: say(AD_RULES_UI.leastOrigin) }])}
          {f.layer === "goods" && sel("ru-goods", say(AD_RULES_UI.goods), f.goods, (v) => setF({ ...f, goods: v as Goods }), GOODS_ORDER.map((g) => ({ v: g, l: L(GOODS[g].name) })))}
          {f.layer === "goods" && <div className="sm:col-span-2"><label className={label} htmlFor="ru-hs">{say(AD_RULES_UI.onlyTheseTariffCodesOptional)}</label><input id="ru-hs" value={f.hs} onChange={(e) => setF({ ...f, hs: e.target.value })} placeholder="2523, 252329" className={cx(field, "ltr")} /></div>}
          {sel("ru-owner", say(AD_RULES_UI.whoProvidesIt), f.owner, (v) => setF({ ...f, owner: v as Rule["owner"] }), owners.map((o) => ({ v: o, l: ownerName(o) })))}
          {sel("ru-due", say(AD_RULES_UI.when), f.due, (v) => setF({ ...f, due: v as Milestone }), MILESTONES.map((m) => ({ v: m, l: L(MILESTONE[m].label) })))}
          <div className="sm:col-span-2"><label className={label} htmlFor="ru-note">{say(AD_RULES_UI.whatItMustShowIn)}</label><input id="ru-note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={field} /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="ru-source">{say(AD_RULES_UI.sourceTheRegulationOrCircular)}</label><input id="ru-source" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} className={field} /></div>
        </div>
        <p className="mt-3 text-[12.5px] text-muted">{say(AD_RULES_UI.newFilesGetItFrom)}</p>
      </Modal>
      <RegChanges st={st} />
      <div className="mb-4"><Tabs value={view} onChange={setView} label={say(AD_RULES_UI.documentRules)}
        items={[{ value: "rules", label: say(AD_RULES_UI.whichDocuments) }, { value: "law", label: say(AD_RULES_UI.law) },
          { value: "sources" as const, label: say(AD_RULES_UI.sources), count: st.regulation?.sources.length ?? 0 }]} /></div>
      {view === "sources" && <div className="space-y-6"><Circulars st={st} />{LIVE && <RegSources st={st} />}</div>}
      {view === "law" && <LawCorpus />}
      {view === "rules" && <Lookup st={st} />}
    </>
  );
}

/**
 * Which documents an import needs, by its tariff code, the country of origin and the transport: the operations desk's
 * look-up for its clients, in place of the full tables of rules (the owner, c19). The rules core builds it as a file
 * opened on them would ask (engine.ts requirementsFor).
 */
function Lookup({ st }: { st: State }) {
  const { L, lang } = useT();
  const say = useSay();
  const [q, setQ] = useState({ hs: "", country: "", mode: "sea" as Mode });
  const codes = tariffCodes(q.hs);
  const found = codes.length && q.country ? requirementsFor(st, { hs: codes[0], country: q.country, mode: q.mode }) : undefined;
  const countries = Object.entries(COUNTRY).sort((a, b) => L(a[1]).localeCompare(L(b[1]), lang));
  return (
    <Card>
      <CardHeader title={say(AD_RULES_UI.whichDocuments)} />
      <div className="grid gap-3 px-5 py-4 sm:grid-cols-3">
        <div><label className={label} htmlFor="lk-hs">{say(AD_RULES_UI.tariffCode)}</label><input id="lk-hs" value={q.hs} onChange={(e) => setQ({ ...q, hs: e.target.value })} placeholder="0406" className={cx(field, "ltr")} /></div>
        <div><label className={label} htmlFor="lk-country">{say(AD_RULES_UI.origin)}</label>
          <Select id="lk-country" value={q.country} onChange={(e) => setQ({ ...q, country: e.target.value })} className={field}>
            <option value="" disabled>{say(AD_RULES_UI.chooseCountry)}</option>
            {countries.map(([k, x]) => <option key={k} value={k}>{L(x)}</option>)}
          </Select></div>
        <div><label className={label} htmlFor="lk-mode">{say(AD_RULES_UI.transport)}</label>
          <Select id="lk-mode" value={q.mode} onChange={(e) => setQ({ ...q, mode: e.target.value as Mode })} className={field}>
            {(["sea", "air", "land", "rail"] as Mode[]).map((m) => <option key={m} value={m}>{L(MODE[m])}</option>)}
          </Select></div>
      </div>
      {found && (found.length ? (
        <ul className="divide-y divide-line border-t border-line">
          {found.map((i) => (
            <li key={i.key} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3">
              <span className="text-[13.5px] font-medium">{L(i.label)}</span>
              <span className="text-[12px] text-muted">{L(MILESTONE[i.due].label)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="border-t border-line px-5 py-3 text-[12.5px] text-muted">{say(AD_RULES_UI.noSuchCode)}</p>)}
    </Card>
  );
}
