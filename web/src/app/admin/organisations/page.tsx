"use client";
import { agenciesAct, agenciesOn } from "@/lib/sila/env";
import { useState } from "react";
import { Search } from "lucide-react";
import { Badge, btn, Card, cx, Empty, field, label, Modal, PageHeader, Select, Tabs, Td, Th } from "@/components/ui";
import { OrgLine, useSay, useTx } from "@/components/sila/bits";
import { countriesBy, COUNTRY, DOC, MODE, POSTS, PROFILE } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import { api, ApiError } from "@/lib/live/api";
import { problemText } from "@/components/live/auth";
import { addOrg, addPersonAt, editOrg, removeOrg, removePersonAt, suspendOrg } from "@/lib/sila/store";
import { canAddPersonAt, canRemoveOrg, canRemovePersonAt } from "@/lib/sila/policy";
import { MODES, type Mode, type Org, type OrgKind } from "@/lib/sila/types";
import { usePages } from "@/components/sila/pages";
import { useT } from "@/components/i18n-provider";
import { partiesOf } from "@/lib/sila/engine";
import { HOME, isHome } from "@/lib/sila/home";
import { banksHere, homeBank } from "@/lib/sila/banks";
import { AGENCY_BODIES, authority, bodyName } from "@/lib/sila/law";
import { addPersonAtWords, editWho, orgCountsWords, removeFromSilaWords, suspendWho, whyDeletedWords } from "@/lib/sila/org-words";
import { peopleAtWords } from "@/lib/sila/talk-words";
import { opensAccountWords } from "@/lib/sila/org-words";
import { PARTY } from "@/lib/sila/parties";
import { AD_ORGANISATIONS_UI } from "@/lib/sila/admin-ui";
import { UI } from "@/lib/sila/ui-words";
import { listedOrgs } from "@/lib/sila/admin-words";

/** Every organisation on Sila: trading companies, brokerages, customs and the operator. */
export default function Organisations() {
  const me = useMe();
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const [tab, setTab] = useState<OrgKind | "all">("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Org | null>(null);
  const [suspend, setSuspend] = useState<Org | null>(null);
  const [remove, setRemove] = useState<Org | null>(null);
  // the people Sila added at a body it runs on the platform, and the one whose removal is being confirmed
  const [crew, setCrew] = useState<Org | null>(null);
  const [leaving, setLeaving] = useState("");
  // deleting someone's account at their request (server: auth/account-deletion.ts): whose, why, and what stops it
  const [erasing, setErasing] = useState<{ id: string; why: string; problem?: string } | null>(null);
  const erase = async () => {
    if (!erasing?.why.trim()) return;
    try { await api("POST", "/api/admin/people/delete", { person: erasing.id, reason: erasing.why.trim() }); setErasing(null); }
    catch (e) { setErasing({ ...erasing, problem: e instanceof ApiError && e.reason ? L(e.reason) : problemText(e, tx) }); }
  };
  const [f, setF] = useState({ name: "", email: "", cr: "", importLicence: "", brokerLicence: "", customsCode: "", street: "", postCode: "", carrierCode: "", carrierProvider: "SMDG" as "SMDG" | "NMFTA", terms: "", modes: [] as Mode[] });
  const [why, setWhy] = useState("");
  // the directory files choose from, and the first person at a body Sila runs on the platform
  const [adding, setAdding] = useState(false);
  // a bank Sila's team onboarded once it got in touch
  const [addingBank, setAddingBank] = useState(false);
  const [n, setN] = useState({ en: "", ar: "", email: "", country: HOME.country, city: "", modes: [] as Mode[] });
  const [body, setBody] = useState<{ id: string; email: string } | null>(null);
  const [at, setAt] = useState<Org | null>(null);
  const [m, setM] = useState({ name: "", email: "", title: "", post: "" });
  // a company Sila removed is gone from the list (its record stays in the audit log)
  // (agencies are set aside in the MVP: none is listed or added: docs/build/MVP-PLAN.md §1)
  const orgs = me ? listedOrgs(me.st.orgs) : [];
  // (found by its name in either language, its e-mail or an identifier)
  const k = q.trim().toLowerCase();
  const all = orgs.filter((o) => (tab === "all" || o.kind === tab) && (!k || [o.name.en, o.name.ar, o.short.en, o.short.ar, o.email, ...Object.values(o.ids)].some((x) => typeof x === "string" && x.toLowerCase().includes(k))));
  // in pages that fit the screen
  const { shown: list, top, pager } = usePages(all, `${tab}|${q}`);
  if (!me) return null;
  const st = me.st;
  const kind = (k: OrgKind) => ({ trading: say(AD_ORGANISATIONS_UI.tradingCompany), broker: say(PARTY.broker.name), customs: say(AD_ORGANISATIONS_UI.customs), agency: say(AD_ORGANISATIONS_UI.governmentAgency), operator: say(AD_ORGANISATIONS_UI.operator), carrier: say(AD_ORGANISATIONS_UI.carrierOrShippingAgent), bank: say(PARTY.bank.name) })[k];
  const emailOk = (x: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim());
  const people = (id: string) => Object.values(st.people).filter((p) => p.org === id && !p.left).length;
  // (Sila's own staff are made apart: admin:create)
  const staffed = (o: Org) => o.kind !== "operator" && canAddPersonAt(st, me.actor, o.id);
  const files = (id: string) => st.shipments.filter((s) => s.line === id || partiesOf(s).includes(id)).length;
  // (customs, the agencies and Sila aren't parties to a file: their count would read as none)
  const onFiles = (o: Org) => o.kind !== "customs" && o.kind !== "agency" && o.kind !== "operator";
  // the bodies the tariff names for releases that aren't on Sila yet
  const offBodies = !agenciesOn() ? [] : AGENCY_BODIES.filter((x) => !orgs.some((o) => o.kind === "agency" && authority(o) === x.id));
  return (
    <>
      <PageHeader title={say(AD_ORGANISATIONS_UI.allOrganisations)}
        sub={say(AD_ORGANISATIONS_UI.oneAccountPerOrganisation)}
        actions={<>
          {offBodies.length > 0 && <button onClick={() => setBody({ id: offBodies[0].id, email: "" })} className={btn.secondary}>{say(AD_ORGANISATIONS_UI.addAGovernmentAgency)}</button>}
          <button onClick={() => { setN({ en: banksHere()[0].id, ar: "", email: "", country: HOME.country, city: "", modes: [] }); setAddingBank(true); }} className={btn.secondary}>{say(AD_ORGANISATIONS_UI.addABank)}</button>
          <button onClick={() => { setN({ en: "", ar: "", email: "", country: HOME.country, city: "", modes: [] }); setAdding(true); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.addACarrierOrAgent)}</button>
        </>} />
      <div className="mb-4 space-y-3">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={say(AD_ORGANISATIONS_UI.searchByNameEMail)}
            className="w-full rounded-xl border border-line bg-surface py-2.5 pe-3 ps-10 text-[13px] outline-none placeholder:text-faint focus:border-sea-400" />
        </div>
        <Tabs value={tab} onChange={setTab} items={[
        { value: "all", label: say(AD_ORGANISATIONS_UI.all), count: orgs.length },
        { value: "trading", label: say(AD_ORGANISATIONS_UI.trading), count: orgs.filter((o) => o.kind === "trading").length },
        { value: "broker", label: say(AD_ORGANISATIONS_UI.brokers), count: orgs.filter((o) => o.kind === "broker").length },
        { value: "customs", label: say(AD_ORGANISATIONS_UI.customs), count: orgs.filter((o) => o.kind === "customs").length },
        ...(agenciesOn() ? [{ value: "agency" as const, label: say(AD_ORGANISATIONS_UI.agencies), count: orgs.filter((o) => o.kind === "agency").length }] : []),
        { value: "carrier", label: say(AD_ORGANISATIONS_UI.carriersAndAgents), count: orgs.filter((o) => o.kind === "carrier").length },
        { value: "bank", label: say(AD_ORGANISATIONS_UI.banks), count: orgs.filter((o) => o.kind === "bank").length },
      ]} /></div>
      <Card className="overflow-hidden"><div ref={top}>
        {all.length === 0 ? <Empty icon="verify" title={say(AD_ORGANISATIONS_UI.noOrganisationsFound)} /> : <>
        {/* on a phone, each organisation in two lines; only what isn't in order carries a badge */}
        <ul className="divide-y divide-line text-[12.5px] md:hidden">
          {list.map((o) => (
            <li key={o.id} data-row className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <OrgLine org={o} className="min-w-0 font-medium" />
                <span className="flex shrink-0 flex-wrap justify-end gap-1">{o.suspended ? <Badge tone="bad">{say(AD_ORGANISATIONS_UI.suspended)}</Badge> : o.verified !== "verified" && <Badge tone={o.verified === "pending" ? "warn" : "neutral"}>{o.verified === "pending" ? say(AD_ORGANISATIONS_UI.pending) : say(AD_ORGANISATIONS_UI.notVerified)}</Badge>}</span>
              </div>
              <div className="mt-0.5 text-muted">{kind(o.kind)}{o.profile ? ` · ${L(PROFILE[o.profile])}` : ""}{onFiles(o) ? say(orgCountsWords(files(o.id))) : ""}{staffed(o) ? say(orgCountsWords(undefined, people(o.id))) : ""}{!o.member ? say(AD_ORGANISATIONS_UI.requestLinkOnly) : ""}</div>
              {staffed(o) && <div className="mt-1 flex gap-4"><button onClick={() => { setM({ name: "", email: "", title: "", post: Object.keys(POSTS)[0] }); setAt(o); }} className="font-medium text-accent-text">{say(AD_ORGANISATIONS_UI.addAPerson)}</button>
                {people(o.id) > 0 && <button onClick={() => { setLeaving(""); setCrew(o); }} className="font-medium text-fg hover:text-accent-text">{say(AD_ORGANISATIONS_UI.people)}</button>}</div>}
              {o.suspended && <div className="text-muted">{o.suspended.reason}</div>}
              {o.kind !== "operator" && o.kind !== "customs" && <div className="mt-1 flex gap-4">
                <button onClick={() => { setF({ name: o.name.en, email: o.email, cr: o.ids.cr ?? "", importLicence: o.ids.importLicence ?? "", brokerLicence: o.ids.brokerLicence ?? "", customsCode: o.ids.customsCode ?? "", street: o.address?.street ?? "", postCode: o.address?.postCode ?? "", carrierCode: o.carrier?.code ?? "", carrierProvider: o.carrier?.provider ?? "SMDG", terms: o.carrier?.terms ?? "", modes: o.modes ?? [] }); setEdit(o); }} className="font-medium text-fg hover:text-accent-text">{say(AD_ORGANISATIONS_UI.edit)}</button>
                {o.suspended
                  ? <button onClick={() => suspendOrg(me.actor, o.id, null)} className="font-medium text-ok">{say(AD_ORGANISATIONS_UI.reinstate)}</button>
                  : <button onClick={() => { setWhy(""); setSuspend(o); }} className="font-medium text-muted hover:text-bad">{say(AD_ORGANISATIONS_UI.suspend)}</button>}
                {canRemoveOrg(st, me.actor, o.id) && <button onClick={() => { setWhy(""); setRemove(o); }} className="font-medium text-muted hover:text-bad">{say(AD_ORGANISATIONS_UI.remove)}</button>}
              </div>}
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px]">
            <thead className="border-b border-line"><tr><Th>{say(AD_ORGANISATIONS_UI.organisation)}</Th><Th>{say(AD_ORGANISATIONS_UI.type)}</Th><Th>{say(AD_ORGANISATIONS_UI.country)}</Th><Th>{say(AD_ORGANISATIONS_UI.identifiers)}</Th><Th>{say(AD_ORGANISATIONS_UI.files)}</Th><Th>{say(AD_ORGANISATIONS_UI.status)}</Th><Th /></tr></thead>
            <tbody className="divide-y divide-line">
              {list.map((o) => (
                <tr key={o.id} data-row className="hover:bg-surface-2">
                  <Td><OrgLine org={o} className="font-medium" /><div className="ltr text-start text-[12px] text-faint">{o.email}</div></Td>
                  <Td className="text-[12.5px] text-muted">{kind(o.kind)}{o.profile ? ` · ${L(PROFILE[o.profile])}` : ""}</Td>
                  <Td className="text-[12.5px]">{L(COUNTRY[o.country] ?? { en: o.country, ar: o.country })}</Td>
                  <Td className="ltr text-start font-mono text-[12px] text-muted">{[o.ids.cr, o.ids.importLicence, o.ids.customsCode, o.ids.brokerLicence, o.ids.chamber].filter(Boolean).join(" · ") || "—"}</Td>
                  <Td className="tabular-nums">{onFiles(o) ? files(o.id) : "—"}</Td>
                  <Td><div className="flex flex-wrap gap-1.5"><Badge tone={o.verified === "verified" ? "ok" : o.verified === "pending" ? "warn" : "neutral"}>{o.verified === "verified" ? say(AD_ORGANISATIONS_UI.verified) : o.verified === "pending" ? say(AD_ORGANISATIONS_UI.pending) : say(AD_ORGANISATIONS_UI.notVerified)}</Badge>{!o.member && <Badge tone="neutral">{say(AD_ORGANISATIONS_UI.requestLinkOnly2)}</Badge>}{o.suspended && <Badge tone="bad">{say(AD_ORGANISATIONS_UI.suspended)}</Badge>}</div>{o.suspended && <div className="mt-1 text-[12px] text-muted">{o.suspended.reason}</div>}</Td>
                  <Td className="whitespace-nowrap text-[12.5px]">{staffed(o) && <button onClick={() => { setM({ name: "", email: "", title: "", post: Object.keys(POSTS)[0] }); setAt(o); }} className="me-3 font-medium text-accent-text">{say(AD_ORGANISATIONS_UI.addAPerson)}</button>}{staffed(o) && people(o.id) > 0 && <button onClick={() => { setLeaving(""); setCrew(o); }} className="me-3 font-medium text-fg hover:text-accent-text">{say(AD_ORGANISATIONS_UI.people)}</button>}{o.kind !== "operator" && o.kind !== "customs" && <div className="inline-flex gap-3">
                    <button onClick={() => { setF({ name: o.name.en, email: o.email, cr: o.ids.cr ?? "", importLicence: o.ids.importLicence ?? "", brokerLicence: o.ids.brokerLicence ?? "", customsCode: o.ids.customsCode ?? "", street: o.address?.street ?? "", postCode: o.address?.postCode ?? "", carrierCode: o.carrier?.code ?? "", carrierProvider: o.carrier?.provider ?? "SMDG", terms: o.carrier?.terms ?? "", modes: o.modes ?? [] }); setEdit(o); }} className="font-medium text-fg hover:text-accent-text">{say(AD_ORGANISATIONS_UI.edit)}</button>
                    {o.suspended
                      ? <button onClick={() => suspendOrg(me.actor, o.id, null)} className="font-medium text-ok">{say(AD_ORGANISATIONS_UI.reinstate)}</button>
                      : <button onClick={() => { setWhy(""); setSuspend(o); }} className="font-medium text-muted hover:text-bad">{say(AD_ORGANISATIONS_UI.suspend)}</button>}
                    {canRemoveOrg(st, me.actor, o.id) && <button onClick={() => { setWhy(""); setRemove(o); }} className="font-medium text-muted hover:text-bad">{say(AD_ORGANISATIONS_UI.remove)}</button>}
                  </div>}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>}
      </div>{pager}</Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={say(editWho(edit ? L(edit.short) : ""))}
        footer={<><button onClick={() => setEdit(null)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!f.name.trim()} onClick={() => { if (edit) editOrg(me.actor, edit.id, f); setEdit(null); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.save)}</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className={label} htmlFor="o-name">{say(AD_ORGANISATIONS_UI.legalName)}</label><input id="o-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="o-email">{say(AD_ORGANISATIONS_UI.contactEMail)}</label><input id="o-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="o-cr">{say(DOC.CR.name)}</label><input id="o-cr" value={f.cr} onChange={(e) => setF({ ...f, cr: e.target.value })} className={cx(field, "ltr")} /></div>
          {edit?.kind === "broker"
            ? <div><label className={label} htmlFor="o-bl">{say(DOC.CBL.short)}</label><input id="o-bl" value={f.brokerLicence} onChange={(e) => setF({ ...f, brokerLicence: e.target.value })} className={cx(field, "ltr")} /></div>
            : edit?.kind === "trading" && <div><label className={label} htmlFor="o-il">{say(DOC.IL.name)}</label><input id="o-il" value={f.importLicence} onChange={(e) => setF({ ...f, importLicence: e.target.value })} className={cx(field, "ltr")} /></div>}
          {edit?.kind === "trading" && <div><label className={label} htmlFor="o-cc">{say(AD_ORGANISATIONS_UI.customsCode)}</label><input id="o-cc" value={f.customsCode} onChange={(e) => setF({ ...f, customsCode: e.target.value })} className={cx(field, "ltr")} /></div>}
          <div><label className={label} htmlFor="o-street">{say(AD_ORGANISATIONS_UI.streetAddress)}</label><input id="o-street" value={f.street} onChange={(e) => setF({ ...f, street: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="o-post">{say(AD_ORGANISATIONS_UI.postcode)}</label><input id="o-post" value={f.postCode} onChange={(e) => setF({ ...f, postCode: e.target.value })} className={cx(field, "ltr")} /></div>
          {edit?.kind === "carrier" && <>
            <div><label className={label} htmlFor="o-code">{say(AD_ORGANISATIONS_UI.carrierCode)}</label><input id="o-code" maxLength={4} value={f.carrierCode} onChange={(e) => setF({ ...f, carrierCode: e.target.value.toUpperCase() })} className={cx(field, "ltr font-mono")} /></div>
            <div><label className={label} htmlFor="o-list">{say(AD_ORGANISATIONS_UI.codeList)}</label>
              <Select id="o-list" value={f.carrierProvider} onChange={(e) => setF({ ...f, carrierProvider: e.target.value as "SMDG" | "NMFTA" })} className={field}><option value="SMDG">{say(AD_ORGANISATIONS_UI.smdgShippingLines)}</option><option value="NMFTA">{say(AD_ORGANISATIONS_UI.scacNmftaNvoccs)}</option></Select></div>
            <div className="sm:col-span-2"><label className={label} htmlFor="o-terms">{say(AD_ORGANISATIONS_UI.standardTermsPrintedOnIts)}</label><textarea id="o-terms" rows={3} value={f.terms} onChange={(e) => setF({ ...f, terms: e.target.value })} className={field} /></div>
            <ModesField value={f.modes} onChange={(modes) => setF({ ...f, modes })} />
          </>}
        </div>
        <p className="mt-3 text-[12.5px] text-muted">{say(AD_ORGANISATIONS_UI.forFixingAMistakeOr)}</p>
      </Modal>
      <Modal open={adding} onClose={() => setAdding(false)} title={say(AD_ORGANISATIONS_UI.addACarrierOrAgent)}
        footer={<><button onClick={() => setAdding(false)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!n.en.trim() || !emailOk(n.email)} onClick={() => { addOrg(me.actor, { kind: "carrier", name: { en: n.en, ar: n.ar || n.en, ru: n.ar || n.en }, email: n.email.trim(), country: n.country, city: n.city || undefined, modes: n.modes }); setAdding(false); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.add)}</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="n-en">{say(AD_ORGANISATIONS_UI.nameInEnglish)}</label><input id="n-en" value={n.en} onChange={(e) => setN({ ...n, en: e.target.value })} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="n-ar">{say(AD_ORGANISATIONS_UI.nameInArabic)}</label><input id="n-ar" value={n.ar} onChange={(e) => setN({ ...n, ar: e.target.value })} className={field} /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="n-email">{say(AD_ORGANISATIONS_UI.eMailForDeliveryOrders)}</label><input id="n-email" type="email" value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="n-country">{say(AD_ORGANISATIONS_UI.country)}</label>
            <Select id="n-country" value={n.country} onChange={(e) => setN({ ...n, country: e.target.value })} className={field}>{countriesBy(L).map(([c, x]) => <option key={c} value={c}>{L(x)}</option>)}</Select></div>
          <div><label className={label} htmlFor="n-city">{say(AD_ORGANISATIONS_UI.city)}</label><input id="n-city" value={n.city} onChange={(e) => setN({ ...n, city: e.target.value })} className={field} /></div>
          <ModesField value={n.modes} onChange={(modes) => setN({ ...n, modes })} />
        </div>
      </Modal>
      <Modal open={addingBank} onClose={() => setAddingBank(false)} title={say(AD_ORGANISATIONS_UI.addABank)}
        footer={<><button onClick={() => setAddingBank(false)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!n.en.trim() || !emailOk(n.email)} onClick={() => { const k = isHome(n.country) ? homeBank(n.en) : undefined; addOrg(me.actor, { kind: "bank", name: k ? { ...k.name } : { en: n.en, ar: n.ar || n.en, ru: n.ar || n.en }, email: n.email.trim(), country: n.country, city: n.city || undefined }); setAddingBank(false); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.add)}</button></>}>
        <p className="mb-3 text-[13px] text-muted">{say(AD_ORGANISATIONS_UI.onceItsOnboardingIsDone)}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="k-country">{say(AD_ORGANISATIONS_UI.country)}</label>
            <Select id="k-country" value={n.country} onChange={(e) => setN({ ...n, country: e.target.value, en: isHome(e.target.value) ? banksHere()[0].id : "", ar: "" })} className={field}>{countriesBy(L).map(([c, x]) => <option key={c} value={c}>{L(x)}</option>)}</Select></div>
          {isHome(n.country)
            ? <div><label className={label} htmlFor="k-bank">{say(AD_ORGANISATIONS_UI.bank)}</label>
              <Select id="k-bank" value={n.en} onChange={(e) => setN({ ...n, en: e.target.value })} className={field}>{banksHere().map((x) => <option key={x.id} value={x.id}>{L(x.name)}</option>)}</Select></div>
            : <>
              <div><label className={label} htmlFor="k-en">{say(AD_ORGANISATIONS_UI.nameInEnglish)}</label><input id="k-en" value={n.en} onChange={(e) => setN({ ...n, en: e.target.value })} className={cx(field, "ltr")} /></div>
              <div><label className={label} htmlFor="k-ar">{say(AD_ORGANISATIONS_UI.nameInArabic)}</label><input id="k-ar" dir="rtl" value={n.ar} onChange={(e) => setN({ ...n, ar: e.target.value })} className={field} /></div>
            </>}
          <div className="sm:col-span-2"><label className={label} htmlFor="k-email">{say(AD_ORGANISATIONS_UI.tradeFinanceEMail)}</label><input id="k-email" type="email" value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} className={cx(field, "ltr")} /></div>
        </div>
      </Modal>
      <Modal open={!!body} onClose={() => setBody(null)} title={say(AD_ORGANISATIONS_UI.addAGovernmentAgency)}
        footer={<><button onClick={() => setBody(null)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!body || !emailOk(body.email)} onClick={() => { if (body) addOrg(me.actor, { kind: "agency", body: body.id, email: body.email.trim() }); setBody(null); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.add)}</button></>}>
        <p className="mb-3 text-[13px] text-muted">{agenciesAct() ? say(AD_ORGANISATIONS_UI.itSeesTheFilesWhose)
          : say(AD_ORGANISATIONS_UI.itSeesTheFilesWhose2)}</p>
        {body && <div className="grid gap-3">
          <div><label className={label} htmlFor="b-body">{say(AD_ORGANISATIONS_UI.agency)}</label>
            <Select id="b-body" value={body.id} onChange={(e) => setBody({ ...body, id: e.target.value })} className={field}>{offBodies.map((x) => <option key={x.id} value={x.id}>{L(bodyName(x.id))}</option>)}</Select></div>
          <div><label className={label} htmlFor="b-email">{say(AD_ORGANISATIONS_UI.itsContactEMail)}</label><input id="b-email" type="email" value={body.email} onChange={(e) => setBody({ ...body, email: e.target.value })} className={cx(field, "ltr")} /></div>
        </div>}
      </Modal>
      <Modal open={!!at} onClose={() => setAt(null)} title={say(addPersonAtWords(at ? L(at.short) : ""))}
        footer={<><button onClick={() => setAt(null)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!m.name.trim() || !emailOk(m.email)} onClick={() => { if (at) addPersonAt(me.actor, at.id, { name: m.name, email: m.email.trim(), title: m.title || undefined, post: at.kind === "customs" && m.post ? m.post : undefined }); setAt(null); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.addAndInvite)}</button></>}>
        <p className="mb-3 text-[13px] text-muted">{say(AD_ORGANISATIONS_UI.theyGetAnInvitationBy)}{(at?.kind === "bank" || at?.kind === "carrier") && (!at.member || at.verified !== "verified") ? say(opensAccountWords(at.short)) : ""}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="m-name">{say(AD_ORGANISATIONS_UI.fullName)}</label><input id="m-name" value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="m-email">{say(AD_ORGANISATIONS_UI.workEMail)}</label><input id="m-email" type="email" value={m.email} onChange={(e) => setM({ ...m, email: e.target.value })} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="m-title">{say(AD_ORGANISATIONS_UI.title)}</label><input id="m-title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} className={field} /></div>
          {at?.kind === "customs" && <div><label className={label} htmlFor="m-post">{say(AD_ORGANISATIONS_UI.customsPost)}</label>
            <Select id="m-post" value={m.post} onChange={(e) => setM({ ...m, post: e.target.value })} className={field}>
              {Object.entries(POSTS).map(([k, x]) => <option key={k} value={k}>{L(x.name)}</option>)}<option value="">{say(AD_ORGANISATIONS_UI.preArrivalDeskAllPosts)}</option>
            </Select></div>}
        </div>
      </Modal>
      <Modal open={!!suspend} onClose={() => setSuspend(null)} title={say(suspendWho(suspend ? L(suspend.short) : ""))}
        footer={<><button onClick={() => setSuspend(null)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!why.trim()} onClick={() => { if (suspend) suspendOrg(me.actor, suspend.id, why); setSuspend(null); }} className={btn.danger}>{say(AD_ORGANISATIONS_UI.suspend)}</button></>}>
        <p className="mb-3 text-[13px] text-muted">{say(AD_ORGANISATIONS_UI.itsPeopleCanTAct)}</p>
        <label className={label} htmlFor="o-why">{say(AD_ORGANISATIONS_UI.reason)}</label>
        <input id="o-why" value={why} onChange={(e) => setWhy(e.target.value)} className={field} placeholder={say(AD_ORGANISATIONS_UI.eGCommercialRegistrationExpired)} />
      </Modal>
      <Modal open={!!crew} onClose={() => setCrew(null)} title={say(peopleAtWords(crew ? L(crew.short) : ""))}
        footer={<button onClick={() => setCrew(null)} className={btn.secondary}>{say(AD_ORGANISATIONS_UI.close)}</button>}>
        <ul className="divide-y divide-line text-[13px]">
          {crew && Object.values(st.people).filter((p) => p.org === crew.id && !p.left).map((p) => (
            <li key={p.id} className="flex items-start justify-between gap-3 py-2.5">
              <div className="min-w-0"><div className="font-medium">{L(p.name)}</div><div className="text-muted">{L(p.role)}{p.post && POSTS[p.post] ? ` · ${L(POSTS[p.post].name)}` : ""}</div><div className="ltr text-start text-[12px] text-faint">{p.email}</div></div>
              {canRemovePersonAt(st, me.actor, crew.id, p.id) && (leaving === p.id
                ? <span className="flex shrink-0 gap-3"><button onClick={() => setLeaving("")} className="font-medium text-muted">{say(AD_ORGANISATIONS_UI.keep)}</button><button onClick={() => { removePersonAt(me.actor, crew.id, p.id); setLeaving(""); }} className="font-medium text-bad">{say(AD_ORGANISATIONS_UI.removeAccess)}</button></span>
                : <button onClick={() => setLeaving(p.id)} className="shrink-0 font-medium text-muted hover:text-bad">{say(AD_ORGANISATIONS_UI.remove)}</button>)}
              {erasing?.id !== p.id && <button onClick={() => setErasing({ id: p.id, why: "" })} className="shrink-0 font-medium text-muted hover:text-bad">{say(AD_ORGANISATIONS_UI.deleteAccount)}</button>}
            </li>
          ))}
          {crew && erasing && st.people[erasing.id]?.org === crew.id && (
            <li className="space-y-2 py-3">
              <label className={label} htmlFor="p-erase">{say(whyDeletedWords(L(st.people[erasing.id].name)))}</label>
              <input id="p-erase" value={erasing.why} onChange={(e) => setErasing({ ...erasing, why: e.target.value, problem: undefined })} className={field} placeholder={say(AD_ORGANISATIONS_UI.eGAskedByE)} />
              {erasing.problem && <p role="alert" className="text-[12.5px] text-bad">{erasing.problem}</p>}
              <p className="text-[12px] text-muted">{say(AD_ORGANISATIONS_UI.everySeatTheAccountHolds)}</p>
              <span className="flex gap-3"><button onClick={() => setErasing(null)} className="font-medium text-muted">{say(AD_ORGANISATIONS_UI.keep)}</button><button disabled={!erasing.why.trim()} onClick={() => void erase()} className="font-medium text-bad disabled:opacity-50">{say(AD_ORGANISATIONS_UI.deleteTheAccount)}</button></span>
            </li>
          )}
        </ul>
      </Modal>
      <Modal open={!!remove} onClose={() => setRemove(null)} title={say(removeFromSilaWords(remove ? L(remove.short) : ""))}
        footer={<><button onClick={() => setRemove(null)} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!why.trim()} onClick={() => { if (remove) removeOrg(me.actor, remove.id, why); setRemove(null); }} className={btn.danger}>{say(AD_ORGANISATIONS_UI.remove)}</button></>}>
        <p className="mb-3 text-[13px] text-muted">{say(AD_ORGANISATIONS_UI.itGoesFromEveryList)}</p>
        <label className={label} htmlFor="o-rm">{say(AD_ORGANISATIONS_UI.reason)}</label>
        <input id="o-rm" value={why} onChange={(e) => setWhy(e.target.value)} className={field} placeholder={say(AD_ORGANISATIONS_UI.eGRegisteredByMistake)} />
      </Modal>
    </>
  );
}

/** The modes of transport a carrier or agent serves: files of other modes don't offer it. None ticked: any. */
function ModesField({ value, onChange }: { value: Mode[]; onChange: (v: Mode[]) => void }) {
  const { L } = useT();
  const say = useSay();
  return (
    <fieldset className="sm:col-span-2">
      <legend className={label}>{say(AD_ORGANISATIONS_UI.modesOfTransportItServes)}</legend>
      <div className="flex flex-wrap gap-4">
        {MODES.map((m) => (
          <label key={m} className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={value.includes(m)} onChange={(e) => onChange(e.target.checked ? [...value, m] : value.filter((x) => x !== m))} />
            {L(MODE[m])}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
