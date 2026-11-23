"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { btn, Card, CardHeader, cx, field, label, Modal, PageHeader, Select, TabBar, Tabs } from "@/components/ui";
import { RegChanges, RegSources } from "@/components/sila/regulation";
import { Circulars } from "@/components/sila/circulars";
import { LawCorpus } from "@/components/sila/law-corpus";
import { LIVE } from "@/lib/mode";
import { useSay } from "@/components/sila/bits";
import { DOC, GOODS, GOODS_ORDER, LAYER, MILESTONE, MILESTONES, MODE, PROFILE, tariffCodes } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import { whenOf } from "@/lib/sila/process";
import { addRule, toggleRule } from "@/lib/sila/store";
import { DOC_TYPES, type DocType, type Goods, type Layer, type Milestone, type Mode, type OriginGroup, type Rule } from "@/lib/sila/types";
import { useT } from "@/components/i18n-provider";
import { filesWords } from "@/lib/sila/count-words";
import { AD_RULES_UI } from "@/lib/sila/admin-ui";
import { UI } from "@/lib/sila/ui-words";

const LAYERS: Layer[] = ["baseline", "origin", "mode", "goods", "terms", "payment"];
/** What each layer adds to a file's checklist. */
const LAYER_HINT: Record<Layer, { en: string; ar: string; ru?: string }> = {
  baseline: { en: "Every import, whatever the goods or the route.", ar: "جميع عمليات الاستيراد، أياً كانت البضاعة أو الطريق.", ru: "Любой импорт, независимо от товаров и маршрута." },
  origin: { en: "By where the goods come from: a developing or least developed country using the EAEU's tariff preferences, or another.", ar: "بحسب منشأ البضاعة: دولة نامية أو أقل نمواً مستفيدة من الأفضليات التعريفية للاتحاد، أو غيرها.", ru: "По происхождению товаров: развивающаяся или наименее развитая страна — пользователь системы тарифных преференций ЕАЭС или иная страна." },
  mode: { en: "By how the goods travel: sea, air or road.", ar: "بحسب وسيلة النقل: بحري أو جوي أو بري.", ru: "По виду транспорта: море, воздух или автодорога." },
  goods: { en: "By the agencies Kuwait's tariff names for each line; by the type of goods until the codes are known.", ar: "بحسب الجهات التي تذكرها التعرفة الكويتية لكل بند، وبنوع البضاعة حتى تُعرف الرموز.", ru: "По контролирующим органам, которые тариф отмечает для каждой позиции; по виду товаров, пока коды не известны." },
  terms: { en: "By the terms of sale on the invoice.", ar: "بحسب شروط البيع في الفاتورة.", ru: "По условиям поставки в инвойсе." },
  payment: { en: "By how the importer pays: the parties' own documents, which no customs post turns off.", ar: "بحسب طريقة دفع المستورد: مستندات الطرفين، ولا يوقفها أي مركز جمركي.", ru: "По форме оплаты импортером: документы самих сторон, которые не отключает ни один таможенный пост." },
};

/** Kuwait's document rules: the source of every checklist (07 §5.2). In the pilot, KGAC approves them for its lane. */
export default function Rules() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [adding, setAdding] = useState(false);
  const [layer, setLayer] = useState<Layer>("baseline");
  const [view, setView] = useState<"rules" | "sources" | "law">("rules");
  const blank = { type: "HEALTH" as DocType, layer: "goods" as Layer, mode: "sea" as Mode, origin: "other" as OriginGroup, goods: "food" as Goods, owner: "exporter" as Rule["owner"], due: "before_arrival" as Milestone, note: "", source: "", hs: "" };
  const [f, setF] = useState(blank);
  if (!me) return null;
  const st = me.st;
  const save = () => {
    // a goods rule limited to tariff codes (headings or lines) is weighed on those codes alone, else on the kind of goods
    const codes = tariffCodes(f.hs);
    const when: Rule["when"] = f.layer === "mode" ? { modes: [f.mode] } : f.layer === "origin" ? { origin: f.origin } : f.layer === "goods" ? (codes.length ? { hs: codes } : { goods: [f.goods] }) : {};
    addRule(me.actor, { layer: f.layer, type: f.type, owner: f.owner, due: f.due, when, note: { en: f.note.trim(), ar: f.note.trim() }, source: { en: f.source.trim(), ar: f.source.trim() } });
    setLayer(f.layer); setF(blank); setAdding(false);
  };
  const sel = (id: string, lab: string, value: string, on: (v: string) => void, opts: { v: string; l: string }[]) => (
    <div><label className={label} htmlFor={id}>{lab}</label><Select id={id} value={value} onChange={(e) => on(e.target.value)} className={field}>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</Select></div>
  );
  const owners: Rule["owner"][] = ["exporter", "forwarder", "importer", "broker", "agent", "freight"];
  const ownerName = (o: Rule["owner"]) => (o === "broker" ? say(AD_RULES_UI.broker) : o === "agent" ? say(AD_RULES_UI.shippingAgent) : o === "freight" ? say(AD_RULES_UI.forwarderElseImporter) : L(PROFILE[o]));
  const used = (id: string) => st.shipments.filter((s) => s.checklist.some((i) => i.rule === id)).length;
  const when = (r: (typeof st.rules)[number]) => L(whenOf(r));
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
          {f.layer === "mode" && sel("ru-mode", say(AD_RULES_UI.transport), f.mode, (v) => setF({ ...f, mode: v as Mode }), (["sea", "air", "land"] as Mode[]).map((m) => ({ v: m, l: L(MODE[m]) })))}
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
        items={[{ value: "rules", label: say(AD_RULES_UI.rules), count: st.rules.length }, { value: "law", label: say(AD_RULES_UI.law) },
          { value: "sources" as const, label: say(AD_RULES_UI.sources), count: st.regulation?.sources.length ?? 0 }]} /></div>
      {view === "sources" && <div className="space-y-6"><Circulars st={st} />{LIVE && <RegSources st={st} />}</div>}
      {view === "law" && <LawCorpus />}
      {view === "rules" && <>
      <TabBar label={say(AD_RULES_UI.rulesByLayer)} value={layer} onChange={setLayer}
        items={LAYERS.map((x) => ({ value: x, label: L(LAYER[x]), count: st.rules.filter((r) => r.layer === x).length }))} />
      <div className="space-y-6">
        {[layer].map((layer) => {
          const rules = st.rules.filter((r) => r.layer === layer);
          return (
            <Card key={layer}>
              <CardHeader title={L(LAYER[layer])} count={rules.length} sub={L(LAYER_HINT[layer])} />
              <ul className="divide-y divide-line">
                {rules.map((r) => (
                  <li key={r.id} className={cx("flex flex-wrap items-start gap-x-5 gap-y-2 px-5 py-3.5", !r.active && "opacity-55")}>
                    <div className="min-w-0 flex-1 basis-72">
                      <div className="text-[13.5px] font-semibold">{L(r.label ?? DOC[r.type].name)}</div>
                      <div className="mt-0.5 text-[12px] text-muted">{L(r.note)}</div>
                      <div className="mt-0.5 text-[12px] text-faint">{L(r.source)}</div>
                    </div>
                    <div className="w-56 text-[12px] text-muted"><div>{when(r)}</div><div className="text-faint">{ownerName(r.owner)} · {L(MILESTONE[r.due].label)}</div></div>
                    <span className="w-16 text-[12.5px] tabular-nums text-muted">{say(filesWords(used(r.id)))}</span>
                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-muted">
                      <input type="checkbox" checked={r.active} onChange={() => toggleRule(me.actor, r.id)} className="size-4 accent-[#0e2a4f]" />{r.active ? say(AD_RULES_UI.on) : say(AD_RULES_UI.off)}
                    </label>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      </>}
    </>
  );
}
