"use client";
import { CHECKLIST_UI, PAPER_UI } from "@/lib/sila/doc-ui";
import { agenciesOn } from "@/lib/sila/env";
import { Explain } from "./explain";
import { knownLaterWords, BULK_CARGO, forwarderArrangesWords } from "@/lib/sila/mode-words";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, FilePlus2, Plane, Ship, TrainFront, Truck } from "lucide-react";
import { useT } from "../i18n-provider";
import { OrgLine, StillNeeded, useSay, useTx } from "./bits";
import { autoSendWords, dealMeansWords, openingWords, wizardWords, orderGoesWords, otherSuppliersWords, SUPPLIERS_SHOWN } from "@/lib/sila/goods-words";
import { GoodsPicker, useTariff } from "./tariff-codes";
import { btn, Card, CardHeader, cx, field, label, PageHeader, Select } from "../ui";
import { type Bi, lowerFirst, listBi } from "@/lib/i18n";
import { billChoices, billHint, countriesBy, COUNTRY, DOC, docOn, dueWords, MODE, MODE_WAY, openingPlace, originGroup, PAYMENTS, postChoiceName, RULES } from "@/lib/sila/catalog";
import { customsSide, packingKept, ruleOptional } from "@/lib/sila/engine";
import { citeText } from "@/lib/sila/law";
import { buyerCarries } from "@/lib/sila/incoterms";
import { currencies } from "@/lib/sila/tariff";
import { useMe } from "@/lib/sila/me";
import { clearDraft, draftKey, loadDraft, saveDraft } from "@/lib/drafts";
import { pinKey } from "@/lib/live/keys";
import { appointBroker, appointBrokerByEmail, createShipment, inviteOrg, signedAct } from "@/lib/sila/store";
import { SignDrawer } from "../sign-drawer";
import { emptyForm, isEmail, type Other, postGroups, SEVERAL, STEP_NAME, transportDoc, type WizardForm as Form, wizardModel } from "@/lib/sila/wizard-page";
import type { Mode, Org, Payment, Shipment, State } from "@/lib/sila/types";
import { financeable, MAX_OTHER_SUPPLIERS, throughBanks } from "@/lib/sila/types";
import { autoRoute, clientOffSila } from "@/lib/sila/view";
import { partyLabel } from "./release";
import { HOME } from "@/lib/sila/home";
import { packingAskedWords } from "@/lib/sila/doc-words";
import { supplierClearsWords } from "@/lib/sila/file-words";
import { WIZARD_UI } from "@/lib/sila/wizard-ui";
import { FINANCE_UI } from "@/lib/sila/finance-ui";
import { msg, renderBi } from "@/lib/sila/msg";
import { canTopUp, opensFor, opensOn } from "@/lib/sila/policy";
import Link from "next/link";
import { UI, APPOINTMENT } from "@/lib/sila/ui-words";
import { NewCompanyFields } from "./new-company";

const MODES: { k: Mode; icon: typeof Ship; name: Bi }[] = [
  { k: "sea", icon: Ship, name: MODE.sea }, { k: "air", icon: Plane, name: MODE.air }, { k: "land", icon: Truck, name: MODE.land }, { k: "rail", icon: TrainFront, name: MODE.rail },
];

/** A fresh form for each company (Sila's admin moves between parties), carrying on with that company's draft. */
export function NewShipment() {
  const me = useMe();
  // a customs representative opens a file for its client: /broker/new/?client=<id>
  const client = useSearchParams().get("client") ?? "";
  if (!me) return null;
  if (me.org.kind === "broker" && !client) return <ClientPick />;
  return <Wizard key={`${me.org.id}.${client}`} client={client} />;
}

/** The customs representative's clients it may open a shipment for, the one the shipment is for picked first. */
function ClientPick() {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  if (!me) return null;
  const ids = [...new Set(me.st.mandates.filter((m) => m.broker === me.org.id && m.state === "active").map((m) => m.importer))].filter((id) => opensFor(me.st, me.actor, id) && me.st.orgs[id]);
  return (
    <div className="mx-auto max-w-[640px]">
      <PageHeader title={say(WIZARD_UI.newShipment)} sub={say(WIZARD_UI.chooseTheClient)} />
      {ids.length === 0 ? <Card className="p-8 text-center text-muted">{say(WIZARD_UI.noClientsToOpenFor)}</Card> : (
        <Card className="divide-y divide-line">
          {ids.sort((x, y) => L(me.st.orgs[x].short).localeCompare(L(me.st.orgs[y].short))).map((id) => (
            <Link key={id} href={`/broker/new/?client=${id}`} className="flex min-w-0 items-center justify-between gap-3 px-5 py-3.5 text-[14px] hover:bg-surface-solid/60">
              <span className="flex min-w-0 font-medium text-fg"><OrgLine org={me.st.orgs[id]} /></span><ArrowRight className="size-4 shrink-0 text-muted" />
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}

/**
 * Open a shipment in short steps, asking only what an importer knows on the day it orders: who is sending it, what the
 * goods are (their lines in the ТН ВЭД, from which the approvals follow), the deal as the proforma states it (how
 * the goods travel, the delivery terms, how the supplier is paid), where they arrive, and who clears them. Dates and
 * the place of loading aren't asked: nobody knows them before the goods are booked, and the booking and the transport
 * document give them. Nothing is assumed:
 * the documents it will need follow each answer as it is given. The importer opens a shipment and names its broker on the
 * last step; its customs representative may open one for it instead (`client`), under the appointment in force or the
 * contract it recorded, and then there is no broker step: the file is its own to clear (ТК ЕАЭС ст. 401, 405; the owner,
 * 15 December).
 */
function Wizard({ client }: { client: string }) {
  const me = useMe();
  // the opening for a client: kept apart from the broker's other clients' drafts
  const byBroker = !!me && !!client && me.org.kind === "broker";
  const dk = me ? (byBroker ? `${me.org.id}.for.${client}` : me.org.id) : "";
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const router = useRouter();
  const [saved] = useState(() => (me ? loadDraft<Form>(dk) : null));
  const opening = useRef(false);
  // the key the file opens with, the draft's: the same draft open in another tab opens the same file (LB-18)
  const [opensWith, setOpensWith] = useState(() => (me ? draftKey(dk) : ""));
  const [busy, setBusy] = useState(false);
  const [resumed, setResumed] = useState(!!saved);
  const [step, setStep] = useState(saved?.step ?? 0);
  const [needs, setNeeds] = useState(false);
  const [sign, setSign] = useState(false);
  const [supQuery, setSupQuery] = useState("");
  const [f, setF] = useState<Form>(() => ({ ...emptyForm(), ...(saved?.f ?? {}) }));
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }));
  useTariff();
  const org = dk;
  // kept as it is answered, so leaving the form and coming back carries on
  useEffect(() => { if (org && (f.exporter || f.codes.length)) saveDraft(org, { f, step }); }, [org, f, step]);

  const st = me?.st;
  if (!me || !st) return null;
  if (byBroker ? !opensFor(st, me.actor, client) : me.org.profile !== "importer") return <Card className="p-8 text-center text-muted">{say(byBroker ? WIZARD_UI.openForClientsYouRepresent : WIZARD_UI.shipmentsAreOpenedByThe)}</Card>;

  const importer = byBroker ? client : me.org.id;
  // the form's answers as data (wizard-page.ts): what each step asks, whether it is answered, the documents the file needs
  const { supplierOff, union, noPost, keys, last, exporters, usual, allSuppliers, suppliers, pw, forwarders, brokers, ownBrokers, invited, pick, mandate, broker, awaited, mail, onSila, mailedYours, signing, byEmail, signs, covering, others, otherHome, goods, supplierCountry, claims, country, group, asksFrom, leaves, zone, barred, mode, posts, post, terms, incoterm, arranging, carriers, newFwd, clrPick, telex, bulk, multimodal, partsQ, partsMany, parts, credits, drawing, fwdPick, supplierEmail, draft, payBi, checklist, optional, required, asking, unnamedAgent, sections, fromSupplier, fwdAsk, valid, found, conditions, amount, valueBad, fee } = wizardModel(st, importer, f, supQuery, byBroker ? me.org.id : undefined);
  // Sila's fee for opening the file, while it is on (decision В-41): shown before the file opens, and the opening carries it
  const due = fee && "rub" in fee ? fee : undefined;
  const m = (x: Parameters<typeof renderBi>[0]) => say(renderBi(x));
  const at = keys[step];
  // (the parties by name, in the reader's language)
  const setOther = (k: number, x: Partial<Other>) => set({ others: others.map((o, j) => (j === k ? { ...o, ...x } : o)) });
  const ow = otherSuppliersWords(L(st.orgs[f.exporter]?.short ?? { en: f.newName.trim() }));
  const supplierName = f.exporter === "__new" ? f.newName.trim() : L(st.orgs[f.exporter]?.short ?? { en: "", ru: "" });
  const otherName = (k: number) => { const o = others[k]; return !o ? "" : o.exporter === "__new" ? o.newName.trim() : L(st.orgs[o.exporter]?.short ?? { en: "", ru: "" }); };
  const fwdName = fwdPick === "__new" ? f.fwdName.trim() : fwdPick ? L(st.orgs[fwdPick]?.short ?? { en: "", ru: "" }) : "";

  // `appointing`: the brokerage whose appointment was just signed, given the file as it opens (or the
  // file waits for its answer)
  // (once: a second press while the file is opening does nothing, and the draft goes as the file is asked for, so a page
  // closed before Sila answers doesn't offer the same shipment to open again; the test platform, 10 November)
  const open = async (appointing?: { broker?: string; email?: string; share: boolean }) => {
    if (opening.current) return;
    opening.current = true; setBusy(true);
    try { await opened(appointing); } finally { opening.current = false; setBusy(false); }
  };
  const opened = async (appointing?: { broker?: string; email?: string; share: boolean }) => {
    // (an invitation that didn't go through, as a session that ended, stops here: its own reason stays on screen, never
    // the opening's "pick the supplier" over it; manual run 05)
    const exporter = f.exporter === "__new" ? await inviteOrg(me.actor, f.newName.trim(), f.newCountry, f.newEmail.trim()) : f.exporter;
    if (f.exporter === "__new" && !exporter) return;
    const forwarder = fwdPick === "__new" ? await inviteOrg(me.actor, f.fwdName.trim(), f.fwdCountry, f.fwdEmail.trim(), "forwarder") : fwdPick || undefined;
    if (fwdPick === "__new" && !forwarder) return;
    // further suppliers: a new one invited by its e-mail, as the first
    const more: { exporter: string; codes: string[]; origin?: string }[] = [];
    for (const o of others) {
      const ex = o.exporter === "__new" ? await inviteOrg(me.actor, o.newName.trim(), o.newCountry, o.newEmail.trim()) : o.exporter;
      if (!ex) return;
      more.push({ exporter: ex, codes: o.codes, ...(o.origin ? { origin: o.origin } : {}) });
    }
    // the broker invited: Sila e-mails it, and the file waits for it: it goes to it once it has registered and the
    // importer signed its appointment
    const waiting = appointing ? undefined : awaited || undefined;
    const to = appointing ? undefined : broker || (mailedYours ? onSila : "") || undefined;
    // the goods' lines stand in for the invoice's until the supplier sends it; their name and kind come from the tariff
    clearDraft(dk);
    pinKey("createShipment", opensWith);
    const id = await createShipment(me.actor, {
      ...(byBroker ? { importer } : {}), mode: mode!, country, from: leaves || undefined, post, exporter, forwarder, broker: to, ...(!to && waiting ? { awaitingBroker: waiting } : {}),
      // (the rule alone: the place follows from it as the file opens, catalog.ts openingPlace)
      currency: f.currency, incoterm: f.namedPlace?.trim() && !buyerCarries(incoterm) ? `${incoterm} ${f.namedPlace.trim()}` : incoterm, codes: f.codes, ...(f.products?.length ? { products: f.products } : {}), value: amount || undefined, ...(due ? { fee: due.rub } : {}),
      // with a broker still to accept, the file is shared once they do
      // (a broker invited now: its appointment, signed once it registers, carries the consent)
      // (the clearance left to another party: the importer's own answer, for the broker it names)
      share: arranging ? f.share : (!!to || !!waiting) && f.share && (pick === "invite" || !!mandate?.shareWithCustoms), payment: (f.payment || undefined) as Payment | undefined,
      ...(f.payment === "cad" ? { collection: f.collection ?? "dp" } : {}),
      ...(mode === "sea" && f.bill ? { billKind: f.bill } : {}),
      ...(telex ? { telex: true } : {}),
      ...(drawing ? { credit: drawing.file } : {}),
      ...(f.financing && financeable(f) ? { financing: f.financing } : {}),
      ...(bulk ? { bulk: true } : {}),
      ...(multimodal ? { multimodal: true } : {}),
      ...(parts ? { parts } : {}),
      ...(f.auto ? { autoRelease: true } : {}),
      ...(more.length ? { others: more } : {}),
      ...(optional.some((r) => asking(r.id)) ? { asked: optional.filter((r) => asking(r.id)).map((r) => r.id) } : {}),
      // the clearance left to another party: a forwarder or line on Sila by its id, a new one by its e-mail
      ...(arranging ? { clearance: { as: arranging, ...(arranging === "supplier" ? {} : { org: clrPick === "__fwd" ? forwarder! : clrPick === "__new" ? { name: f.clrName!.trim(), email: f.clrEmail!.trim(), country: f.clrCountry! } : clrPick }) } } : {}),
    });
    // (not opened: the draft is kept, to try again)
    if (!id) { saveDraft(dk, { f, step }); setOpensWith(draftKey(dk, true)); return; }
    if (appointing?.email) await appointBrokerByEmail(me.actor, appointing.email, appointing.share, id);
    else if (appointing?.broker) await appointBroker(me.actor, appointing.broker, appointing.share, id);
    clearDraft(dk);
    router.push(byBroker ? `/broker/file/?id=${id}` : `/trade/shipment/?id=${id}`);
  };
  // a broker appointed now: the signature first, then the file opens and goes to them
  const submit = () => (signs || byEmail ? setSign(true) : open());

  // (min-w-0: a long company name is cut short inside its choice, never widens a phone's page, 7 November)
  const choice = (on: boolean) => cx("min-w-0 rounded-xl border px-4 py-3 text-start text-[13.5px] transition", on ? "border-sea-400 bg-white shadow-[0_8px_24px_-16px_rgb(6_18_42/0.35)] ring-2 ring-sea-400/20" : "border-line bg-surface-solid/60 hover:border-line-strong");
  const termButton = (t: { k: string; hint: Bi }) => (
    <button key={t.k} onClick={() => set({ incoterm: t.k })} aria-pressed={incoterm === t.k} className={choice(incoterm === t.k)}>
      <span className="ltr block font-medium text-fg">{t.k}</span><span className="mt-0.5 block text-[12px] text-muted">{L(t.hint)}</span>
    </button>
  );
  const sub = tx(knownLaterWords(mode).en, knownLaterWords(mode).ru);
  // where documents would go if they were sent on automatically: each party, with what it uses (the parties the file
  // will name stand in under their own ids, so a new supplier or forwarder, or a broker still to accept, shows by name)
  const willShare = f.share && (mandate ? !!mandate.shareWithCustoms : mailedYours ? !!brokers.find((m) => m.broker === onSila)?.shareWithCustoms : signing || byEmail ? f.shareNew : false);
  const stand = (id: string, en: string, kind: Org["kind"]) => ({ [id]: { ...(st.orgs[id] ?? {}), id, kind, short: { en }, name: { en } } as Org });
  const pst = { ...st, orgs: { ...st.orgs,
    ...stand("__broker", broker ? L(st.orgs[broker].short) : say(WIZARD_UI.yourBroker), "broker"),
    ...(f.exporter === "__new" ? stand("__new_supplier", f.newName.trim() || WIZARD_UI.yourSupplier.en, "trading") : {}),
    ...(fwdPick === "__new" ? stand("__new_forwarder", f.fwdName.trim() || say(WIZARD_UI.yourForwarder), "trading") : {}),
  } } as State;
  const pv: Shipment = { ...draft, broker: pick && pick !== "later" ? "__broker" : undefined, checklist, customs: { ...customsSide(draft), shared: willShare } };
  // customs and the agencies are decided once, by letting customs see the file: they get what they use either way
  const sendsTo = autoRoute(pst, pv, [pv.broker, pv.exporter, pv.forwarder].filter((o): o is string => !!o));
  const brokerName = signing ? L(st.orgs[signing]?.short ?? { en: "", ru: "" }) : byEmail ? mail : broker || awaited ? L(st.orgs[broker || awaited]?.short ?? { en: "", ru: "" }) : "";

  // each way of paying on this deal: when the supplier is paid and how the original documents reach the importer. Under
  // EXW the importer's own forwarder issues the transport document, so a bank can't take it from the supplier.
  const payHint = (k: Payment): string => {
    const exw = incoterm === "EXW" && (k === "cad" || k === "lc");
    // the heading names the supplier: the options say "the supplier"
    const h = k === "advance" ? say(byBroker ? WIZARD_UI.forClientPayBefore : WIZARD_UI.youPayTheSupplierBefore)
      : k === "open" ? say(byBroker ? WIZARD_UI.forClientPayAfter : WIZARD_UI.youPayTheSupplierAn)
      : k === "cad" ? say(byBroker ? WIZARD_UI.forClientCollection : WIZARD_UI.theSupplierSBankSends)
      : k === "ncv" ? say(byBroker ? WIZARD_UI.samplesForTheClient : WIZARD_UI.samplesOrGoodsReplacedFree)
      : say(byBroker ? WIZARD_UI.forClientCredit : WIZARD_UI.yourBankOpensALetter);
    return exw ? `${h} ${say(WIZARD_UI.unusualWithExwTheTransport)}` : h;
  };

  // what this deal means for the file: who books the transport, whether a bank is in it, how the originals travel (goods-words.ts)
  const supplierBi = f.exporter === "__new" ? { en: f.newName.trim() } : st.orgs[f.exporter]?.short;
  const means = dealMeansWords({ incoterm, payment: f.payment as Payment | "", collection: f.collection, drawing, financing: f.financing || undefined, mode, bill: f.bill, telex, multimodal, bulk }, supplierBi, byBroker, supplierOff);
  // a bank holds title to the goods through the documents: under a credit or a collection
  const banks = throughBanks(f);

  // where the goods were made: from the supplier's country, or (a broker opening the file, with no supplier) stated
  const originField = (
    <div className="mt-4 grid gap-1.5 sm:max-w-sm">
      <label className={cx(label, "mb-0")} htmlFor="origin">{say(WIZARD_UI.goodsMadeIn)}</label>
      <Select id="origin" value={country} onChange={(e) => set({ origin: e.target.value === supplierCountry && !claims ? "" : e.target.value })} className={field}>
        {!country && <option value="" disabled>{say(UI.choose)}</option>}
        {countriesBy(L, [HOME.country]).map(([k, n]) => <option key={k} value={k}>{L(n)}</option>)}
      </Select>
      {!country && claims && <p className="text-[12px] text-muted">{say(WIZARD_UI.whereTheGoodsWereMade)}</p>}
      {barred && <p role="alert" className="text-[12px] text-bad">{L(barred.what)} ({L(citeText(barred.cite))}).</p>}
      {group && !barred && (() => {
        // the origin's certificate, as its rule states it: the EAEU's or the Arab one for duty-free entry; for other goods
        // none, the supplier's invoice stating the origin with its certification (ТК ЕАЭС ст. 108)
        const r = group === "other" ? undefined : RULES.find((x) => x.layer === "origin" && x.type === "COO" && x.when.origin === group);
        return r ? <p className="text-[12px] text-muted">{L(r.label ?? DOC.COO.name)}: {lowerFirst(L(r.note))}.</p>
          : group === "other" ? <p className="text-[12px] text-muted">{say(WIZARD_UI.noCertificateOfOriginThe)}</p> : null;
      })()}
      {asksFrom && !barred && <div className="mt-3 grid gap-1.5">
        <label className={cx(label, "mb-0")} htmlFor="leaves">{say(WIZARD_UI.whereDoTheGoodsShip)}</label>
        <Select id="leaves" value={leaves} onChange={(e) => set({ leaves: e.target.value })} className={field}>
          {!leaves && <option value="" disabled>{say(UI.choose)}</option>}
          {countriesBy(L, [HOME.country]).map(([k, n]) => <option key={k} value={k}>{L(n)}</option>)}
        </Select>
        {zone && <p className="text-[12px] text-muted">{say(wizardWords.fromZone(zone))}</p>}
      </div>}
    </div>
  );
  return (
    <>
      <PageHeader title={say(WIZARD_UI.newShipment)} sub={byBroker ? `${say(WIZARD_UI.client)}: ${L(st.orgs[importer]?.short ?? { en: "" })}. ${sub}` : sub} />
      {resumed && (
        <p className="-mt-2 mb-4 text-[13px] text-muted">{(() => {
          // what is already chosen, so the draft picked up is the one meant
          return say(wizardWords.carryingOn({ supplier: supplierBi, goods: f.codes.length ? goods : undefined, way: mode ? MODE_WAY[mode] : undefined, terms: incoterm || undefined, payment: payBi }));
        })()}{" "}
          <button onClick={() => { clearDraft(dk); setOpensWith(draftKey(dk, true)); setF(emptyForm()); setStep(0); setResumed(false); }} className="font-medium text-accent-text hover:underline">{say(WIZARD_UI.startOver)}</button></p>
      )}

      <p className="mb-2 text-[13px] font-semibold sm:hidden">{say(wizardWords.stepOf(step + 1, keys.length, STEP_NAME[keys[step]]))}</p>
      <ol className={cx("mb-5 grid gap-1.5 sm:gap-2", keys.length === 4 ? "grid-cols-4" : "grid-cols-5")} aria-label={say(WIZARD_UI.steps)}>
        {keys.map((k, i) => (
          <li key={i}>
            <button disabled={i === step || !(i < step || valid.slice(0, i).every(Boolean))} aria-current={i === step ? "step" : undefined} aria-label={L(STEP_NAME[k])} onClick={() => setStep(i)} className="block w-full text-start disabled:cursor-default max-sm:py-3">
              <span className={cx("block h-1 rounded-full", i < step ? "bg-sea-500" : i === step ? "bg-sea-300" : "bg-line-strong")} />
              <span className={cx("mt-1.5 flex items-center gap-1 text-[12.5px] max-sm:hidden", i === step ? "font-semibold text-fg" : i < step ? "text-muted" : "text-faint")}>{i < step && <Check className="size-3.5 shrink-0 text-sea-500 max-sm:hidden" />}<span className="truncate">{L(STEP_NAME[k])}</span></span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="p-5 sm:p-6">
          {at === "supplier" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[17px] font-semibold">{say(byBroker ? WIZARD_UI.whoIsTheClientsSupplier : WIZARD_UI.whoIsYourSupplier)}</h2>
                <p className="mt-1 text-[13px] text-muted">{say(WIZARD_UI.theCompanySellingYouThe)}</p>
                {allSuppliers.length > SUPPLIERS_SHOWN && <div className="mt-3">
                  <label className="sr-only" htmlFor="sup-search">{say(pw.search)}</label>
                  <input id="sup-search" type="search" autoComplete="off" value={supQuery} onChange={(e) => setSupQuery(e.target.value)} className={field} placeholder={say(pw.placeholder)} />
                  {(supQuery.trim() ? (found.length ? undefined : pw.none) : pw.recent) && <p className="mt-1 text-[12px] text-muted">{say((supQuery.trim() ? pw.none : pw.recent)!)}</p>}
                </div>}
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button onClick={() => set({ exporter: "__new", origin: "", leaves: "" })} aria-pressed={f.exporter === "__new"} className={choice(f.exporter === "__new")}>
                    <span className="font-medium text-fg">{say(WIZARD_UI.aNewSupplier)}</span>
                    <span className="mt-0.5 block text-[12px] text-muted">{say(WIZARD_UI.itGetsASecureLink)}</span>
                  </button>
                  {suppliers.map((o) => (
                    <button key={o.id} onClick={() => set({ exporter: o.id, origin: "", leaves: "" })} aria-pressed={f.exporter === o.id} className={choice(f.exporter === o.id)}>
                      <OrgLine org={o} className="font-medium text-fg" />
                      <span className="mt-0.5 block text-[12px] text-muted">{L(COUNTRY[o.country] ?? { en: o.country })}{usual.has(o.id) ? say(WIZARD_UI.onYourEarlierShipments) : ""}{o.member ? "" : say(WIZARD_UI.notOnSilaYet)}</span>
                      {!o.member && o.email && <span className="ltr mt-0.5 block truncate text-[12px] text-faint">{o.email}</span>}
                    </button>
                  ))}
                </div>
                {f.exporter === "__new" && (
                  <NewCompanyFields id="new" className="mt-3" value={{ name: f.newName, email: f.newEmail, country: f.newCountry }} onChange={(v) => set({ newName: v.name, newEmail: v.email, newCountry: v.country })}
                    nameLabel={say(WIZARD_UI.supplierSCompanyName)} emailLabel={say(WIZARD_UI.supplierEmailOptional)} except={[HOME.country]} />
                )}
                {f.exporter && originField}
              </div>
            </div>
          )}

          {at === "goods" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[17px] font-semibold">{say(byBroker ? WIZARD_UI.whatIsTheClientImporting : WIZARD_UI.whatAreYouImporting)}</h2>
                <p className="mt-1 text-[13px] text-muted">{say(WIZARD_UI.pickTheGoodsInTnved)}</p>
                {others.length > 0 && <h3 className="mt-4 text-[13px] font-semibold text-fg">{say(ow.firstGoods)}</h3>}
                <div className="mt-3"><GoodsPicker union={union} codes={f.codes} onChange={(codes) => set({ codes })} products={f.products} onProducts={(products) => set({ products })} label={f.codes.length ? say(WIZARD_UI.addMoreGoods) : say(WIZARD_UI.findTheGoods)} /></div>
                {/* a prohibition is said at once; the other conditions open on demand: the badge under the code and the documents
                    on the right already say what is needed (the owner, 18 December) */}
                {conditions.filter((r) => r.kind === "prohibition").map((r) => <p key={r.id} role="alert" className="mt-2 text-[12px] text-bad">{L(r.what)} ({L(citeText(r.cite))}).{r.onList && <> {L(r.onList)}.</>}</p>)}
                {conditions.some((r) => r.kind !== "prohibition") && <details className="mt-2 text-[12px]">
                  <summary className="cursor-pointer text-muted">{say(WIZARD_UI.lawOnTheseGoods)}</summary>
                  {conditions.filter((r) => r.kind !== "prohibition").map((r) => <p key={r.id} className="mt-1 text-fg">{L(r.what)} ({L(citeText(r.cite))}).{r.onList && <> {L(r.onList)}.</>}</p>)}
                </details>}
                {/* equipment that may come disassembled: asked here, with the codes, never later in the file (ОПИ 2а; 289-ФЗ ст. 392 ч. 3; the owner, 17 December) */}
                {partsQ && <label className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-fg">{say(CHECKLIST_UI.partsOf)}
                  <Select value={parts ?? ""} onChange={(e) => set({ parts: e.target.value as never })} className={cx(field, "w-auto py-1")}>
                    <option value="">{say(CHECKLIST_UI.partsNo)}</option>
                    <option value="one">{say(CHECKLIST_UI.partsOne)}</option>
                    {partsMany && <option value="several">{say(CHECKLIST_UI.partsSeveral)}</option>}
                    {partsMany && <option value="last">{say(CHECKLIST_UI.partsLast)}</option>}
                  </Select></label>}
              </div>
              {/* goods from further suppliers, loaded together: each supplier with its goods from the tariff (the owner, 6 November) */}
              <div>
                {/* (opens on demand: the title and its line only once a further supplier is on the form) */}
                {others.length > 0 && <><h3 className="text-[14px] font-semibold text-fg">{say(ow.title)}</h3>
                <p className="mb-3 mt-1 text-[12.5px] text-muted">{say(ow.hint)}</p></>}
                {others.map((o, k) => (
                  <div key={k} className="mb-3 rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Select aria-label={say(ow.which)} value={o.exporter} onChange={(e) => setOther(k, { exporter: e.target.value })} className={cx(field, "min-w-0 flex-1")}>
                        <option value="" disabled>{say(ow.which)}</option>
                        {exporters.filter((x) => x.id !== f.exporter).map((x) => <option key={x.id} value={x.id}>{L(x.short)}</option>)}
                        <option value="__new">{say(ow.newOne)}</option>
                      </Select>
                      <button onClick={() => set({ others: others.filter((_, j) => j !== k) })} className={cx(btn.ghost, "px-3 py-1.5")}>{say(ow.remove)}</button>
                    </div>
                    {o.exporter === "__new" && (
                      <NewCompanyFields id={`other-${k}`} className="mt-2" value={{ name: o.newName, email: o.newEmail, country: o.newCountry }} onChange={(v) => setOther(k, { newName: v.name, newEmail: v.email, newCountry: v.country })}
                        emailLabel={say(WIZARD_UI.supplierEmailOptional)} nameLabel={say(WIZARD_UI.companyName)} except={[HOME.country]} />
                    )}
                    <div className="mt-2 max-w-sm">
                      <Select aria-label={say(ow.madeIn)} value={o.origin ?? ""} onChange={(e) => setOther(k, { origin: e.target.value || undefined })} className={field}>
                        <option value="" disabled={!!otherHome(o) && originGroup(otherHome(o)) !== "other"}>{originGroup(otherHome(o)) === "other" ? say(ow.madeInOwn) : say(ow.madeIn)}</option>
                        {countriesBy(L, [HOME.country]).map(([c, n]) => <option key={c} value={c}>{L(n)}</option>)}
                      </Select>
                    </div>
                    <div className="mt-3"><GoodsPicker id={`goods-search-${k + 2}`} codes={o.codes} onChange={(codes) => setOther(k, { codes })} products={f.products} onProducts={(products) => set({ products })} label={say(o.codes.length ? ow.moreGoods : ow.goods)} /></div>
                  </div>
                ))}
                {others.length < MAX_OTHER_SUPPLIERS && <button onClick={() => set({ others: [...others, { exporter: "", newName: "", newEmail: "", newCountry: "", codes: [] }] })} className={cx(btn.secondary, "px-3 py-1.5")}>{say(ow.add)}</button>}
              </div>
              <div className="max-w-sm"><label className={label} htmlFor="value">{say(fee ? (others.length ? WIZARD_UI.approximateValueAll : WIZARD_UI.approximateValue) : others.length ? WIZARD_UI.approximateValueAllIfYouKnow : WIZARD_UI.approximateValueIfYouKnow)}</label><div className="flex gap-2"><Select value={f.currency} onChange={(e) => set({ currency: e.target.value })} className={cx(field, "w-24")} aria-label={say(WIZARD_UI.currency)}>{currencies().map((c) => <option key={c}>{c}</option>)}</Select><input id="value" value={f.value} onChange={(e) => set({ value: e.target.value })} inputMode="decimal" aria-invalid={valueBad} aria-describedby={valueBad ? "value-bad" : undefined} className={field} /></div>{valueBad && <p id="value-bad" role="alert" className="mt-1 text-[12px] text-bad">{say(wizardWords.valueAboveZero())}</p>}{fee && "missing" in fee && fee.missing === "value" && !f.value.trim() && <p id="value-need" role="alert" className="mt-1 text-[12px] text-bad">{say(wizardWords.valueNeeded())}</p>}</div>
            </div>
          )}

          {at === "deal" && (
            <div className="space-y-6">
              {mode && <>
                <div>
                  <h2 className="text-[17px] font-semibold">{say(WIZARD_UI.deliveryTerms)}</h2>
                  <p className="mt-1 text-[13px] text-muted">{say(byBroker ? WIZARD_UI.asInTheClientsContract : WIZARD_UI.asOnTheSupplierS)}</p>
                  <h3 className="mt-4 text-[13px] font-semibold text-muted">{say(byBroker ? WIZARD_UI.theClientBooksTheTransport : WIZARD_UI.youBookTheTransport)}</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">{terms.filter((t) => buyerCarries(t.k)).map(termButton)}</div>
                  <h3 className="mt-4 text-[13px] font-semibold text-muted">{say(WIZARD_UI.theSupplierBooksTheTransport)}</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">{terms.filter((t) => !buyerCarries(t.k)).map(termButton)}</div>
                </div>
                {/* (the place the rule names, as the contract names it: Incoterms 2020 CPT/CIP A4, the D rules A2; Sila's own
                    fill otherwise, which the invoice's place replaces; audit Obs-8b) */}
                {incoterm && !buyerCarries(incoterm) && <div className="max-w-sm">
                  <label className={label} htmlFor="named-place">{say(WIZARD_UI.namedPlace)}</label>
                  <input id="named-place" value={f.namedPlace ?? ""} onChange={(e) => set({ namedPlace: e.target.value })} className={field}
                    placeholder={mode ? L(openingPlace(incoterm, mode, post, st.orgs[importer])?.place ?? { en: "" }) : ""} />
                  <p className="mt-1 text-[12px] text-faint">{say(WIZARD_UI.namedPlaceHint)}</p>
                </div>}
                {incoterm && <div>
                  <h2 className="text-[17px] font-semibold">{say(wizardWords.howPay(supplierBi, byBroker))}</h2>
                  <p className="mt-1 text-[13px] text-muted">{say(byBroker ? WIZARD_UI.itDecidesForTheClient : WIZARD_UI.itDecidesWhenTheSupplier)}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {PAYMENTS.filter((p) => (!others.length || SEVERAL.includes(p.k)) && !(supplierOff && p.k === "lc") && opensOn(st, importer, { payment: p.k })).map((p) => (
                      <button key={p.k} onClick={() => set({ payment: p.k })} aria-pressed={f.payment === p.k} className={choice(f.payment === p.k)}>
                        <span className="block font-medium text-fg">{L(p.name)}</span><span className="mt-0.5 block text-[12px] text-muted">{payHint(p.k)}</span>
                      </button>
                    ))}
                  </div>
                  {/* under a credit: a new one, or a further shipment under one already issued that allows partial shipments (UCP 600 Art. 31 a) */}
                  {f.payment === "lc" && credits.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => set({ credit: "" })} className={cx(choice(!drawing), "flex-1 basis-56")}>
                      <span className="block font-medium text-fg">{say(WIZARD_UI.aNewLetterOfCredit)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(byBroker ? WIZARD_UI.forClientCreditNew : WIZARD_UI.yourBankIssuesItAgainst)}</span>
                    </button>
                    {credits.map((k) => (
                      <button key={k.file} onClick={() => set({ credit: k.file })} className={cx(choice(drawing?.file === k.file), "flex-1 basis-56")}>
                        <span className="block font-medium text-fg">{say(wizardWords.underCredit(k.ref))}</span><span className="mt-0.5 block text-[12px] text-muted">{say(wizardWords.creditDrawn(k.file))}</span>
                      </button>
                    ))}
                  </div>}
                  {/* a collection is against payment or against acceptance of a draft (URC 522) */}
                  {f.payment === "cad" && <div className="mt-3 flex flex-wrap gap-2">
                    {([["dp", say(WIZARD_UI.againstPaymentDP), say(byBroker ? WIZARD_UI.forClientDp : WIZARD_UI.youPayThenYourBank)],
                      ["da", say(WIZARD_UI.againstAcceptanceDA), say(byBroker ? WIZARD_UI.forClientDa : WIZARD_UI.youAcceptADraftPayable)]] as const).map(([k, n, h]) => (
                      <button key={k} onClick={() => set({ collection: k })} className={cx(choice((f.collection ?? "dp") === k), "flex-1 basis-56")}>
                        <span className="block font-medium text-fg">{n}</span><span className="mt-0.5 block text-[12px] text-muted">{h}</span>
                      </button>
                    ))}
                  </div>}
                  {/* paid through the banks against payment: the importer's bank may finance it (the bank decides) */}
                  {financeable(f) && <div className="mt-4">
                    <h3 className="text-[14px] font-semibold">{say(byBroker ? WIZARD_UI.forClientFinance : WIZARD_UI.doesYourBankFinanceIt)}</h3>
                    {/* (chosen once, with the file: the owner, 3 November; on a broker's file for a client, still askable in the file until the order is answered) */}
                    <p className="mt-0.5 text-[12.5px] text-muted">{say(byBroker ? WIZARD_UI.chosenNowOrInTheFile : WIZARD_UI.chosenNowWithTheFile)}</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {([["", say(WIZARD_UI.notFinanced), say(byBroker ? WIZARD_UI.forClientNotFinanced : WIZARD_UI.youPayTheBankFor)],
                        ["trust_receipt", say(WIZARD_UI.importLoanAgainstATrust), say(byBroker ? WIZARD_UI.forClientLoan : WIZARD_UI.theBankPaysReleasesThe)]] as const).filter(([k]) => !k || HOME.financing.includes(k as "trust_receipt")).map(([k, n, h]) => (
                        <button key={k} onClick={() => set({ financing: k })} aria-pressed={(f.financing ?? "") === k} className={choice((f.financing ?? "") === k)}>
                          <span className="block font-medium text-fg">{n}</span><span className="mt-0.5 block text-[12px] text-muted">{h}</span>
                        </button>
                      ))}
                    </div>
                  </div>}
                </div>}
                {/* by road, the truck's own consignment note, or one multimodal bill from origin (by sea to a port abroad, then by truck: UCP 600 Art. 19) */}
                {mode === "land" && incoterm && f.payment && <div>
                  <h2 className="text-[17px] font-semibold">{say(WIZARD_UI.whichTransportDocument)}</h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {([[false, say(DOC.CMR.name), say(WIZARD_UI.theTruckSOwnDocument)],
                      [true, say(WIZARD_UI.multimodalBillOfLading), say(WIZARD_UI.oneBillFromOriginBy)]] as const).map(([k, n, h]) => (
                      <button key={String(k)} onClick={() => set({ multimodal: k })} aria-pressed={!!f.multimodal === k} className={choice(!!f.multimodal === k)}>
                        <span className="block font-medium text-fg">{n}</span><span className="mt-0.5 block text-[12px] text-muted">{h}</span>
                      </button>
                    ))}
                  </div>
                </div>}
                {/* by sea, the bill the buyer and seller agreed on: whoever books the transport asks the carrier for it */}
                {mode === "sea" && incoterm && f.payment && <div>
                  <h2 className="text-[17px] font-semibold">{say(WIZARD_UI.whichTransportDocument)}</h2>
                  <p className="mt-1 text-[13px] text-muted">{buyerCarries(incoterm)
                    ? say(WIZARD_UI.asAgreedWithTheSupplier)
                    : say(wizardWords.asAgreed(supplierBi))}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {billChoices().filter((k) => opensOn(st, importer, { billKind: k.k })).map((k) => (
                      <button key={k.k} disabled={!!k.off} onClick={() => set({ bill: k.k })} aria-pressed={f.bill === k.k} className={cx(choice(f.bill === k.k), k.off && "cursor-not-allowed opacity-50")}>
                        <span className="block font-medium text-fg">{L(k.name)}</span><span className="mt-0.5 block text-[12px] text-muted">{L(k.off ?? billHint(k.k, f.payment || undefined))}</span>
                      </button>
                    ))}
                  </div>
                  {/* a paper bill: the goods in containers under the line's bill, or in bulk on a chartered vessel under a charter party bill (UCP 600 Art. 22) */}
                  {f.bill === "paper" && <div className="mt-3 flex flex-wrap gap-2">
                    {([[false, say(WIZARD_UI.inContainers), say(WIZARD_UI.theShippingLineSBill)],
                      [true, say(BULK_CARGO), say(WIZARD_UI.grainCementSteelACharter)]] as const).map(([k, n, h]) => (
                      <button key={String(k)} onClick={() => set({ bulk: k })} className={cx(choice(!!f.bulk === k), "flex-1 basis-56")}>
                        <span className="block font-medium text-fg">{n}</span><span className="mt-0.5 block text-[12px] text-muted">{h}</span>
                      </button>
                    ))}
                  </div>}
                  {/* a paper bill no bank holds title through: its originals couriered, or surrendered at origin as agreed */}
                  {f.bill === "paper" && !banks && <div className="mt-3 flex flex-wrap gap-2">
                    {([[false, say(WIZARD_UI.originalsByCourier), say(byBroker ? WIZARD_UI.forClientOriginals : WIZARD_UI.theSupplierSendsYouThe)],
                      [true, say(DOC.TELEX.name), say(WIZARD_UI.theSupplierSurrendersTheOriginals)]] as const).map(([k, n, h]) => (
                      <button key={String(k)} onClick={() => set({ telex: k })} className={cx(choice(!!f.telex === k), "flex-1 basis-56")}>
                        <span className="block font-medium text-fg">{n}</span><span className="mt-0.5 block text-[12px] text-muted">{h}</span>
                      </button>
                    ))}
                  </div>}
                </div>}
                {incoterm && f.payment && <p className="text-[12px] text-faint">{say(openingWords.bookingDates(transportDoc(mode, f.bill, { bulk, multimodal }), buyerCarries(incoterm), supplierBi, !!f.forwarder, mode, supplierOff))}</p>}
                {buyerCarries(incoterm) && <div className="max-w-sm">
                  <label className={label} htmlFor="forwarder">{say(byBroker ? WIZARD_UI.forClientForwarder : WIZARD_UI.yourForwarderIfYouVe)}</label>
                  <Select id="forwarder" value={f.forwarder} onChange={(e) => set({ forwarder: e.target.value })} className={field}><option value="">{say(WIZARD_UI.noneOrNotYet)}</option>{forwarders.map((o) => <option key={o.id} value={o.id}>{L(o.short)}</option>)}<option value="__new">{say(WIZARD_UI.aNewForwarder)}</option></Select>
                  {fwdAsk && <p className="mt-1 text-[12px] text-faint">{say(openingWords.ownRequest(fwdAsk))}</p>}
                  {f.forwarder === "__new" && <div className="mt-2 grid gap-2">
                    <div><label className={label} htmlFor="fwd-name">{say(WIZARD_UI.forwarderSCompanyName)}</label><input id="fwd-name" autoComplete="off" value={f.fwdName} onChange={(e) => set({ fwdName: e.target.value })} className={field} /></div>
                    <div><label className={label} htmlFor="fwd-email">{say(UI.itsEmail)}</label><input id="fwd-email" autoComplete="off" type="email" value={f.fwdEmail} onChange={(e) => set({ fwdEmail: e.target.value })} className={cx(field, "ltr")} placeholder="ops@forwarder.com" /></div>
                    <div><label className={label} htmlFor="fwd-country">{say(WIZARD_UI.country)}</label><Select id="fwd-country" value={f.fwdCountry} onChange={(e) => set({ fwdCountry: e.target.value })} className={field}><option value="" disabled>{say(UI.choose)}</option>{countriesBy(L).map(([k, v]) => <option key={k} value={k}>{L(v)}</option>)}</Select></div>
                    <StillNeeded items={[!f.fwdName.trim() && say(WIZARD_UI.needName), !isEmail(f.fwdEmail) && say(WIZARD_UI.needEmail), !f.fwdCountry && say(WIZARD_UI.needCountry)]} />
                  </div>}
                </div>}
                {means.length > 0 && (
                  <div className="rounded-xl bg-ice-100/70 px-4 py-4">
                    <h3 className="text-[14px] font-semibold">{say(WIZARD_UI.whatThisMeansForThe)}</h3>
                    <ul className="mt-2 space-y-1.5 text-[13.5px] text-fg">{means.map((m) => <li key={m.en} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(m)}</li>)}</ul>
                  </div>
                )}
              </>}
            </div>
          )}

          {/* (how the goods travel, then where they arrive: the transport first, the deal it shapes after; the owner, audit 3 US-16) */}
          {at === "transport" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[17px] font-semibold">{say(WIZARD_UI.howDoTheGoodsTravel)}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {MODES.map(({ k, icon: Icon, name }) => (
                    <button key={k} onClick={() => set({ mode: k })} className={cx(choice(f.mode === k), "inline-flex items-center gap-2 py-2.5")}><Icon className="size-4" />{L(name)}</button>
                  ))}
                </div>
              </div>
              {mode && <>
                <div>
                  <h2 className="text-[17px] font-semibold">{say(WIZARD_UI.whereTheGoodsArrive)}</h2>
                  {!noPost && <div className="mt-3 max-w-sm"><label className={label} htmlFor="post">{say(WIZARD_UI.arrivingAt)}</label><Select id="post" value={post} onChange={(e) => set({ post: e.target.value })} className={field}>{!post && <option value="" disabled>{say(UI.choose)}</option>}{(() => { const groups = postGroups(posts.map(([k]) => k)), opt = (k: string) => <option key={k} value={k}>{L(postChoiceName(k, mode))}</option>;
                    return groups.length > 1 ? groups.map((g) => <optgroup key={String(g.inland)} label={say(g.inland ? WIZARD_UI.inlandPosts : WIZARD_UI.atTheBorder)}>{g.keys.map(opt)}</optgroup>) : posts.map(([k]) => opt(k)); })()}</Select></div>}
                </div>
              </>}
            </div>
          )}

          {at === "broker" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-[17px] font-semibold">{say(WIZARD_UI.whoArrangesTheCustomsClearance)}</h2>
                <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">{say(WIZARD_UI.aLicensedCustomsBrokerPrepares)}<Explain title={WIZARD_UI.whoArrangesTheCustomsClearance} body={[WIZARD_UI.brokerAppointedOnce]} /></p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {brokers.map((m) => <button key={m.broker} onClick={() => set({ broker: m.broker })} aria-pressed={pick === m.broker} className={choice(pick === m.broker)}><OrgLine org={st.orgs[m.broker]} className="font-medium text-fg" /><span className="mt-0.5 block text-[12px] text-muted">{say(APPOINTMENT.coveredNote)}</span></button>)}
                  {ownBrokers.map((m) => <button key={m.broker} onClick={() => set({ broker: `sign:${m.broker}` })} aria-pressed={pick === `sign:${m.broker}`} className={choice(pick === `sign:${m.broker}`)}><OrgLine org={st.orgs[m.broker]} className="font-medium text-fg" /><span className="mt-0.5 block text-[12px] text-muted">{m.state === "pending" && m.invitedBy === m.broker ? say(WIZARD_UI.itInvitedYouYouSign) : m.state === "pending" ? say(WIZARD_UI.registeredYouSignItsAppointment) : say(WIZARD_UI.yourBrokerBeforeYouSign)}</span></button>)}
                  {invited.map((m) => <button key={m.broker} onClick={() => set({ broker: `wait:${m.broker}` })} aria-pressed={pick === `wait:${m.broker}`} className={choice(pick === `wait:${m.broker}`)}><span className="block font-medium text-fg">{L(st.orgs[m.broker].short)}</span><span className="mt-0.5 block text-[12px] text-muted">{m.state === "requested" ? say(WIZARD_UI.askedTheFileGoesTo) : say(WIZARD_UI.invitedNotOnSilaYet)}</span></button>)}
                  <button onClick={() => set({ broker: "invite" })} aria-pressed={pick === "invite"} className={choice(pick === "invite")}><span className="block font-medium text-fg">{brokers.length || ownBrokers.length || invited.length ? say(WIZARD_UI.addAnotherBroker) : say(WIZARD_UI.addMyBroker)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(WIZARD_UI.byItsEMailYou)}</span></button>
                  <button onClick={() => set({ broker: "later" })} aria-pressed={pick === "later"} className={choice(pick === "later")}><span className="block font-medium text-fg">{say(WIZARD_UI.chooseLater)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(WIZARD_UI.fromTheFileBeforeThe)}</span></button>
                </div>
                <h3 className="mt-5 text-[13px] font-semibold text-muted">{say(WIZARD_UI.orAnotherPartyArrangesIt)}</h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <button onClick={() => set({ broker: "arr:forwarder", clrOrg: "" })} aria-pressed={arranging === "forwarder"} className={choice(arranging === "forwarder")}><span className="block font-medium text-fg">{say(WIZARD_UI.yourForwarder)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(forwarderArrangesWords(mode))}</span></button>
                  {mode === "sea" && <button onClick={() => set({ broker: "arr:line", clrOrg: "" })} aria-pressed={arranging === "line"} className={choice(arranging === "line")}><span className="block font-medium text-fg">{say(WIZARD_UI.theShippingLineOrIts)}</span><span className="mt-0.5 block text-[12px] text-muted">{say(WIZARD_UI.doorDeliveryTheLineHas)}</span></button>}
                  {/^D/.test(incoterm) && <button onClick={() => set({ broker: "arr:supplier" })} aria-pressed={arranging === "supplier"} className={choice(arranging === "supplier")}><span className="block font-medium text-fg">{say(WIZARD_UI.theSupplier)}</span><span className="mt-0.5 block text-[12px] text-muted">{L(supplierClearsWords(incoterm))}</span></button>}
                </div>
                {(arranging === "forwarder" || arranging === "line") && (
                  <div className="mt-3 max-w-sm space-y-2">
                    <label className={label} htmlFor="clr-org">{arranging === "forwarder" ? say(WIZARD_UI.yourForwarder) : say(WIZARD_UI.theShippingLineOrIts)}</label>
                    <Select id="clr-org" value={clrPick} onChange={(e) => set({ clrOrg: e.target.value })} className={field}>
                      <option value="" disabled>{say(UI.choose)}</option>
                      {arranging === "forwarder" && newFwd && <option value="__fwd">{f.fwdName.trim()}</option>}
                      {(arranging === "forwarder" ? forwarders : carriers).map((o) => <option key={o.id} value={o.id}>{L(o.short)}</option>)}
                      <option value="__new">{arranging === "forwarder" ? say(WIZARD_UI.aNewForwarder) : say(WIZARD_UI.anotherLineOrAgent)}</option>
                    </Select>
                    {clrPick === "__new" && <>
                      <div><label className={label} htmlFor="clr-name">{say(WIZARD_UI.companyName)}</label><input id="clr-name" autoComplete="off" value={f.clrName ?? ""} onChange={(e) => set({ clrName: e.target.value })} className={field} /></div>
                      <div><label className={label} htmlFor="clr-email">{say(UI.itsEmail)}</label><input id="clr-email" autoComplete="off" type="email" value={f.clrEmail ?? ""} onChange={(e) => set({ clrEmail: e.target.value })} className={cx(field, "ltr")} /></div>
                      <div><label className={label} htmlFor="clr-country">{say(WIZARD_UI.country)}</label><Select id="clr-country" value={f.clrCountry ?? ""} onChange={(e) => set({ clrCountry: e.target.value })} className={field}><option value="" disabled>{say(UI.choose)}</option>{countriesBy(L).map(([k, v]) => <option key={k} value={k}>{L(v)}</option>)}</Select></div>
                      <StillNeeded items={[!f.clrName?.trim() && say(WIZARD_UI.needName), !isEmail(f.clrEmail ?? "") && say(WIZARD_UI.needEmail), !f.clrCountry && say(WIZARD_UI.needCountry)]} />
                    </>}
                    <p className="text-[12px] text-faint">{say(WIZARD_UI.itGetsItsOwnLink)}</p>
                  </div>
                )}
                {/* the clearance left to another party: this file's answer, for the broker it names */}
                {arranging && (
                  <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-4 text-[13.5px] leading-relaxed">
                    <input type="checkbox" checked={f.share} onChange={(e) => set({ share: e.target.checked })} className="mt-1 size-4 accent-[#0e2a4f]" />
                    <span><span className="font-medium text-fg">{say(WIZARD_UI.letCustomsSeeTheFile)}</span>
                      <span className="block text-[12.5px] text-muted">{agenciesOn() ? say(WIZARD_UI.customsOfficersAndTheAgencies)
                        : say(WIZARD_UI.customsOfficersSeeItWith)}</span></span>
                  </label>
                )}
                {/* the same consent as with a broker already appointed: signed into the new appointment, for this file and the next */}
                {(!!signing || byEmail) && (
                  <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-4 text-[13.5px] leading-relaxed">
                    <input type="checkbox" checked={f.shareNew} onChange={(e) => set({ shareNew: e.target.checked })} className="mt-1 size-4 accent-[#0e2a4f]" />
                    <span><span className="font-medium text-fg">{say(WIZARD_UI.letCustomsSeeTheFile)}</span>
                      <span className="block text-[12.5px] text-muted">{agenciesOn() ? say(WIZARD_UI.customsOfficersAndTheAgencies)
                        : say(WIZARD_UI.customsOfficersSeeItWith)}</span></span>
                  </label>
                )}
                {pick === "invite" && (
                  <div className="mt-3 max-w-sm">
                    <div><label className={label} htmlFor="ib-email">{say(UI.itsEmail)}</label><input id="ib-email" autoComplete="off" type="email" value={f.ibEmail} onChange={(e) => set({ ibEmail: e.target.value })} className={cx(field, "ltr")} /></div>
                  </div>
                )}
              </div>
              {mandate && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-4 text-[13.5px] leading-relaxed">
                  <input type="checkbox" checked={f.share && mandate.shareWithCustoms} disabled={!mandate.shareWithCustoms} onChange={(e) => set({ share: e.target.checked })} className="mt-1 size-4 accent-[#0e2a4f]" />
                  <span><span className="font-medium text-fg">{say(WIZARD_UI.letCustomsSeeTheFile)}</span>
                    <span className="block text-[12.5px] text-muted">{mandate.shareWithCustoms ? (agenciesOn() ? say(WIZARD_UI.customsOfficersAndTheAgencies2)
                      : say(WIZARD_UI.customsOfficersSeeItWith2)) : say(WIZARD_UI.turnOnSharingInYour)}</span></span>
                </label>
              )}
            </div>
          )}

          {step === last && <div className="mt-6">
              {/* Sila's fee: what the file costs to open, from the balance, or what stands before it (SCREENS.html §1) */}
              {due && (
                <div className={cx("mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[13.5px]", due.covered ? "border-line bg-white" : "border-warn/40 bg-warn/5")}>
                  <p className="min-w-0 flex-1">{m(msg(due.covered ? "finance.feeLine" : canTopUp(st, me.actor) ? "finance.feeShort" : "finance.feeShortAsk", { fee: { money: due.rub, currency: "RUB" }, balance: { money: due.balance, currency: "RUB" } }))}</p>
                  {!due.covered && canTopUp(st, me.actor) && <Link href="/trade/balance" className={btn.secondary}>{say(FINANCE_UI.topUp)}</Link>}
                </div>
              )}
              <div className="rounded-xl bg-ice-100/70 px-4 py-4">
                <h3 className="text-[14px] font-semibold">{say(WIZARD_UI.whatHappensWhenYouOpen)}</h3>
                <ul className="mt-2 space-y-1.5 text-[13.5px] text-fg">
                  {/* the order first; under a credit the supplier's proforma follows, and what it ships and presents follows the credit */}
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{L(orderGoesWords({ name: supplierName, email: supplierEmail, payment: f.payment, credit: drawing?.ref, docs: fromSupplier, client: byBroker, off: supplierOff }))}</li>
                  {/* each further supplier: its own invoice, asked as the file opens, on its own link (D248) */}
                  {others.map((_, k) => <li key={`other-${k}`} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(ow.asked(otherName(k)))}</li>)}
                  {/* the importer's forwarder books once the deal stands: after the proforma, the credit, or the payment in advance */}
                  {fwdName && mode && fwdAsk && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(openingWords.forwarderAsked(fwdName, fwdAsk, f.payment))}</li>}
                  {/* an eBL: who it passes through registers from its link (policy: mustRegister); everyone else works from links */}
                  {mode === "sea" && f.bill === "ebl" && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{throughBanks(f)
                    ? say(WIZARD_UI.theBillOfLadingIs)
                    : say(WIZARD_UI.theBillOfLadingIs2)}</li>}
                  {/* (goods of the Union: no broker, so neither its appointment nor its choice: QA CW-06, RC-05) */}
                  {!union && byBroker && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(openingWords.forClient(mandate?.contract?.no))}</li>}
                  {!union && !byBroker && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(openingWords.papers(signing ? "signing" : mandate ? "signed" : undefined))}</li>}
                  {!union && !byBroker && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{signing ? say(openingWords.signing(brokerName))
                    : byEmail ? say(openingWords.byEmail(brokerName))
                    : arranging ? say(openingWords.arranging(arranging === "supplier" ? "supplier" : arranging === "line" ? "line" : "forwarder",
                        arranging === "supplier" ? supplierName : clrPick === "__fwd" ? f.fwdName.trim() : clrPick === "__new" && f.clrName?.trim() ? f.clrName.trim() : clrPick && !clrPick.startsWith("__") ? L(st.orgs[clrPick]?.short ?? { en: "", ru: "" }) : undefined))
                    : pick === "invite" ? say(WIZARD_UI.giveTheBrokerageSE)
                    : awaited ? say(openingWords.awaited(brokerName))
                    : broker ? say(openingWords.appointed(brokerName))
                    : !pick ? say(WIZARD_UI.chooseWhichOfYourBrokers)
                    : say(WIZARD_UI.noBrokerYetChooseOne)}</li>}
                  {/* paid by a credit: the bank's part comes from the file, through its own link */}
                  {/* a further shipment under a credit already issued: the importer's copy of it goes on the file, with its bank */}
                  {f.payment === "lc" && drawing && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(openingWords.creditCopy(drawing.ref, drawing.file))}</li>}
                  {f.payment === "lc" && !drawing && <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(openingWords.creditAsked(!byBroker ? "you" : st && clientOffSila(st, client) ? "forClient" : "client"))}</li>}
                  <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-sea-600" />{say(WIZARD_UI.deadlinesThatCountFromDeparture)}</li>
                </ul>
              </div>
              {/* how what comes in goes on: by the importer's hand, or by itself to the parties that use it */}
              {/* (not for a broker opening the file for its client: what comes in is its own, there is nothing to send on) */}
              {!byBroker && (
                <fieldset className="mt-4 rounded-xl border border-line bg-white p-4">
                  <legend className="px-1 text-[14px] font-semibold">{say(WIZARD_UI.whenDocumentsComeIn)}</legend>
                  <div className="space-y-3 text-[13.5px]">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="radio" name="sending" checked={!f.auto} onChange={() => set({ auto: false })} className="mt-1 size-4 accent-[#0e2a4f]" />
                      <span><span className="font-medium text-fg">{say(WIZARD_UI.youSendThemOn)}</span>
                        <span className="block text-[12.5px] text-muted">{say(WIZARD_UI.eachComesToYouFirst)}</span></span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="radio" name="sending" checked={!!f.auto} onChange={() => set({ auto: true })} className="mt-1 size-4 accent-[#0e2a4f]" />
                      <span className="min-w-0"><span className="font-medium text-fg">{say(WIZARD_UI.sendThemOnAutomatically)}</span>
                        <span className="block text-[12.5px] text-muted">{say(autoSendWords(sendsTo.length))}</span>
                        <ul className="mt-1 space-y-0.5 text-[12.5px] text-muted">
                          {sendsTo.map((x) => <li key={x.org}><span className="text-fg">{L(partyLabel(pst, pv, x.org))}</span>: {L(listBi(x.types.map((t) => docOn(pv, t)), { things: true, and: false }))}</li>)}
                        </ul>
                      </span>
                    </label>
                  </div>
                </fieldset>
              )}
          </div>}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
            {step > 0 ? <button onClick={() => setStep(step - 1)} className={btn.ghost}><ArrowLeft className="size-4" />{say(WIZARD_UI.back)}</button> : <span />}
            {step < last
              ? <button disabled={!valid[step]} onClick={() => setStep(step + 1)} className={btn.primary}>{say(WIZARD_UI.continue)}<ArrowRight className="size-4" /></button>
              : <button disabled={!valid.every(Boolean) || busy || (!!due && !due.covered)} onClick={submit} className={btn.primary}><FilePlus2 className="size-4" />{busy ? say(WIZARD_UI.openingTheFile) : say(supplierOff ? PAPER_UI.openTheFile : WIZARD_UI.openTheFileAndAsk)}</button>}
          </div>
        </Card>

        <div className="xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader title={say(WIZARD_UI.whatThisShipmentWillNeed)} count={required.length}
              action={<button onClick={() => setNeeds(!needs)} aria-expanded={needs} className={cx(btn.ghost, "-my-1 px-2 py-1 text-[12.5px] xl:hidden")}>{needs ? say(WIZARD_UI.hide) : say(WIZARD_UI.show)}<ChevronDown className={cx("size-4 transition", needs && "rotate-180")} /></button>} />
            <div className={cx(!needs && "max-xl:hidden")}>
            {/* grouped by why each document is needed, so each answer shows what it changes */}
            {sections.map((sec) => {
              const items = required.filter((i) => i.layer === sec.key);
              // (only what this setup requires: a document good to add is added on the file later, «Добавить документ»;
              // the owner, c87)
              const extras: typeof optional = [];
              if (!items.length && !extras.length && !sec.empty) return null;
              return (
                <div key={sec.key}>
                  <div className="border-b border-line bg-surface-2 px-5 py-2 text-[12.5px] font-semibold">{L(sec.title)}</div>
                  {/* (a section with nothing required but something good to add lists that, never "Nothing more" above it:
                      run I, 10 November, D383) */}
                  {items.length ? (
                    <ul className="divide-y divide-line">
                      {items.map((i) => (
                        <li key={i.key} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[12.5px]">
                          <span className="min-w-0"><span className="block truncate font-medium">{L(i.label)}</span><span className="block truncate text-[12px] text-muted">{i.type === "MANDATE" && covering ? byBroker ? <>{say(WIZARD_UI.yourContractWithTheClient)}{mandate?.contract ? ` ${mandate.contract.no}` : ""}</> : <>{say(WIZARD_UI.coveredByYourAppointmentOf)} {L(st.orgs[covering].short)}</> : <>{dueWords(i) && !(union && i.due === "before_declaration") && <>{L(dueWords(i)!)} · </>}{unnamedAgent(i) ? L(unnamedAgent(i)!) : f.forwarder && i.owner === draft.forwarder ? (fwdName || say(WIZARD_UI.yourForwarder)) : i.owner === me.org.id ? say(WIZARD_UI.you) : i.owner.startsWith("__other_") ? say(ow.owner(otherName(+i.owner.slice(8)))) : !st.orgs[i.owner] ? (supplierName || say(byBroker ? WIZARD_UI.theClientsSupplier : WIZARD_UI.yourSupplierShort)) : <OrgLine org={st.orgs[i.owner]} />}</>}</span>
                            {/* (the commercial invoice decides it, ТК ЕАЭС ст. 108: not for food, whose batches and expiry it gives) */}
                            {i.type === "PL" && !packingKept(pst, pv) && <span className="block text-[12px] text-muted">{L(packingAskedWords(draft))}</span>}</span>
                          {i.type === "MANDATE" && (signs || byEmail) && <span className="shrink-0 text-[12px] text-muted">{say(WIZARD_UI.signedAsTheFileOpens)}</span>}
                        </li>
                      ))}
                    </ul>
                  ) : sec.empty && !extras.length ? <p className="border-b border-line px-5 py-2.5 text-[12px] text-muted">{sec.empty && L(sec.empty)}</p> : null}
                  {extras.map((r) => (
                    <label key={r.id} className="flex cursor-pointer items-start gap-3 border-b border-line px-5 py-2.5 text-[12.5px]">
                      <input type="checkbox" checked={asking(r.id)} onChange={(e) => set({ asked: e.target.checked ? [...(f.asked ?? []), r.id] : (f.asked ?? []).filter((x) => x !== r.id) })} className="mt-0.5 size-4 accent-[#0e2a4f]" />
                      <span className="min-w-0"><span className="block font-medium">{L(r.label ?? docOn(draft, r.type))}</span>
                        <span className="block text-[12px] text-muted">{say(WIZARD_UI.goodToAddNotRequired)} {L(ruleOptional(r, draft)!)}</span></span>
                    </label>
                  ))}
                </div>
              );
            })}
            </div>
          </Card>
        </div>
      </div>
      <SignDrawer open={sign} onClose={() => setSign(false)} act={() => (byEmail ? signedAct("appointBrokerByEmail", mail, f.shareNew) : signedAct("appointBroker", signs, signing ? f.shareNew : willShare))} title={say(WIZARD_UI.customsBrokerAppointment)}
        fields={[{ label: say(WIZARD_UI.customsBroker), value: signing || signs ? L(st.orgs[signing || signs]?.name ?? { en: "", ru: "" }) : mail },
          { label: say(WIZARD_UI.licence), value: st.orgs[signing || signs]?.ids.brokerLicence ?? (byEmail ? say(WIZARD_UI.checkedBySilaAsIt) : "") },
          { label: say(APPOINTMENT.covers), value: say(APPOINTMENT.everyShipment) }, { label: say(WIZARD_UI.thisShipment), value: `${L(draft.goods)}${supplierName ? ` · ${supplierName}` : ""}` }, { label: say(WIZARD_UI.sendToCustomsBeforeArrival), value: (signing || byEmail ? f.shareNew : willShare) ? say(WIZARD_UI.yes) : say(WIZARD_UI.no) }]}
        confirmLabel={say(WIZARD_UI.signAppointment)} onSigned={(a) => open(a.name === "appointBrokerByEmail" ? { email: a.args[0], share: a.args[1] } : { broker: a.args[0], share: a.args[1] })} />
    </>
  );
}
