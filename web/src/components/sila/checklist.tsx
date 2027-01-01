"use client";
import { useState } from "react";
import { ArrowRightLeft, BellRing, Check, ChevronDown, Eye, FilePlus, FileUp, Handshake, MessageSquareText, Plus, RotateCcw, ScanText, Send, Share2, ShieldQuestion, Wrench } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { askedAgain, DOC } from "@/lib/sila/catalog";
import { dueOf, exemptible, preferenceRows, isDueSoon, isOpen, isOverdue, askedRecently, remindedToday, choicesPicked, codeChoices, goodsLines, validPicks, ruleNote, ruleOptional, rowsAsking } from "@/lib/sila/engine";
import { dotted, type ListedRow } from "@/lib/sila/tariff";
import { listedRowRef, neededByWords, picksName } from "@/lib/sila/conformity-words";
import { ProductChoice } from "./product-choice";
import type { Me } from "@/lib/sila/me";
import { addInvoice, reuseContract, takeTripDoc, answerBrokerAsk, askDocument, askOptional, chooseSender, correctDetails, dropInvoice, passOn, recordExemption, declareWithoutPreference, chooseProducts, listedAgain, notListed, setProformaServes, setPurpose, setCarriage, resolveReview, shareAsk, withdrawAsk } from "@/lib/sila/store";
import { LIBRARY } from "@/lib/sila/library";
import { PURPOSE_NAME } from "@/lib/sila/conformity-words";
import { PURPOSES } from "@/lib/sila/types";
import { creditNote } from "@/lib/sila/doc-words";
import { countriesBy, originGroup, PAPER_TYPES } from "@/lib/sila/catalog";
import { otherSuppliersWords } from "@/lib/sila/goods-words";
import { HOME } from "@/lib/sila/home";
import { trucksOf } from "@/lib/sila/road";
import { askedOnly, termsWhy, earlierContract, suppliersOf, transportDoc, unnamedIssuer, withinUnion } from "@/lib/sila/engine";
import { canMarkHandover, askableOf, askRefusal, canReuseContract, tripDocFor, bankCredit, canAddInvoice, canAddSupplier, canAmend, canAnswerBrokerAsk, canAskDocument, canAskImporter, canAskSellerFor, canChooseSender, canDropInvoice, canPassOn, canRecordExemption, canClaimPreference, canForgoPreference, canAnswerListed, canChooseProducts, canSetPurpose, canSetProformaServes, canReturn, canWithdrawAsk, senderChoosable, shareTargets } from "@/lib/sila/policy";
import { hasAgent } from "@/lib/sila/catalog";
import type { NewParty } from "@/lib/sila/actions";
import { AgentPicker, partyOk } from "./sailing";
import { SurrenderSign } from "./surrender";
import type { ChecklistItem, Shipment } from "@/lib/sila/types";
import { addsFor } from "@/lib/sila/procedure";
import { useT } from "../i18n-provider";
import { upperFirst, type Lang } from "@/lib/i18n";
import { Badge, btn, Card, cx, DayInput, field, label, Modal, Select } from "../ui";
import { correctable, ItemBadge, OrgLine, Progress, questionTag, rel, onlyArrivalDate, submitOpen, submitRefusal, useNow, useSay } from "./bits";
import { AgencyNote } from "./agency";
import { agenciesOn } from "@/lib/sila/env";
import { Explain } from "./explain";
import { docHelp } from "@/lib/sila/terms";
import { partyLabel, roleOn } from "./release";
import { appointStage } from "./appoint";
import { GoodsPicker } from "./tariff-codes";
import { versionWords } from "@/lib/sila/doc-words";
import { brokerTurn, checklistCard } from "@/lib/sila/checklist-card";
import type { LeadAct } from "@/lib/sila/plan";
import { askForWords, brokerAskWords, checklistRowWords, dropInvoiceWords, exemptionLine, exemptWords, withoutPreferenceLine, agentPickerWords, nameAgentWords, readToConfirmWords, shareTitle } from "@/lib/sila/checklist-words";
import { CHECKLIST_UI } from "@/lib/sila/doc-ui";
import { UI } from "@/lib/sila/ui-words";
import { NewCompanyFields, newCompany, newCompanyOk } from "./new-company";
import { amendmentAsked, awaitsConfirm, creditCalls, customsAsked, docIn, fromQuestion, isRequested, keptByImporter, rowChecked, rowDoc, rowDocId, rowReason, sentBack, toAskOf, toSend } from "@/lib/sila/rows";

type Props = {
  s: Shipment;
  me: Me;
  /** the checklist as the file's page model carries it (own-page.ts); else worked out here */
  card?: unknown;
  onSubmit?: (key: string) => void;
  onReturn?: (key: string) => void;
  onRemind?: (owner: string, keys: string[]) => void;
  onView: (docId: string) => void;
  /** opens the document's sheet: what it is, what it must show, who, where and when */
  onOpen?: (key: string) => void;
  /** the importer chooses the file's broker, or signs the appointment of the one it waits for */
  onBroker?: () => void;
  readOnly?: boolean;
  /** "open" starts on the documents still needed, with a switch to every item. */
  initial?: "open" | "all";
  /** the act the file's step leads with (plan.ts planBi): on the file's own page only its row's button is dark */
  lead?: LeadAct;
};

/**
 * The documents for this shipment (Russia's rules for it, 07 §5.2), grouped by what can be done about them now:
 * to confirm (a field Sila read with low confidence, on a document you uploaded), your turn, waiting on others, later
 * (the bill of lading before loading, the delivery order before arrival), done.
 * Reminders are offered only for what is due within a week and wasn't reminded today. Customs sees the same groups,
 * read-only.
 */
export function Checklist({ s, me, onSubmit, onReturn, onRemind, onView, onOpen, onBroker, readOnly, initial = "all", card: model, lead }: Props) {
  const { L, lang } = useT();
  const now = useNow();
  const [showDone, setShowDone] = useState(initial === "all");
  const rules = me.st.rules;
  const party = !readOnly;
  // which documents are the reader's to do now, which wait on others, which come later: the file's checklist as this
  // reader sees it (checklist-card.ts), the same for every company
  const card = (model as ReturnType<typeof checklistCard> | undefined) ?? checklistCard(me.st, s, me.org.id, now, party);
  const { open, done, held, toConfirm, mineNow, othersNow, later, extra, owners, surrender } = card.data, { ownerOf } = card;
  const say = useSay(), hw = card.words;
  const canRemind = party && !!onRemind && (me.ws === "broker" || me.org.id === s.importer);
  const reminded = (org: string) => remindedToday(me.st.requests, s, org, now);
  // the owner shows on a row only where no heading names it already ("Your turn", a supplier's group)
  const row = (it: ChecklistItem, isLaterRow = false, owner = false) => <Row key={it.key} it={it} s={s} me={me} rule={rules.find((r) => r.id === it.rule)} onSubmit={onSubmit} onReturn={onReturn} onView={onView} onOpen={onOpen} onBroker={onBroker} readOnly={readOnly} lang={lang} later={isLaterRow} owner={owner} surrender={it.type === "DO" && it.owner === s.agent ? surrender : undefined} lead={lead} />;
  const head = (title: string, hint?: React.ReactNode, end?: React.ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-line bg-surface-2 px-5 py-2">
      <span className="flex flex-wrap items-baseline gap-x-2"><span className="text-[12.5px] font-semibold text-fg">{title}</span>{hint && <span className="text-[12px] text-faint">{hint}</span>}</span>
      {end}
    </div>
  );

  return (
    <Card>
      <div className="border-b border-line px-5 py-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold">{say(CHECKLIST_UI.documentsForThisShipment)}</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              {/* in counts what is with the importer too, as the bar beside it does */}
              {say(hw.count)}
            </p>
          </div>
          <Progress s={s} className="w-40" />
        </div>
      </div>

      <CarriageQuestion s={s} me={me} readOnly={readOnly} />
      <ProductsSaid s={s} me={me} readOnly={readOnly} />

      {toConfirm.length > 0 && (
        <section>
          {head(say(CHECKLIST_UI.toConfirm), say(hw.toConfirm))}
          <ul className="divide-y divide-line">{toConfirm.map((i) => row(i))}</ul>
        </section>
      )}

      {mineNow.length > 0 && (
        <section>
          {head(say(CHECKLIST_UI.yourTurn), say(hw.mineNow))}
          <ul className="divide-y divide-line">{mineNow.map((i) => row(i))}</ul>
        </section>
      )}

      {othersNow.length > 0 && (
        <section>
          {head(party ? say(CHECKLIST_UI.waitingOnOthers) : say(CHECKLIST_UI.stillToCome), card.nothingForYou ? say(CHECKLIST_UI.nothingForYouToDo) : undefined)}
          {owners.map((o) => {
            const items = othersNow.filter((i) => ownerOf(i) === o);
            // the appointment isn't chased: the broker answers it in its requests
            const chase = items.filter((i) => i.type !== "MANDATE");
            const soon = chase.some((i) => isOpen(i) && isDueSoon(i, now));
            return (
              <div key={o} className="border-b border-line last:border-b-0">
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-1 pt-3">
                  <span className="text-[12.5px] font-medium text-muted"><OrgLine org={me.st.orgs[o]} /></span>
                  {canRemind && soon && (askedRecently(me.st.requests, s, o, now) ? <span className="text-[12px] text-faint">{say(CHECKLIST_UI.askedToday)}</span> : reminded(o)
                    ? <span className="text-[12px] text-faint">{say(CHECKLIST_UI.remindedToday)}</span>
                    : <button onClick={() => onRemind!(o, chase.map((i) => i.key))} className={cx(btn.secondary, "px-2.5 py-1 text-[12.5px]")}><BellRing className="size-3.5" />{say(CHECKLIST_UI.remind)}</button>)}
                </div>
                <ul className="divide-y divide-line">{items.map((i) => row(i))}</ul>
              </div>
            );
          })}
        </section>
      )}

      {later.length > 0 && (
        <section>
          {/* usually later: sending one early is its owner's call (procedure.ts flags, not refusals) */}
          {head(say(CHECKLIST_UI.later), say(CHECKLIST_UI.notDueYet))}
          <ul className="divide-y divide-line">{later.map((i) => row(i, true, true))}</ul>
        </section>
      )}

      {extra.length > 0 && (
        <section>
          {head(say(CHECKLIST_UI.goodToAdd), say(CHECKLIST_UI.notRequired))}
          <ul className="divide-y divide-line">{extra.map((r, k) => {
            const ask = card.asks[k];
            return (
              <li key={r.id} className="flex flex-wrap items-start gap-3 px-5 py-3">
                <div className="min-w-0 flex-1 basis-64">
                  <div className="text-[13.5px] font-semibold text-fg">{L(r.label ?? DOC[r.type].name)}</div>
                  <p className="mt-0.5 text-[12.5px] text-muted">{L(ruleOptional(r, s)!)}</p>
                </div>
                <button onClick={() => askOptional(me.actor, s.id, r.id)} className={cx(btn.secondary, "max-w-full px-3 py-1.5 text-start")}>
                  {ask ? say(ask) : say(CHECKLIST_UI.addItToTheList)}
                </button>
              </li>
            );
          })}</ul>
        </section>
      )}

      {held.length > 0 && (
        <section>
          {head(say(hw.withImporter), say(CHECKLIST_UI.inNotSentToYou))}
          <ul className="divide-y divide-line">{held.map((i) => row(i, false, true))}</ul>
        </section>
      )}

      {done.length > 0 && (
        <section>
          {open.length > 0
            ? <button onClick={() => setShowDone(!showDone)} className="flex w-full items-center justify-between gap-3 border-b border-line bg-surface-2 px-5 py-2 text-start">
                <span className="text-[12.5px] font-semibold text-fg">{say(CHECKLIST_UI.done)} <span className="font-normal text-faint">{done.length}</span></span>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text">{showDone ? say(CHECKLIST_UI.hide) : say(CHECKLIST_UI.show)}<ChevronDown className={cx("size-4 transition", showDone && "rotate-180")} /></span>
              </button>
            : head(say(CHECKLIST_UI.done), `${done.length}`)}
          {(showDone || open.length === 0) && <ul className="divide-y divide-line">{done.map((i) => row(i, false, true))}</ul>}
        </section>
      )}
      {!readOnly && canAddInvoice(me.st, me.actor, s) && <MoreInvoices s={s} me={me} />}
      <Exemptions s={s} />
      <PreferenceForgone s={s} me={me} readOnly={readOnly} />
    </Card>
  );
}

/**
 * Another supplier's invoice, where the goods were bought from several suppliers: one invoice per supplier (the owner,
 * 24 December 2026, c64), and it gets its own link; one added and not sent yet can go.
 */
export function MoreInvoices({ s, me }: { s: Shipment; me: Me }) {
  const { L } = useT();
  const say = useSay();
  const [other, setOther] = useState(false);
  const [sup, setSup] = useState("");
  const [f, setF] = useState(newCompany());
  // its goods, picked in the ТН ВЭД as the first supplier's were (the owner, 6 November)
  const [codes, setCodes] = useState<string[]>([]);
  const [origin, setOrigin] = useState("");
  const ow = otherSuppliersWords("");
  const parts = [...new Set(s.checklist.filter((i) => i.part).map((i) => i.part!))];
  const unsent = parts.filter((n) => s.checklist.filter((i) => i.part === n).every((i) => !docIn(i) && toSend(i)) && canDropInvoice(me.st, me.actor, s, n));
  const others = canAddSupplier(me.st, me.actor, s);
  // the suppliers the importer knows, besides the file's own
  const known = Object.values(me.st.orgs).filter((o) => o.kind === "trading" && o.profile === "exporter" && !o.removed && o.id !== s.exporter);
  // (an EAEU or Arab supplier's origin is a duty-free claim: stated, as for the first supplier)
  const home = sup === "__new" ? f.country : me.st.orgs[sup]?.country ?? "";
  const ok = codes.length > 0 && (!!origin || originGroup(home) === "other") && (sup === "__new" ? newCompanyOk(f) : !!sup);
  const add = () => { addInvoice(me.actor, s.id, sup === "__new" ? { name: f.name.trim(), email: f.email.trim(), country: f.country } : sup, codes, origin || undefined); setOther(false); setSup(""); setCodes([]); setOrigin(""); };
  // (nothing to offer, nothing shown: c11)
  if (!others && !unsent.length) return null;
  return (
    <div className="border-t border-line px-5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        {others && <button onClick={() => setOther(!other)} aria-expanded={other} className={cx(btn.secondary, "px-3 py-1.5")}><Plus className="size-4" />{say(CHECKLIST_UI.anotherSupplierSInvoice)}</button>}
        {unsent.map((n) => <button key={n} onClick={() => dropInvoice(me.actor, s.id, n)} className={cx(btn.ghost, "px-3 py-1.5")}>{say(dropInvoiceWords(n))}</button>)}
      </div>
      {other && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Select id="inv-supplier" aria-label={say(CHECKLIST_UI.supplier)} value={sup} onChange={(e) => setSup(e.target.value)} className={cx(field, "sm:col-span-2")}>
            <option value="" disabled>{say(CHECKLIST_UI.whichSupplier)}</option>
            {known.map((o) => <option key={o.id} value={o.id}>{L(o.short)}</option>)}
            <option value="__new">{say(CHECKLIST_UI.aNewSupplier)}</option>
          </Select>
          {sup === "__new" && <>
            <NewCompanyFields id="inv" value={f} onChange={setF} nameLabel={say(CHECKLIST_UI.companyName)} except={[HOME.country]} className="sm:col-span-2" />
          </>}
          <Select aria-label={say(ow.madeIn)} value={origin} onChange={(e) => setOrigin(e.target.value)} className={cx(field, "sm:col-span-2")}>
            <option value="" disabled={!!home && originGroup(home) !== "other"}>{originGroup(home) === "other" ? say(ow.madeInOwn) : say(ow.madeIn)}</option>
            {countriesBy(L, [HOME.country]).map(([k, v]) => <option key={k} value={k}>{L(v)}</option>)}
          </Select>
          <div className="sm:col-span-2"><GoodsPicker union={withinUnion(s)} codes={codes} onChange={setCodes} label={codes.length ? say(CHECKLIST_UI.addMoreOfItsGoods) : say(CHECKLIST_UI.findItsGoods)} /></div>
          <p className="text-[12px] text-faint sm:col-span-2">{say(CHECKLIST_UI.itGetsItsOwnLink)}</p>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={!ok} onClick={add} className={cx(btn.primary, "px-3 py-1.5")}>{say(CHECKLIST_UI.addItsInvoice)}</button>
            <button onClick={() => setOther(false)} className={cx(btn.ghost, "px-3 py-1.5")}>{say(UI.cancel)}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Request a document, from the top of the file (the owner's decision, 29 October): any company on the file asks any
 * other for one beyond what the rules ask. The title is typed; one of Sila's documents, chosen as it is typed, keeps
 * Sila's checks on it. It joins their list as asked by you, and never holds up the declaration. A company related to
 * the shipment that isn't on the file yet (an inspection company, an insurer, the airline's cargo agent before it is
 * named) is asked by its name and e-mail (the owner, 31 October). What Sila wouldn't take is said before sending
 * (policy.ts askRefusal), never after: a document already asked of them shows as such.
 */
export function RequestDocument({ s, me }: { s: Shipment; me: Me }) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState("");
  const [fresh, setFresh] = useState<NewParty>(newCompany());
  if (!canAskDocument(me.st, s, me.actor)) return null;
  const parties = askableOf(me.st, s, me.actor);
  const kinds = LIBRARY.filter((e) => e.type !== "OTHER" && e.family !== "company" && e.family !== "customs" && !PAPER_TYPES.includes(e.type)).sort((a, b) => L(a.name).localeCompare(L(b.name)));
  // the title typed, or one of Sila's documents by its name in any of its languages
  const typed = title.trim().replace(/\s+/g, " ");
  const known = kinds.find((k) => [k.name.en, k.name.ru].some((n) => !!n && n.toLowerCase() === typed.toLowerCase()));
  const other = from === "__new";
  const freshOk = newCompanyOk(fresh) && /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(fresh.email.trim());
  // (what Sila wouldn't take, said here: a document already asked of them)
  const no = typed && from ? askRefusal(me.st, s, me.actor, known ? known.type : "OTHER", other ? undefined : from, known ? "" : typed) : undefined;
  const ok = !!typed && !!from && !no && (!other || freshOk);
  const close = () => { setOpen(false); setTitle(""); setFrom(""); setFresh(newCompany()); };
  const send = () => { askDocument(me.actor, s.id, known ? known.type : "OTHER", other ? { name: fresh.name.trim(), email: fresh.email.trim(), country: fresh.country } : from, known ? undefined : typed); close(); };
  return (
    <>
      <button onClick={() => setOpen(true)} className={cx(btn.secondary, "px-3 py-1.5 text-[13px]")}><FilePlus className="size-4" />{say(CHECKLIST_UI.requestADocument)}</button>
      <Modal open={open} onClose={close} title={say(CHECKLIST_UI.requestADocument)}
        footer={<><button onClick={close} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!ok} onClick={send} className={btn.primary}><Send className="size-4" />{say(CHECKLIST_UI.requestIt)}</button></>}>
        <div className="space-y-3">
          <div>
            <label className={label} htmlFor="ask-title">{say(CHECKLIST_UI.document)}</label>
            <input id="ask-title" list="ask-kinds" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} autoComplete="off" className={field} />
            <datalist id="ask-kinds">{kinds.map((k) => <option key={k.type} value={L(k.name)} />)}</datalist>
          </div>
          <div>
            <label className={label} htmlFor="ask-from">{say(CHECKLIST_UI.from)}</label>
            <Select id="ask-from" value={from} onChange={(e) => setFrom(e.target.value)} className={field}>
              <option value="" disabled>{say(CHECKLIST_UI.chooseACompany)}</option>
              {parties.map((o) => { const role = L(roleOn(me.st, s, o)); return <option key={o} value={o}>{L(partyLabel(me.st, s, o))}{role ? ` · ${role}` : ""}</option>; })}
              {/* (one on the file only by what it was asked asks those who asked it) */}
              {!askedOnly(s, me.org.id) && <option value="__new">{say(CHECKLIST_UI.anotherCompanyByItsE)}</option>}
            </Select>
          </div>
          {other && <NewCompanyFields id="ask-new" value={fresh} onChange={setFresh} nameLabel={say(CHECKLIST_UI.companyName)} />}
          {no ? <p className="text-[12.5px] text-bad">{L(no)}.</p>
            : <p className="text-[12.5px] text-muted">{other
              ? say(CHECKLIST_UI.silaEMailsTheCompany)
              : say(CHECKLIST_UI.itGoesOnTheCompany)}</p>}
        </div>
      </Modal>
    </>
  );
}

/**
 * Share a document a party asked for with other companies on the file (policy.ts shareTargets): its sender, as it
 * sends it or after, or its asker once it is in. `pick` alone: the choice inside the sending form, without its own button.
 */
export function ShareAsked({ s, me, it, pick }: { s: Shipment; me: Me; it: ChecklistItem; pick?: { value: string[]; onChange: (v: string[]) => void } }) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<string[]>([]);
  const targets = shareTargets(me.st, s, me.actor, it);
  if (!targets.length) return null;
  const value = pick?.value ?? to, set = pick?.onChange ?? setTo;
  const boxes = (
    <fieldset>
      <legend className={label}>{pick ? say(CHECKLIST_UI.alsoShareItWith) : say(CHECKLIST_UI.shareItWith)}</legend>
      <div className="space-y-1.5">
        {targets.map((o) => { const role = L(roleOn(me.st, s, o)); return (
          <label key={o} className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={value.includes(o)} onChange={(e) => set(e.target.checked ? [...value, o] : value.filter((x) => x !== o))} className="size-4 shrink-0 accent-sea-500" />
            {L(partyLabel(me.st, s, o))}{role ? <span className="text-muted"> · {role}</span> : null}
          </label>
        ); })}
      </div>
      {/* (sent along as it is sent, they are told once it is in; shared once in, they are told now) */}
      <p className="mt-1.5 text-[12px] text-muted">{pick ? say(CHECKLIST_UI.theySeeItAsYou) : say(CHECKLIST_UI.theySeeItAsYou2)}</p>
    </fieldset>
  );
  if (pick) return <div className="mt-4">{boxes}</div>;
  const close = () => { setOpen(false); setTo([]); };
  return (
    <>
      <button onClick={() => setOpen(true)} className={cx(btn.ghost, "px-2 py-1.5 text-[12.5px]")}><Share2 className="size-4" /><span className="hidden sm:inline">{say(CHECKLIST_UI.share)}</span></button>
      <Modal open={open} onClose={close} title={say(shareTitle(it.label))}
        footer={<><button onClick={close} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!to.length} onClick={() => { shareAsk(me.actor, s.id, it.key, to); close(); }} className={btn.primary}>{say(CHECKLIST_UI.shareIt)}</button></>}>
        {boxes}
      </Modal>
    </>
  );
}

function Row({ it, s, me, rule, onSubmit, onReturn, onView, onOpen, onBroker, readOnly, lang, later, owner, surrender, lead }: {
  it: ChecklistItem; s: Shipment; me: Me; rule?: Me["st"]["rules"][number]; onSubmit?: (k: string) => void; onReturn?: (k: string) => void; onView: (d: string) => void; onOpen?: (k: string) => void; onBroker?: () => void; readOnly?: boolean; lang: Lang; later?: boolean; owner?: boolean; surrender?: string; lead?: LeadAct;
}) {
  // (a dark button for the act the file's step leads with, and no other; on a page without one, each row's own)
  const leads = (kind: LeadAct["kind"], row = false) => !lead || (lead.kind === kind && (!row || lead.keys.includes(it.key)));
  const { L } = useT();
  const waitsOnBroker = brokerTurn(me.st, s, it);
  const mine = it.owner === me.org.id && !waitsOnBroker;
  // a party that won't use its link: the importer or its broker adds its document as received outside Sila
  // (never one that is with the importer, not sent on to this party yet: it is the importer's and its sender's)
  const forThem = !readOnly && !mine && isOpen(it) && !keptByImporter(it) && !!onSubmit && addsFor(me.st, s, me.actor, it);
  const choosing = !readOnly && canChooseSender(me.st, me.actor, s) && senderChoosable(s, it);
  // asked for by customs or an agency, with the importer's side to decide: ask whoever issues it, or answer it yourselves
  const passable = !readOnly && canPassOn(s, me.actor, it);
  // the broker's appointment is signed in Sila, never uploaded: where it stands, and the importer's step on it
  const stage = it.type === "MANDATE" && isOpen(it) ? appointStage(me.st, s) : undefined;
  const isImporter = me.org.id === s.importer, say = useSay(), rw = checklistRowWords(me.st, s, it, me.actor, { later, surrender });
  const appointing = !readOnly && isImporter && !!onBroker && (stage === "choose" || stage === "sign");
  // (a row under "Later" says already when the goods arrive: the refusal saying only that isn't said again)
  const refusal = submitRefusal(me.st, s, me.actor, it), why = refusal?.reason, whySaid = later && onlyArrivalDate(refusal);
  // (nor what it is made from, which isn't in yet: its "After …'s proforma invoice" says so; audit 15 November, N15)
  const open1 = submitOpen(me.st, s, me.actor, it)[0], still = later && open1?.code === "made_from" ? undefined : open1;
  const overdue = isOverdue(it, useNow());
  const doc = rowDoc(me.st, it);
  // an amended or replacement copy asked for by customs or an agency: the request's own row carries the status
  const correcting = !!doc && !fromQuestion(it) && s.checklist.some((x) => fromQuestion(x) && x.type === it.type && isOpen(x));
  const [signing, setSigning] = useState<string | null>(null);
  // the delivery order with no agent named yet: the importer's side names the line's agent at arrival, who gets its own
  // link and issues it there; uploading it themselves stays the fallback
  const askAgent = !readOnly && it.type === "DO" && isOpen(it) && !docIn(it) && !s.agent && hasAgent(s.mode) && canAmend(me.st, s, me.actor);
  return (
    <li className={cx("px-5 py-3", mine && isOpen(it) && "bg-sea-300/[0.07]")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {onOpen
              ? <button onClick={() => onOpen(it.key)} className="-my-1 py-1 text-start text-[13.5px] font-semibold text-fg underline decoration-line-strong decoration-1 underline-offset-[3px] hover:decoration-fg">{L(it.label)}</button>
              : <span className="text-[13.5px] font-semibold text-fg">{L(it.label)}</span>}
            {customsAsked(it) && <Badge tone="mark">{L(questionTag(s, me.st, it))}</Badge>}
            {/* what the document is, and the rule that asks for it on this file */}
            <Explain title={it.label} body={[...(docHelp(it.type, s)?.body ?? []), ...(rule ? [ruleNote(rule, s, me.st)] : []), ...(creditCalls(it) ? [{ en: "The letter of credit calls for it: the supplier presents it to the bank to be paid.", ru: "Этого требует аккредитив: поставщик представляет документ в банк для получения оплаты." }] : [])]} className="-ms-1" />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            {(owner || choosing) && (choosing
              // several suppliers on the file: which of them sends it, the importer's to say (also under a supplier's
              // heading, which names the sender but can't change it)
              ? <Select aria-label={say(CHECKLIST_UI.whoSendsIt)} value={it.owner} onChange={(e) => chooseSender(me.actor, s.id, it.key, e.target.value)} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[12px]">
                  {suppliersOf(s).map((o) => <option key={o} value={o}>{L(me.st.orgs[o]?.short ?? { en: o })}</option>)}
                </Select>
              : <span className="inline-flex items-center gap-1">{/* (the issuer the file doesn't name yet, for everyone: the broker it waits with doesn't issue it) */}
                {unnamedIssuer(me.st, s, it) ? upperFirst(L(unnamedIssuer(me.st, s, it)!)) : mine ? <span className="font-medium text-navy-800">{say(CHECKLIST_UI.you)}</span> : <OrgLine org={me.st.orgs[it.owner]} />}</span>)}
            {creditCalls(it) && <span>{say(CHECKLIST_UI.forTheLetterOfCredit)}</span>}
            {/* while the agencies aren't on Sila, customs gets the goods' own documents: the agency each is for */}
            {me.ws === "customs" && it.layer === "goods" && !agenciesOn() && rw.requiredBy && <span>{say(rw.requiredBy)}</span>}
            {rw.requested && <span>{say(rw.requested)}</span>}
            {rw.status ? <span>{say(rw.status)}</span>
                // (with the importer, not sent on yet: nothing of its deadline to a party it isn't sent to)
                : keptByImporter(it) ? null
                // no deadline until the dates that set it are known
                : dueOf(it) ? <span className={cx(overdue && "font-medium text-warn")}>{say(CHECKLIST_UI.due)} {fmtDate(dueOf(it), lang)} · {rel(dueOf(it)!, lang)}</span> : null}
            {doc && <span className="ltr font-mono text-[12px] text-faint">{doc.number}</span>}
            {doc && doc.version > 1 && <span className="text-[12px] text-faint">{say(versionWords(doc.version))}</span>}
            {rw.ebl && <span className="font-medium text-sea-600">{say(rw.ebl)}</span>}
            {rw.seenBy && <span className="text-faint">{say(rw.seenBy)}</span>}
          </div>
          {/* the eBL in Sila, where it stands: drafted, with the shipper, approved, or being amended by its issuer */}
          {rw.draft && <div className="mt-1 text-[12px] font-medium text-sea-600">{say(rw.draft)}</div>}
          {rowDocId(it) && creditNote(me.st, s, it) && <div className="mt-0.5 text-[12px] text-muted">{L(creditNote(me.st, s, it)!)}</div>}
          {awaitsConfirm(it) && <ReadToConfirm it={it} s={s} me={me} readOnly={readOnly} />}
          {isOpen(it) && termsWhy(s, it) && <div className="mt-0.5 text-[12px] text-muted">{say(termsWhy(s, it)!)}</div>}
          {isOpen(it) && <AgencyNote s={s} st={me.st} it={it} />}
          {rw.surrender && <div className="mt-0.5 text-[12px] text-muted">{say(rw.surrender)}</div>}
          {amendmentAsked(it) && <div className="mt-2 flex items-start gap-2 rounded-lg bg-mark-soft px-3 py-2 text-[12.5px] text-mark"><Wrench className="mt-px size-3.5 shrink-0" /><span>{L(amendmentAsked(it)!.reason)}</span></div>}
          <BrokerAsk it={it} s={s} me={me} readOnly={readOnly} />
          {rowReason(it) && (sentBack(it) || customsAsked(it)) && (
            <div className={cx("mt-2 flex items-start gap-2 rounded-lg px-3 py-2 text-[12.5px]", customsAsked(it) ? "bg-mark-soft text-mark" : "bg-bad-soft text-bad")}>
              {customsAsked(it) ? <ShieldQuestion className="mt-px size-3.5 shrink-0" /> : <Wrench className="mt-px size-3.5 shrink-0" />}
              <span>{L(rowReason(it)!)}</span>
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {correcting ? <span className="px-1 text-[12px] text-muted">{L(askedAgain(it.type))}</span>
            // (one being corrected before it was sent on: the line under its name says so, no problem badge for this party)
            : !waitsOnBroker && !(keptByImporter(it) && sentBack(it)) && <ItemBadge it={it} arrives={readOnly ? s.eta : undefined} quiet />}
          {doc && <button onClick={() => onView(doc.id)} className={cx(btn.ghost, "px-2 py-1.5")} aria-label={say(UI.view)}><Eye className="size-4" /><span className="hidden sm:inline">{say(UI.view)}</span></button>}
          {/* a document asked for beyond the law's: whoever asked withdraws it while it isn't sent */}
          {/* a document asked for and in: its asker, or its sender, shares it with another company on the file */}
          {!readOnly && isRequested(it) && docIn(it) && <ShareAsked s={s} me={me} it={it} />}
          {!readOnly && canWithdrawAsk(it, me.actor) && <button onClick={() => withdrawAsk(me.actor, s.id, it.key)} className={cx(btn.ghost, "px-2 py-1.5 text-[12.5px]")}>{say(UI.withdraw)}</button>}
          {/* its sender corrects a document already in, of its own accord: a new version, the earlier one kept */}
          {!readOnly && !!onSubmit && !correcting && correctable(me.st, s, me.actor, it) && <button onClick={() => onSubmit(it.key)} className={cx(btn.ghost, "px-2 py-1.5")} title={say(CHECKLIST_UI.sendACorrectedVersion)} aria-label={say(CHECKLIST_UI.sendACorrectedVersion)}><FileUp className="size-4" /><span className="hidden sm:inline">{say(CHECKLIST_UI.correct)}</span></button>}
          {!readOnly && (me.ws === "broker" || me.org.id === s.importer) && onReturn && doc && rowChecked(it) && !it.fromPapers && it.type !== "MANDATE" && it.owner !== me.org.id && canReturn(me.st, me.actor, s, it) && (
            // (a credit's amendment, the importer's to ask of its bank, named on the button: an icon alone hid it, the
            // owner, 8 November)
            bankCredit(me.st, it)
              ? <button onClick={() => onReturn(it.key)} className={cx(btn.secondary, "px-2.5 py-1.5 text-[12.5px]")}><RotateCcw className="size-4" />{say(CHECKLIST_UI.askForAnAmendment)}</button>
              : <button onClick={() => onReturn(it.key)} className={cx(btn.ghost, "px-2 py-1.5")} title={say(CHECKLIST_UI.returnForCorrection)} aria-label={say(CHECKLIST_UI.returnForCorrection)}><RotateCcw className="size-4" /></button>
          )}
          {/* under a credit, a document presented to the bank: the broker asks the importer, which decides (policy.ts canAskImporter) */}
          {!readOnly && onReturn && canAskImporter(me.st, me.actor, s, it) && <button onClick={() => onReturn(it.key)} className={cx(btn.secondary, "px-2.5 py-1.5 text-[12.5px]")}><RotateCcw className="size-4" />{L(brokerAskWords(me.st, s, it, me.org.id).button)}</button>}
        </div>
      </div>
      {appointing && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={onBroker} className={cx(leads("broker") ? btn.primary : btn.secondary, "px-3 py-1.5")}><Handshake className="size-4" />{stage === "sign" ? say(CHECKLIST_UI.signTheAppointment) : say(CHECKLIST_UI.chooseTheBroker)}</button>
        </div>
      )}
      {askAgent && <NameAgent s={s} me={me} quiet={later || !leads("details")} />}
      {!readOnly && isOpen(it) && it.type !== "MANDATE" && ((surrender && !later) || (mine && onSubmit) || forThem || passable) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {passable && <button onClick={() => passOn(me.actor, s.id, [it.key])} className={cx(leads("passOn", true) ? btn.primary : btn.secondary, "px-3 py-1.5")}><Send className="size-4" />{say(askForWords(me.st, toAskOf(it)))}</button>}
          {forThem && (why ? !whySaid && <span className="text-[12.5px] text-muted">{L(why)}</span> : <button onClick={() => onSubmit!(it.key)} className={cx(btn.secondary, "px-3 py-1.5")}><FileUp className="size-4" />{say(CHECKLIST_UI.upload)}</button>)}
          {surrender && !later && <button onClick={() => setSigning(surrender)} className={cx(leads("surrender") ? btn.primary : btn.secondary, "px-3 py-1.5")}><ArrowRightLeft className="size-4" />{say(CHECKLIST_UI.surrenderTheEbl)}</button>}
          {mine && onSubmit && (why
            ? !whySaid && <span className="text-[12.5px] text-muted">{L(why)}</span>
            : <>
              <button onClick={() => onSubmit(it.key)} className={cx(later || still || passable || !leads("submit", true) ? btn.secondary : btn.primary, "px-3 py-1.5")}>
                <FileUp className="size-4" />{sentBack(it) ? say(CHECKLIST_UI.sendACorrection) : say(CHECKLIST_UI.submit)}
              </button>
              {still && <span className="self-center text-[12.5px] text-muted">{L(still.reason)}</span>}
            </>
          )}
        </div>
      )}
      {!readOnly && canRecordExemption(me.st, s, me.actor, it) && <Exempt s={s} me={me} it={it} />}
      {!readOnly && isOpen(it) && preferenceRows(me.st, s).includes(it) && canForgoPreference(me.st, s, me.actor) && <WithoutPreference s={s} me={me} />}
      {/* the importer's contract with this supplier, held from an earlier file, stands for this one (QA RL-09) */}
      {/* the goods are paid on a proforma and have no invoice of their own: the one document answers both rows (QA RL-09) */}
      {!readOnly && canSetProformaServes(me.st, s, me.actor, it) && isOpen(it) && <div className="mt-2"><button onClick={() => setProformaServes(me.actor, s.id, !s.proformaServes)} className={cx(btn.secondary, "px-3 py-1.5")}>{say(s.proformaServes ? CHECKLIST_UI.proformaServesNot : CHECKLIST_UI.proformaServes)}</button></div>}
      {/* a truck's document from another file of the same truck (QA RD-07) */}
      {!readOnly && tripDocFor(me.st, s, me.actor, it) && <div className="mt-2"><button onClick={() => takeTripDoc(me.actor, s.id, it.key)} className={cx(btn.secondary, "px-3 py-1.5")}><FileUp className="size-4" />{say(CHECKLIST_UI.useTheSameTrucks)} <span className="ltr font-mono text-[12px] text-muted">{tripDocFor(me.st, s, me.actor, it)!.file.id}</span></button></div>}
      {!readOnly && canReuseContract(me.st, s, me.actor, it) && <div className="mt-2"><button onClick={() => reuseContract(me.actor, s.id)} className={cx(btn.secondary, "px-3 py-1.5")}><FileUp className="size-4" />{say(CHECKLIST_UI.useTheContractFromAnEarlierFile)} <span className="ltr font-mono text-[12px] text-muted">{earlierContract(me.st, s)?.number}</span></button></div>}
      {(it.type === "COC" || it.type === "DOCONF") && isOpen(it) && <Listed s={s} me={me} it={it} readOnly={readOnly} />}
      {(it.type === "COC" || it.type === "DOCONF" || it.type === "DECLNOTICE") && isOpen(it) && <PurposeOf s={s} me={me} readOnly={readOnly} />}
      <SurrenderSign s={s} me={me} doc={signing} onClose={() => setSigning(null)} />
    </li>
  );
}

/**
 * Under a credit, the broker's request to the importer on a document presented to the bank: said to both (asked, and
 * how the importer answered), with the importer's two answers; and the importer's point beside the bank's, said to the
 * seller correcting it (checklist-words.ts brokerAskWords).
 */
function BrokerAsk({ it, s, me, readOnly }: { it: ChecklistItem; s: Shipment; me: Me; readOnly?: boolean }) {
  const { L } = useT();
  const [answering, setAnswering] = useState(false);
  const [text, setText] = useState("");
  const w = brokerAskWords(me.st, s, it, me.org.id);
  if (!w.note && !w.also) return null;
  const answers = !readOnly && canAnswerBrokerAsk(me.st, me.actor, s, it);
  return (
    <>
      {w.note && <div className="mt-2 flex items-start gap-2 rounded-lg bg-mark-soft px-3 py-2 text-[12.5px] text-mark"><MessageSquareText className="mt-px size-3.5 shrink-0" /><span>{L(w.note)}</span></div>}
      {w.also && <div className="mt-2 flex items-start gap-2 rounded-lg bg-bad-soft px-3 py-2 text-[12.5px] text-bad"><Wrench className="mt-px size-3.5 shrink-0" /><span>{L(w.also)}</span></div>}
      {answers && !answering && (
        <div className="mt-2 flex flex-wrap gap-2">
          {canAskSellerFor(me.st, me.actor, s, it) && <button onClick={() => answerBrokerAsk(me.actor, s.id, it.key, { seller: true })} className={cx(btn.primary, "px-3 py-1.5")}><Send className="size-4" />{L(w.askSeller)}</button>}
          <button onClick={() => setAnswering(true)} className={cx(btn.secondary, "px-3 py-1.5")}><MessageSquareText className="size-4" />{L(w.answer)}</button>
        </div>
      )}
      {answers && answering && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className={cx(field, "min-w-0 flex-1")} aria-label={L(w.answer)} />
          <button disabled={!text.trim()} onClick={() => { answerBrokerAsk(me.actor, s.id, it.key, { text: text.trim() }); setAnswering(false); setText(""); }} className={cx(btn.primary, "px-3 py-1.5")}>{L(w.answer)}</button>
        </div>
      )}
    </>
  );
}

/**
 * A document its body may lift for these goods (Rosselkhoznadzor's permit for goods it judges low-risk): where the body did, the
 * importer's side records its decision with the reference, and the document is no longer asked.
 */
function Exempt({ s, me, it }: { s: Shipment; me: Me; it: ChecklistItem }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");
  const [on, setOn] = useState("");
  const q = exemptible(me.st, s, it);
  if (!q) return null;
  const ew = exemptWords(q.body);
  if (!open) return <div className="mt-1"><button onClick={() => setOpen(true)} className={cx(btn.ghost, "px-2.5 py-1 text-[12.5px] text-muted")}>{say(ew.button)}</button></div>;
  return (
    <div className="mt-2 flex flex-wrap items-end gap-2 rounded-lg bg-surface-2 px-3 py-2.5">
      <label className="text-[12.5px] font-medium">{say(ew.ref)}
        <input value={ref} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr mt-1 w-48 py-1.5")} /></label>
      <label className="text-[12.5px] font-medium">{say(CHECKLIST_UI.decidedOn)}
        <DayInput value={on} onChange={(e) => setOn(e.target.value)} className={cx(field, "mt-1 py-1.5")} /></label>
      <button disabled={!ref.trim()} onClick={() => { recordExemption(me.actor, s.id, it.key, ref, on || undefined); setOpen(false); }} className={cx(btn.primary, "px-3 py-1.5")}>{say(CHECKLIST_UI.recordTheExemption)}</button>
      <button onClick={() => setOpen(false)} className={cx(btn.ghost, "px-3 py-1.5")}>{say(UI.cancel)}</button>
    </div>
  );
}

/**
 * The technical regulations' list rows a certificate or declaration of conformity is asked on, each by name and code.
 * The set-up settled what the goods are (the products asked with each code a row doesn't settle by itself), so the row
 * asks nothing more (the owner, 22 December 2026, audit R2-41); a row said earlier not to be the goods stays here, to
 * take back (actions.ts listedAgain).
 */
function Listed({ s, me, it, readOnly }: { s: Shipment; me: Me; it: ChecklistItem; readOnly?: boolean }) {
  const say = useSay();
  const { asking, said } = rowsAsking(me.st, s, it.type);
  if (!asking.length && !said.length) return null;
  const may = !readOnly && canAnswerListed(me.st, s, me.actor);
  // (what is needed, said once, with the list rows that ask it under the "?", and one answer: the goods aren't these
  // products; the owner, c53, c63, c107)
  const rows = (xs: { hs: string; row: ListedRow }[]) => xs.flatMap((x) => [listedRowRef(x.row), { en: `${dotted(x.hs)}: ${x.row.name}` }]);
  return (
    <div className="mt-2 space-y-1.5 text-[12.5px]">
      {asking.length > 0 && <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-muted">{say(neededByWords(asking.map((x) => x.row)))}<Explain title={CHECKLIST_UI.listedRows} body={rows(asking)} /></span>
        {may && <button onClick={() => asking.forEach((x) => notListed(me.actor, s.id, x.hs, x.row.key))} className={cx(btn.secondary, "shrink-0 px-2.5 py-1 text-[12.5px]")}>{say(CHECKLIST_UI.notTheseProducts)}</button>}
      </div>}
      {said.length > 0 && <div className="flex flex-wrap items-center justify-between gap-2 text-muted">
        <span className="inline-flex items-center gap-1">{say(CHECKLIST_UI.saidNotListed)}<Explain title={CHECKLIST_UI.listedRows} body={rows(said)} /></span>
        {may && <button onClick={() => said.forEach((x) => listedAgain(me.actor, s.id, x.hs, x.row.key))} className={cx(btn.secondary, "shrink-0 px-2.5 py-1 text-[12.5px]")}>{say(CHECKLIST_UI.takeItBack)}</button>}
      </div>}
    </div>
  );
}

/**
 * What the goods are under each code whose documents the code alone doesn't settle (engine.ts codeChoices). The opening
 * form asks it with the code, so here it is one line of what was said, with who said it, to change on request; asked here
 * only for a code that came on the file later, where it is added (actions.ts chooseProducts).
 */
function ProductsSaid({ s, me, readOnly }: { s: Shipment; me: Me; readOnly?: boolean }) {
  const say = useSay();
  const [open, setOpen] = useState<string>();
  const codes = [...new Set(goodsLines(me.st, s).map((l) => l.hs))].filter((hs) => codeChoices(hs).length);
  if (!codes.length || !canChooseProducts(me.st, s, me.actor)) return null;
  return (
    <div className="space-y-1.5 border-b border-line bg-surface-2 px-5 py-2.5">
      {codes.map((hs) => {
        const picks = choicesPicked(s, hs);
        if (!picks || open === hs) return <ProductChoice key={hs} hs={hs} alone picks={picks} readOnly={readOnly} onPick={(p) => { if (validPicks(hs, p)) { chooseProducts(me.actor, s.id, hs, p); setOpen(undefined); } }} />;
        return (
          <div key={hs} className="flex flex-wrap items-start justify-between gap-2 text-[12.5px] text-muted">
            <span className="min-w-0 flex-1 basis-64"><span className="ltr font-mono text-[12px] text-fg">{dotted(hs)}</span> · {picksName(hs, picks, codeChoices(hs)).map((x) => say(x)).join("; ")}</span>
            {!readOnly && <button onClick={() => setOpen(hs)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1 text-[12.5px]")}>{say(CHECKLIST_UI.change)}</button>}
          </div>
        );
      })}
    </div>
  );
}

/**
 * What only the parties know of the carriage and the goods, said while the declaration is still to come: by road, a change
 * of truck on the way (перецепка: the chain of carriers, the power of attorney and the onward vehicle's papers follow;
 * actions.ts setCarriage). (Goods in parts are said at setup, never here: the owner, 17 December.)
 */
function CarriageQuestion({ s, me, readOnly }: { s: Shipment; me: Me; readOnly?: boolean }) {
  const say = useSay();
  if (readOnly || !canMarkHandover(me.st, s, me.actor)) return null;
  // (nothing asked at setup: marked when it happens, before or after the Union's border, and the trucks shown once their
  // papers name them, the first and the onward; road.ts trucksOf)
  const tk = s.handover ? trucksOf(me.st, s, transportDoc(me.st, s)) : undefined;
  const mark = (inUnion: boolean) => setCarriage(me.actor, s.id, { handover: true, inUnion });
  const btn = "rounded-md border border-line px-2.5 py-1 text-[12px] text-muted hover:border-line-strong hover:text-fg";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-5 py-2.5 text-[12.5px]">
      <span className="text-fg">{say(CHECKLIST_UI.handover)}</span>
      {!s.handover ? <>
        <button type="button" className={btn} onClick={() => mark(false)}>{say(CHECKLIST_UI.handoverBefore)}</button>
        <button type="button" className={btn} onClick={() => mark(true)}>{say(CHECKLIST_UI.handoverAfter)}</button>
      </> : <>
        <span className="text-muted">{say(s.handoverInUnion ? CHECKLIST_UI.handoverAfter : CHECKLIST_UI.handoverBefore)}{tk?.first && tk.onward ? ` · ${tk.first} → ${tk.onward}` : ""}</span>
        <button type="button" className={btn} onClick={() => setCarriage(me.actor, s.id, { handover: false })}>{say(CHECKLIST_UI.handoverUndo)}</button>
      </>}
    </div>
  );
}

/** What the goods are imported for where it lifts the proof of conformity: the declarant says it, or takes it back (actions.ts setPurpose). */
function PurposeOf({ s, me, readOnly }: { s: Shipment; me: Me; readOnly?: boolean }) {
  const say = useSay();
  // (the set-up settles what the goods are: the row asks nothing more, and shows a purpose only where one was stated, to
  // take back; the owner, 22 December 2026, audit R2-41)
  if (readOnly || !s.purpose || !canSetPurpose(me.st, s, me.actor)) return null;
  return (
    <label className="mt-2 block text-[12.5px] font-medium">{say(CHECKLIST_UI.purposeOfImport)}
      <Select value={s.purpose ?? ""} onChange={(e) => setPurpose(me.actor, s.id, e.target.value as never)} className={cx(field, "mt-1 py-1.5")}>
        <option value="">{say(CHECKLIST_UI.ordinaryImport)}</option>
        {PURPOSES.map((p) => <option key={p} value={p}>{say(PURPOSE_NAME[p])}</option>)}
      </Select>
      {/* a select shows one line: what is chosen, in full, under it on a phone */}
      <span className="mt-1 block font-normal text-muted sm:hidden">{say(s.purpose ? PURPOSE_NAME[s.purpose] : CHECKLIST_UI.ordinaryImport)}</span>
    </label>
  );
}

/**
 * The certificate of origin for the tariff preference doesn't come: the declarant declares the goods without it, at the
 * full rate, and signing no longer waits for it (actions.ts declareWithoutPreference; the owner, 21 December 2026).
 */
function WithoutPreference({ s, me }: { s: Shipment; me: Me }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  if (!open) return <div className="mt-1"><button onClick={() => setOpen(true)} className={cx(btn.ghost, "px-2.5 py-1 text-[12.5px] text-muted")}>{say(CHECKLIST_UI.declareWithoutPreference)}</button></div>;
  return (
    <div className="mt-2 rounded-lg bg-surface-2 px-3 py-2.5 text-[12.5px]">
      <p className="text-muted">{say(CHECKLIST_UI.withoutPreferenceMeans)}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button onClick={() => { declareWithoutPreference(me.actor, s.id, true); setOpen(false); }} className={cx(btn.primary, "px-3 py-1.5")}>{say(CHECKLIST_UI.declareWithoutPreference)}</button>
        <button onClick={() => setOpen(false)} className={cx(btn.ghost, "px-3 py-1.5")}>{say(UI.cancel)}</button>
      </div>
    </div>
  );
}

/** The goods declared without the tariff preference: one line (who, when), and the declarant may claim it again. */
function PreferenceForgone({ s, me, readOnly }: { s: Shipment; me: Me; readOnly?: boolean }) {
  const say = useSay();
  if (!s.withoutPreference) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-2.5 text-[12.5px] text-muted">
      <span>{say(withoutPreferenceLine(me.st, s.withoutPreference))}</span>
      {!readOnly && canClaimPreference(me.st, s, me.actor) && <button onClick={() => declareWithoutPreference(me.actor, s.id, false)} className={cx(btn.ghost, "px-2.5 py-1 text-[12.5px]")}>{say(CHECKLIST_UI.claimThePreferenceAgain)}</button>}
    </div>
  );
}

/** What a body lifted for these goods, by its own decision: one line each (who, when, the reference). */
export function Exemptions({ s }: { s: Shipment }) {
  const say = useSay();
  if (!s.exemptions?.length) return null;
  return (
    <ul className="divide-y divide-line border-t border-line">
      {s.exemptions.map((x) => {
        return <li key={x.rule} className="px-5 py-2.5 text-[12.5px] text-muted">
          {say(exemptionLine(x))}
        </li>;
      })}
    </ul>
  );
}

/**
 * A field Sila read with low confidence on a document: the company that uploaded it confirms it or corrects it; everyone
 * else sees who it waits on.
 */
function ReadToConfirm({ it, s, me, readOnly }: { it: ChecklistItem; s: Shipment; me: Me; readOnly?: boolean }) {
  const say = useSay();
  const [fixing, setFixing] = useState(false);
  const [value, setValue] = useState("");
  const r = me.st.reviews.find((x) => x.shipment === s.id && x.doc === rowDocId(it) && x.state === "open");
  if (!r) return null;
  const uploader = me.st.docs[r.doc]?.submittedBy, rw = readToConfirmWords(me.st, r);
  if (readOnly || uploader !== me.org.id)
    return <div className="mt-1 text-[12px] font-medium text-sea-600">{say(rw.waiting)}</div>;
  return (
    <div className="mt-2 rounded-lg bg-info-soft px-3 py-2.5 text-[12.5px]">
      <div className="flex items-start gap-2 text-info"><ScanText className="mt-px size-3.5 shrink-0" /><span>{say(rw.read)}</span></div>
      {fixing ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input value={value} onChange={(e) => setValue(e.target.value)} aria-label={say(rw.field)} className={cx(field, "ltr w-56 py-1.5 font-mono text-[12.5px]")} />
          <button disabled={!value.trim()} onClick={() => resolveReview(me.actor, r.id, value)} className={cx(btn.primary, "px-3 py-1.5")}>{say(CHECKLIST_UI.saveTheCorrection)}</button>
          <button onClick={() => setFixing(false)} className={cx(btn.ghost, "px-3 py-1.5")}>{say(UI.cancel)}</button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={() => resolveReview(me.actor, r.id)} className={cx(btn.primary, "px-3 py-1.5")}><Check className="size-4" />{say(rw.itSays)}</button>
          <button onClick={() => { setValue(r.read); setFixing(true); }} className={cx(btn.secondary, "px-3 py-1.5")}>{say(CHECKLIST_UI.correctIt)}</button>
        </div>
      )}
    </div>
  );
}

export function docName(t: keyof typeof DOC) { return DOC[t].name; }

/** Name the agent at arrival from the delivery order's line: one on Sila, or a company by its e-mail, sent its own link. */
export function NameAgent({ s, me, quiet }: { s: Shipment; me: Me; quiet?: boolean }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [agent, setAgent] = useState<string | NewParty | undefined>(undefined);
  if (!open) return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {/* (under "Later" it isn't the one thing to do now: as a row's Submit there, not the page's dark button) */}
      <button onClick={() => setOpen(true)} className={cx(quiet ? btn.secondary : btn.primary, "px-3 py-1.5")}><Send className="size-4" />{say(nameAgentWords(me.st, s))}</button>
      <span className="text-[12.5px] text-muted">{say(CHECKLIST_UI.itIssuesTheDeliveryOrder)}</span>
    </div>
  );
  return (
    <div className="mt-2 max-w-md space-y-2 rounded-xl border border-line bg-surface-solid/70 p-3">
      <AgentPicker id={`agent-${s.id}`} mode={s.mode} s={s} value={agent} onChange={setAgent} st={me.st} title={say(agentPickerWords(me.st, s))} />
      <div className="flex gap-2">
        <button disabled={!agent || !partyOk(agent)} onClick={() => { correctDetails(me.actor, s.id, { agent: agent! }); setOpen(false); }} className={cx(btn.primary, "px-3 py-1.5")}><Send className="size-4" />{say(CHECKLIST_UI.sendItsLink)}</button>
        <button onClick={() => setOpen(false)} className={cx(btn.ghost, "px-3 py-1.5")}>{say(UI.cancel)}</button>
      </div>
    </div>
  );
}

/** The broker's appointment, waiting on the broker: to register on Sila, or to accept the appointment signed for this file. */
