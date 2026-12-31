"use client";
import { importerBanksCard, sellerBankCard } from "@/lib/sila/bank-card";
import { ShareLink } from "./share-link";
import { requestChat, requestMessage } from "@/lib/sila/request-message";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Landmark, Plus } from "lucide-react";
import { fmtDate, homeDay } from "@/lib/format";
import { COUNTRY, docOn } from "@/lib/sila/catalog";
import { BANK_DOCS, creditNames, creditOf, creditWaitsForSale, notForBank } from "@/lib/sila/bank";
import { banksToName, isOpen } from "@/lib/sila/engine";
import type { Me } from "@/lib/sila/me";
import { closeBankSpace, recordCollectionAnswer, nameBank, nameSellerBank, askAnotherBank, returnGuarantee, returnGuaranteeToBank, cancelGuarantee, shareWithBank, signedAct, runSigned } from "@/lib/sila/store";
import { bankEmailDomain, banksHere, homeBank, TEST_BANK } from "@/lib/sila/banks";
import type { Shipment } from "@/lib/sila/types";
import { currentDocs, released, runsForClient } from "@/lib/sila/view";
import { useT } from "../i18n-provider";
import { btn, Card, CardHeader, cx, DayInput, field, label, Modal, Select } from "../ui";
import { useSay } from "./bits";
import { anotherBankWords, bankReleaseWords,   nameBankWords, recordGuaranteeWords, returnGuaranteeWords } from "@/lib/sila/bank-words";
import { clock } from "@/lib/sila/env";
import { bankActFrom } from "@/lib/sila/policy";
import { SignDrawer } from "../sign-drawer";
import { HOME } from "@/lib/sila/home";
import { BANK_SPACE_UI, bankEmailHint } from "@/lib/sila/bank-ui";
import { UI } from "@/lib/sila/ui-words";
import { sentByWords, versionWords } from "@/lib/sila/doc-words";
import { guaranteeGivenBack, guaranteeOf } from "@/lib/sila/bills";
import { docIn, rowDocId } from "@/lib/sila/rows";
import { financingAnswer, financingOf } from "@/lib/sila/money";

const isEmail = (x: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim());

/** The banks this importer has shared a file with: picked again by name, without their e-mail. */
const banksOf = (me: Me, s?: Shipment) => banksToName(me.st, me.org.id, s);

/**
 * The importer's exchange space with its bank on this file: what it shared and what it asked for, until the space
 * closes. Shown when the file is paid through the banks, or once a space was opened.
 */
export function BankSpaceCard({ s, me, card }: { s: Shipment; me: Me; card?: unknown }) {
  const { L } = useT();
  const say = useSay();
  const [sharing, setSharing] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [asking, setAsking] = useState(false);
  const st = me.st;
  // whether it shows, each bank's row and what it offers: the rules core decides (bank-card.ts importerBanksCard)
  const m = (card as ReturnType<typeof importerBanksCard> | undefined) ?? importerBanksCard(st, s, me.org.id, me.actor);
  if (!m) return null;
  const { unnamed, allDone } = m;
  return (
    <Card>
      <CardHeader title={say(BANK_SPACE_UI.yourBank)} count={m.banks.length || undefined}
        sub={m.sub && say(m.sub)}
        action={unnamed ? <button onClick={() => setNaming(true)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}><Landmark className="size-4" />{say(nameBankWords(s, runsForClient(st, s)).title)}</button>
          : allDone ? undefined : <button onClick={() => setSharing("")} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}><Plus className="size-4" />{say(BANK_SPACE_UI.send)}</button>} />
      {m.banks.length > 0 && (
        <ul className="divide-y divide-line">
          {m.banks.map(({ bank, row, last, sendMore, close, another, notOnSila, collectionMailed }) => {
            return (
              <li key={bank} className="space-y-1 px-5 py-3 text-[12.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 font-medium"><Landmark className="size-4 shrink-0 text-faint" /><span dir="auto" className="truncate">{L(st.orgs[bank]?.short ?? { en: "", ru: "" })}</span></span>
                  <span className="shrink-0 text-muted">{say(row.state)}</span>
                </div>
                <div className="text-muted">
                  {say(row.what)}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {sendMore && <button onClick={() => setSharing(bank)} className="font-medium text-accent-text">{say(BANK_SPACE_UI.sendMore)}</button>}
                  {last && <Link href={`/request/?t=${last.token}`} className="inline-flex items-center gap-1 font-medium text-accent-text">{say(BANK_SPACE_UI.seeWhatTheBankSees)}<ArrowUpRight className="size-3.5" /></Link>}
                  {another && <button onClick={() => setAsking(true)} className="font-medium text-accent-text">{say(anotherBankWords(st, s).title)}</button>}
                  {close && <button onClick={() => closeBankSpace(me.actor, s.id, bank)} className="font-medium text-muted hover:text-fg">{say(BANK_SPACE_UI.closeTheSpace)}</button>}
                </div>
                {/* the bank's link, sent however the bank already talks (one that hasn't joined the file hears of it only so) */}
                {notOnSila && <div className="text-muted">{say(BANK_SPACE_UI.itIsnTOnSila)}</div>}
                {collectionMailed && <div className="text-muted">{say(collectionMailed)}</div>}
                {sendMore && last && (() => {
                  const url = `${location.origin}/request/?t=${last.token}`, m = requestMessage(st, s, last, url);
                  return <ShareLink url={url} chat={requestChat(st, s, last, url)} title={m.subject} label={say(BANK_SPACE_UI.copyTheLinkForTheBank)} className="pt-1.5" />;
                })()}
                {row.closed && <div className="text-faint">{say(row.closed)}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {sharing !== null && <ShareWithBank s={s} me={me} bank={sharing} onClose={() => setSharing(null)} />}
      <NameBank s={s} me={me} open={naming} onClose={() => setNaming(false)} />
      {asking && <AnotherBank s={s} me={me} onClose={() => setAsking(false)} />}
    </Card>
  );
}

/** What to share with the bank and what to ask it for, then one act that releases the documents to it. */
function ShareWithBank({ s, me, bank: given, onClose }: { s: Shipment; me: Me; bank: string; onClose: () => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const st = me.st;
  const known = banksOf(me, s);
  const [bank, setBank] = useState(given || (known.length ? "" : "__new"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // a bank named a moment ago is this screen's own record of it until the server's arrives: then it is the file's bank
  const target = bank !== "__new" && !st.orgs[bank] && given && st.orgs[given] ? given : bank;
  // only what a bank works with: never the broker's appointment or the company's own papers
  const docs = currentDocs(st, s).map((id) => st.docs[id]).filter((d) => d && !notForBank(d) && !(target !== "__new" && released(s, target, d.id))).sort((a, b) => b.at.localeCompare(a.at));
  // only what a bank issues: the credit, a guarantee, its advices
  // (the credit waits for the supplier's proforma invoice or the contract: until then one line says so, c49)
  const waits = creditWaitsForSale(s);
  const askable = s.checklist.filter((i) => i.owner === s.importer && isOpen(i) && BANK_DOCS.includes(i.type) && !(i.type === "LC" && waits));
  const [picked, setPicked] = useState<string[]>([]);
  const [ask, setAsk] = useState<string[]>(() => askable.filter((i) => i.type === "LC").map((i) => i.key));
  const toggle = (xs: string[], set: (v: string[]) => void, x: string) => set(xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
  const bankOk = !!bank && (bank !== "__new" || (!!name.trim() && isEmail(email) && !bankEmailDomain(st.orgs, name, email)));
  const send = () => { shareWithBank(me.actor, s.id, target === "__new" ? { name: name.trim(), email: email.trim(), country: HOME.country } : target, picked, ask); onClose(); };
  return (
    <Modal open wide onClose={onClose} title={say(BANK_SPACE_UI.sendToYourBank)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!bankOk || (!picked.length && !ask.length)} onClick={send} className={btn.primary}>{say(BANK_SPACE_UI.send)}</button>
      </>}>
      <div className="space-y-5">
        <section className="grid gap-3 sm:grid-cols-2">
          {known.length > 0 && !given && (
            <div className="sm:col-span-2"><label className={label} htmlFor="bs-which">{say(BANK_SPACE_UI.bank)}</label>
              <Select id="bs-which" value={bank} onChange={(e) => setBank(e.target.value)} className={field}>
                {known.map((o) => <option key={o} value={o}>{L(st.orgs[o]?.short ?? { en: o })}</option>)}
                <option value="__new">{say(BANK_SPACE_UI.anotherBank)}</option>
              </Select></div>
          )}
          {bank === "__new" && <>
            <div><label className={label} htmlFor="bs-name">{say(BANK_SPACE_UI.bank)}</label><BankPick id="bs-name" value={name} onChange={setName} /></div>
            <div><label className={label} htmlFor="bs-email">{say(BANK_SPACE_UI.yourContactSEMail)}</label><input id="bs-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cx(field, "ltr")} /><EmailHint name={name} /></div>
          </>}
        </section>
        {waits && s.checklist.some((i) => i.type === "LC" && i.owner === s.importer && isOpen(i)) && <p className="text-[12.5px] text-muted">{say(BANK_SPACE_UI.creditWaitsForProforma)}</p>}
        {askable.length > 0 && (
          <section>
            <h3 className="mb-1.5 text-[13px] font-semibold text-fg">{say(BANK_SPACE_UI.askTheBankToUpload)}</h3>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {askable.map((i) => (
                <li key={i.key}><label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-surface-2">
                  <input type="checkbox" checked={ask.includes(i.key)} onChange={() => toggle(ask, setAsk, i.key)} className="size-4 shrink-0 accent-sea-500" />
                  <span className="min-w-0 flex-1 text-[13px] font-medium">{L(i.label)}</span>
                </label></li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h3 className="mb-1.5 text-[13px] font-semibold text-fg">{say(BANK_SPACE_UI.fromTheFile)}</h3>
          {docs.length ? (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {docs.map((d) => (
                <li key={d.id}><label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 hover:bg-surface-2">
                  <input type="checkbox" checked={picked.includes(d.id)} onChange={() => toggle(picked, setPicked, d.id)} className="mt-0.5 size-4 shrink-0 accent-sea-500" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium">{L(docOn(s, d.type))}{d.version > 1 && <span className="text-faint"> · {L(versionWords(d.version))}</span>}</span>
                    <span className="block text-[12px] text-muted"><span className="ltr font-mono">{d.number}</span>{sentByWords(st, d, me.org.id) && <> · {L(sentByWords(st, d, me.org.id)!)}</>} · {fmtDate(d.at, lang)}</span>
                  </span>
                </label></li>
              ))}
            </ul>
          ) : <p className="text-[12.5px] text-muted">{say(BANK_SPACE_UI.noDocumentsInTheFile)}</p>}
        </section>
      </div>
    </Modal>
  );
}

/** A bank licensed in Russia, picked by name (banks.ts). */
function BankPick({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const { L } = useT();
  const say = useSay();
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={field}>
      <option value="">{say(BANK_SPACE_UI.pickYourBank)}</option>
      {banksHere().map((x) => <option key={x.id} value={x.name.en}>{L(x.name)}</option>)}
    </Select>
  );
}

/**
 * The importer names the bank its credit or its collection goes through: one it has worked with on Sila, or one of
 * the banks licensed in Russia with its trade finance contact's e-mail. Nothing is shared with it by naming it.
 */
export function NameBank({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const say = useSay();
  const known = banksOf(me, s);
  // (nothing chosen for the importer: one click never names the bank it happened to work with first; manual run E5)
  const [bank, setBank] = useState(known.length ? "" : "__new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const ok = !!bank && (bank !== "__new" || (!!name && isEmail(email) && !bankEmailDomain(me.st.orgs, name, email)));
  // under a credit still to come, naming the bank asks it for the credit in the same act, with what the importer applies
  // with: the supplier's proforma invoice (and the contract, when one is on the file); nothing else goes to it
  const credit = creditWaitsForSale(s) ? undefined : s.checklist.find((i) => i.type === "LC" && i.owner === s.importer && isOpen(i));
  const sale = s.checklist.filter((i) => (i.type === "PROFORMA" || i.type === "CONTRACT") && docIn(i)).map((i) => rowDocId(i)!);
  // what goes to the bank with the request, and a permit the goods need that isn't in yet (bank-words.ts)
  const nb = nameBankWords(s, runsForClient(me.st, s));
  const name_ = () => {
    const target = bank === "__new" ? { name, email: email.trim(), country: HOME.country } : bank;
    nameBank(me.actor, s.id, target);
    if (credit) shareWithBank(me.actor, s.id, target, sale, [credit.key]);
    onClose();
  };
  return (<>
    <Modal open={open} onClose={onClose} title={say(nb.title)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={name_} className={btn.primary}>{credit ? say(BANK_SPACE_UI.nameItAndAskFor) : say(BANK_SPACE_UI.nameTheBank)}</button>
      </>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{say(nb.body)}</p>
        {/* financing chosen with the file: the bank named is asked for it at the same time, and decides it first */}
        {financingOf(s) && !financingAnswer(s) && <p className="text-[13px] text-muted">{say(BANK_SPACE_UI.itIsAskedForThe)}</p>}
        <BankChoice id="nb" known={known} me={me} bank={bank} setBank={setBank} name={name} setName={setName} email={email} setEmail={setEmail} />
      </div>
    </Modal>
  </>);
}

/** The bank to name or to ask: one the importer has worked with on Sila, or one licensed in Russia with its contact's e-mail. */
/** The domain a licensed bank's contact address is at, under its field (the same rule naming it holds to: banks.ts bankEmailDomain). */
function EmailHint({ name }: { name: string }) {
  const say = useSay(), bank = homeBank(name);
  if (!bank || bank.id === TEST_BANK.id || !bank.domains[0]) return null;
  return <p className="mt-1 text-[12px] text-muted">{say(bankEmailHint(bank.domains[0]))}</p>;
}

function BankChoice({ id, known, me, bank, setBank, name, setName, email, setEmail }: { id: string; known: string[]; me: Me; bank: string; setBank: (v: string) => void;
  name: string; setName: (v: string) => void; email: string; setEmail: (v: string) => void }) {
  const { L } = useT();
  const say = useSay();
  return (<>
    {known.length > 0 && (
      <div><label className={label} htmlFor={`${id}-which`}>{say(BANK_SPACE_UI.bank)}</label>
        <Select id={`${id}-which`} value={bank} onChange={(e) => setBank(e.target.value)} className={field}>
          <option value="" disabled>{say(UI.choose)}</option>
          {known.map((o) => {
            // (two banks known by the same name: each by its contact's address too)
            const nm = L(me.st.orgs[o]?.short ?? { en: o });
            const twin = known.some((x) => x !== o && L(me.st.orgs[x]?.short ?? { en: x }) === nm);
            return <option key={o} value={o}>{twin && me.st.orgs[o]?.email ? `${nm} · ${me.st.orgs[o].email}` : nm}</option>;
          })}
          <option value="__new">{say(BANK_SPACE_UI.anotherBank)}</option>
        </Select></div>
    )}
    {bank === "__new" && <div className="grid gap-3 sm:grid-cols-2">
      <div><label className={label} htmlFor={`${id}-name`}>{known.length ? say(BANK_SPACE_UI.whichBank) : say(BANK_SPACE_UI.bank)}</label><BankPick id={`${id}-name`} value={name} onChange={setName} /></div>
      <div><label className={label} htmlFor={`${id}-email`}>{say(BANK_SPACE_UI.yourContactSEMail)}</label><input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cx(field, "ltr")} /><EmailHint name={name} /></div>
    </div>}
  </>);
}

/** The credit asked of another bank before one is issued: the first bank's request is withdrawn (askAnotherBank). */
export function AnotherBank({ s, me, onClose }: { s: Shipment; me: Me; onClose: () => void }) {
  const say = useSay();
  const known = banksOf(me, s).filter((o) => o !== s.bank);
  const [bank, setBank] = useState(known.length ? "" : "__new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const ok = !!bank && (bank !== "__new" || (!!name && isEmail(email) && !bankEmailDomain(me.st.orgs, name, email)));
  const w = anotherBankWords(me.st, s);
  const ask = () => { askAnotherBank(me.actor, s.id, bank === "__new" ? { name, email: email.trim(), country: HOME.country } : bank); onClose(); };
  return (
    <Modal open onClose={onClose} title={say(w.title)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={ask} className={btn.primary}>{say(w.cta)}</button>
      </>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{say(w.body)}</p>
        <BankChoice id="ab" known={known} me={me} bank={bank} setBank={setBank} name={name} setName={setName} email={email} setEmail={setEmail} />
      </div>
    </Modal>
  );
}

/**
 * The importer's bank isn't on Sila and released the documents in its own system: the importer records the release here
 * with the bank's reference and the day, signed, and its broker declares from them. The release is the bank's.
 */
export function RecordBankRelease({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const today = homeDay(clock()), from = bankActFrom(me.st, s);
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(today);
  const [signing, setSigning] = useState(false);
  const bank = L(me.st.orgs[s.bank ?? ""]?.short ?? { en: "", ru: "" }), w = bankReleaseWords(me.st, s);
  const ok = !!ref.trim() && !!on && on <= today && on >= from;
  return (<>
    <Modal open={open && !signing} onClose={onClose} title={say(w.title)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={() => setSigning(true)} className={btn.primary}>{say(BANK_SPACE_UI.reviewAndSign)}</button>
      </>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{say(w.body)}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="br-ref">{say(BANK_SPACE_UI.theBankSReference)}</label><input id="br-ref" value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="br-on">{say(BANK_SPACE_UI.releasedOn)}</label><DayInput id="br-on" value={on} min={from} max={today} onChange={(e) => setOn(e.target.value)} className={cx(field, "ltr")} /></div>
        </div>
      </div>
    </Modal>
    <SignDrawer open={signing} onClose={() => setSigning(false)} act={() => signedAct("recordBankRelease", s.id, ref.trim(), new Date(`${on}T12:00:00Z`).toISOString())}
      title={say(w.signTitle)}
      fields={[
        { label: say(BANK_SPACE_UI.shipment), value: s.id, mono: true },
        { label: say(BANK_SPACE_UI.bank), value: bank },
        { label: say(BANK_SPACE_UI.theBankSReference), value: ref.trim(), mono: true },
        { label: say(BANK_SPACE_UI.releasedOn), value: fmtDate(`${on}T12:00:00Z`, lang) },
      ]}
      confirmLabel={say(BANK_SPACE_UI.signAndRecord)}
      onSigned={(a) => { runSigned(me.actor, a); setSigning(false); setRef(""); onClose(); }} />
  </>);
}

/**
 * The importer's bank isn't on Sila and took the collection on in its own system: the importer records it here under the
 * bank's reference (actions.ts recordCollectionAnswer; owner c77). The decision is the bank's.
 */
export function RecordCollectionTaken({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const say = useSay();
  const [ref, setRef] = useState("");
  return (
    <Modal open={open} onClose={onClose} title={say(BANK_SPACE_UI.theBankTookTheCollection)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ref.trim()} onClick={async () => { await recordCollectionAnswer(me.actor, s.id, ref.trim()); setRef(""); onClose(); }} className={btn.primary}>{say(BANK_SPACE_UI.recordIt)}</button>
      </>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{say(BANK_SPACE_UI.recordItAsTheBankAnswered)}</p>
        <div className="max-w-xs"><label className={label} htmlFor="ct-ref">{say(BANK_SPACE_UI.theBankSReference)}</label><input id="ct-ref" value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
      </div>
    </Modal>
  );
}

/**
 * The goods arrived before the original bills of lading: the importer records the shipping guarantee its bank issued
 * to the carrier, with the bank's reference and the day, signed. The shipping agent issues the delivery order against
 * it. The guarantee is the bank's.
 */
export function RecordGuarantee({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const today = homeDay(clock()), from = bankActFrom(me.st, s);
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(today);
  const [signing, setSigning] = useState(false);
  const bank = L(me.st.orgs[s.bank ?? ""]?.short ?? { en: "your bank", ru: "ваш банк" }), w = recordGuaranteeWords(me.st, s);
  const ok = !!ref.trim() && !!on && on <= today && on >= from;
  return (<>
    <Modal open={open && !signing} onClose={onClose} title={say(BANK_SPACE_UI.recordAShippingGuarantee)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={() => setSigning(true)} className={btn.primary}>{say(BANK_SPACE_UI.reviewAndSign)}</button>
      </>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{/* (where the originals are, with the bank or not sent to it yet, the step that opens this says already) */}
          {say(w.body)}</p>
        {s.payment === "lc" && <p className="text-[13px] text-muted">{say(BANK_SPACE_UI.underACreditBanksIssue)}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="sg-ref">{say(BANK_SPACE_UI.theBankSReference)}</label><input id="sg-ref" value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="sg-on">{say(BANK_SPACE_UI.issuedOn)}</label><DayInput id="sg-on" value={on} min={from} max={today} onChange={(e) => setOn(e.target.value)} className={cx(field, "ltr")} /></div>
        </div>
      </div>
    </Modal>
    <SignDrawer open={signing} onClose={() => setSigning(false)} act={() => signedAct("recordGuarantee", s.id, ref.trim(), new Date(`${on}T12:00:00Z`).toISOString())}
      title={say(w.signTitle)}
      fields={[
        { label: say(BANK_SPACE_UI.shipment), value: s.id, mono: true },
        { label: say(BANK_SPACE_UI.bank), value: bank },
        { label: say(BANK_SPACE_UI.theBankSReference), value: ref.trim(), mono: true },
        { label: say(BANK_SPACE_UI.issuedOn), value: fmtDate(`${on}T12:00:00Z`, lang) },
      ]}
      confirmLabel={say(BANK_SPACE_UI.signAndRecord)}
      onSigned={(a) => { runSigned(me.actor, a); setSigning(false); setRef(""); onClose(); }} />
  </>);
}

/**
 * Delivered against the bank's shipping guarantee, each party's record of its next step on it (bank-words.ts): an original
 * bill handed to the shipping agent for the guarantee, the guarantee returned to the bank, and cancelled there.
 */
export function ReturnGuarantee({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const say = useSay();
  const w = returnGuaranteeWords(me.st, s, me.org.id);
  const g = guaranteeOf(s);
  if (!g || !w) return null;
  const record = () => (!guaranteeGivenBack(s) ? returnGuarantee : g.bank === me.org.id ? cancelGuarantee : returnGuaranteeToBank)(me.actor, s.id);
  return (
    <Modal open={open} onClose={onClose} title={say(w.title)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button onClick={() => { record(); onClose(); }} className={btn.primary}>{say(BANK_SPACE_UI.recordIt)}</button>
      </>}>
      <p className="text-[13px] text-muted">{say(w.body)}</p>
    </Modal>
  );
}

/**
 * The bank the seller presents the documents through, on a file paid through the banks: the bank its credit is
 * available with, or its remitting bank for a collection. Optional (a seller may present to the buyer's bank direct),
 * and asked only where it does something in Sila: with an eBL, before the seller endorses the bill on. The bank the
 * credit names comes first. Picked from the banks on Sila, or named by its trade finance e-mail: Sila sends it its link
 * to the file, and the eBL passes to it once Sila has verified it.
 */
export function SellerBankLine({ s, me }: { s: Shipment; me: Me }) {
  const { L } = useT();
  const say = useSay();
  const said = creditNames(creditOf(me.st, s));
  const banks = Object.values(me.st.orgs).filter((o) => o.kind === "bank" && o.verified === "verified" && !o.removed && o.id !== s.bank);
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const credit = said ? banks.find((o) => norm(o.name.en).includes(norm(said)) || norm(said).includes(norm(o.name.en))) : undefined;
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(credit?.id ?? (said ? "__new" : ""));
  const [other, setOther] = useState({ name: credit ? "" : said ?? "", country: "", email: "" });
  // whether it shows, the bank named and its link: the rules core decides (bank-card.ts sellerBankCard)
  const m = sellerBankCard(me.st, s, me.org.id);
  if (!m) return null;
  // its link to the file, from the seller: a bank that hasn't joined the file hears of it only so
  const { named, link, words: sb } = m;
  if (named) return (
    <div className="space-y-1.5 text-[12.5px] text-muted">
      <p>{say(sb.through)}</p>
      {link && (() => {
        const url = `${location.origin}/request/?t=${link.token}`, m = requestMessage(me.st, s, link, url);
        return <>
          <p>{say(sb.notOnSila)}</p>
          <ShareLink url={url} chat={requestChat(me.st, s, link, url)} title={m.subject} />
        </>;
      })()}
    </div>
  );
  const ok = pick === "__new" ? !!other.name.trim() && !!other.country && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(other.email.trim()) : !!pick;
  const countries = Object.entries(COUNTRY).sort((x, y) => L(x[1]).localeCompare(L(y[1])));
  const sorted = credit ? [credit, ...banks.filter((o) => o.id !== credit.id)] : banks;
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} className="text-[12.5px] font-medium text-accent-text">
      {s.payment === "lc" ? say(BANK_SPACE_UI.presentThroughYourOwnBank) : say(BANK_SPACE_UI.sendThroughYourOwnRemitting)}
    </button>
  );
  return (
    <div className="space-y-2 rounded-xl border border-line px-3 py-3 text-[13px]">
      <label htmlFor="sb-pick" className={label}>{say(BANK_SPACE_UI.theBankYouPresentThe)}</label>
      {sb.availableWith && <p className="text-[12px] text-muted">{say(sb.availableWith)}</p>}
      <Select id="sb-pick" value={pick} onChange={(e) => setPick(e.target.value)} className={field}>
        <option value="">{say(BANK_SPACE_UI.pickYourBank)}</option>
        {sorted.map((o) => <option key={o.id} value={o.id}>{L(o.name)} · {o.country}</option>)}
        <option value="__new">{say(BANK_SPACE_UI.anotherBank)}</option>
      </Select>
      {pick === "__new" && (
        <div className="grid gap-2 sm:grid-cols-3">
          <div><label htmlFor="sb-name" className={label}>{say(BANK_SPACE_UI.bank)}</label><input id="sb-name" value={other.name} onChange={(e) => setOther({ ...other, name: e.target.value })} className={field} /></div>
          <div><label htmlFor="sb-country" className={label}>{say(BANK_SPACE_UI.country)}</label>
            <Select id="sb-country" value={other.country} onChange={(e) => setOther({ ...other, country: e.target.value })} className={field}>
              <option value="" />
              {countries.map(([k, v]) => <option key={k} value={k}>{L(v)}</option>)}
            </Select></div>
          <div><label htmlFor="sb-email" className={label}>{say(BANK_SPACE_UI.tradeFinanceEMail)}</label><input id="sb-email" type="email" value={other.email} onChange={(e) => setOther({ ...other, email: e.target.value })} className={cx(field, "ltr")} /></div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button disabled={!ok} onClick={() => nameSellerBank(me.actor, s.id, pick === "__new" ? { name: other.name.trim(), country: other.country, email: other.email.trim() } : pick)} className={btn.primary}>{say(BANK_SPACE_UI.presentThroughThisBank)}</button>
        <button type="button" onClick={() => setOpen(false)} className={btn.ghost}>{say(UI.cancel)}</button>
      </div>
    </div>
  );
}
