"use client";
import { ownChecksCard, type OwnChecksCard } from "@/lib/sila/party-cards";
import Link from "next/link";
import { LIVE } from "@/lib/mode";
import { useRef, useState } from "react";
import { CircleAlert, CircleCheck, CircleDashed, CirclePause } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { ALERT_KIND, kybKeysOf, KYB_NAME, kybStatus, kybTone, openAlerts, SANCTION_LIST, screenedOn, verifiedAccounts } from "@/lib/sila/kyb";
import { useMe, type Me } from "@/lib/sila/me";
import { addAccount, pickAccount } from "@/lib/sila/store";
import { actsAsSeller, verifiedAsSupplier } from "@/lib/sila/policy";
import { uploadChosen, uploadTrouble } from "@/lib/live/state";
import type { KybAlert, KybCheck, Org, SanctionMatch, Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, CardHeader, cx, field, label, More, Select } from "../ui";
import { useNow, useSay, useTx } from "./bits";
import { changedItsWords, showMatchesWords, unmatchedWords } from "@/lib/sila/screening-words";
import { KYB_UI } from "@/lib/sila/kyb-ui";
import { UI } from "@/lib/sila/ui-words";

/** One check's mark: made, waiting to be made, or held after a change. */
export function CheckMark({ c, className }: { c: KybCheck; className?: string }) {
  const cls = cx("size-4 shrink-0", className);
  return c.state === "ok" ? <CircleCheck className={cx(cls, "text-ok")} /> : c.state === "suspended" ? <CirclePause className={cx(cls, "text-bad")} /> : <CircleDashed className={cx(cls, "text-faint")} />;
}

/** The checks on a company, each with where it was made and when: its account only where it gave one (kybKeysOf). */
export function KybChecks({ o }: { o: Org }) {
  const { L, lang } = useT();
  if (!o.kyb) return null;
  return (
    <ul className="divide-y divide-line">
      {kybKeysOf(o).map((k) => {
        const c = o.kyb!.checks[k];
        return (
          <li key={k} className="flex items-start gap-3 px-5 py-2.5">
            <CheckMark c={c} className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] font-medium">{L(KYB_NAME[k])}{c.at && <span className="text-[12px] font-normal text-faint">{fmtDate(c.at, lang)}</span>}</div>
              <div className="text-[12px] text-muted">{L(c.source)}{c.ref && !c.source.en.includes(c.ref.replace(/^LEI /, "")) && <span className="ltr font-mono text-faint"> · {c.ref}</span>}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** What monitoring found and nobody has looked at yet. */
export function OpenAlerts({ o }: { o: Org }) {
  const { L, lang } = useT();
  const open = openAlerts(o);
  if (!open.length) return null;
  return (
    <div className="space-y-2 px-5 pt-4">
      {open.map((a) => (
        <div key={a.id} className="flex items-start gap-2 rounded-lg bg-bad-soft px-3 py-2 text-[12.5px] text-bad">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
          <span><span className="font-semibold">{L(ALERT_KIND[a.kind])}</span> · {fmtDate(a.at, lang)}<span className="block text-fg">{L(a.text)}</span></span>
        </div>
      ))}
    </div>
  );
}

/** When the company was last screened and against which lists. */
export function Monitoring({ o, className }: { o: Org; className?: string }) {
  const { L, lang } = useT();
  const say = useSay();
  const now = useNow();
  const me = useMe();
  if (!me) return null;
  const on = screenedOn(me.st, o, now);
  return (
    <p className={cx("text-[12px] text-muted", className)}>
      {on ? <>{say(KYB_UI.screened)} {fmtDate(on.at, lang, true)} {say(KYB_UI.againstThe)} {L(on.lists)}.</> : say(KYB_UI.notScreenedAgainstTheSanctions)}
    </p>
  );
}

/** A sanctions alert's possible matches, for the reviewer to compare: the list, the reference, the name, and the words
 * that matched and how (the same word, or the same name in another spelling), with those left over. */
export function Matches({ a, matches }: { a?: KybAlert; matches?: SanctionMatch[] }) {
  const { L } = useT();
  const say = useSay();
  const ms = matches ?? a?.matches;
  if (!ms?.length) return null;
  return (
    <More show={say(showMatchesWords(ms.length))} hide={say(KYB_UI.hideTheMatches)} className="mt-1">
      <ul className="mt-2 space-y-1.5 rounded-lg border border-line px-3 py-2 text-[12.5px]">
        {ms.map((m) => (
          <li key={`${m.list}:${m.ref}`}>
            <span className="font-medium">{m.listed}</span>
            <span className="text-muted"> · {L(SANCTION_LIST[m.list])} <span className="ltr font-mono">{m.ref}</span></span>
            {m.words?.length ? <span className="block text-[12px] text-muted">{say(KYB_UI.matched)}{m.words.map((w, i) => <span key={i}>{i > 0 && " · "}<bdi>{w.ours}</bdi>{w.how === "same" ? say(KYB_UI.theSameWord) : <> = <bdi>{w.listed}</bdi>{say(KYB_UI.anotherSpelling)}</>}</span>)}</span> : null}
            {m.unmatched && (m.unmatched.ours.length || m.unmatched.listed.length) ? <span className="block text-[12px] text-muted">{say(KYB_UI.notMatched)}{say(unmatchedWords(m.unmatched.ours, m.unmatched.listed))}</span> : null}
            {(m.countries?.length || m.programs?.length) ? <span className="block text-[12px] text-faint">{[...(m.countries ?? []), ...(m.programs ?? [])].join(" · ")}</span> : null}
          </li>
        ))}
      </ul>
    </More>
  );
}

/** What a verified supplier last changed in what verifies it, when and from where, and whether Sila is still checking it. */
function Changed({ o }: { o: Org }) {
  const say = useSay();
  const c = o.kyb?.changed;
  if (!c) return null;
  const what = (l: "en" | "ar" | "ru") => c.what.map((k) => (l === "en" ? KYB_NAME[k].en.toLowerCase() : l === "ru" ? (KYB_NAME[k].ru ?? KYB_NAME[k].en).toLowerCase() : KYB_NAME[k].ar)).join(l === "ar" ? "، " : ", ");
  const checking = c.what.some((k) => o.kyb!.checks[k].state !== "ok");
  return <p className="mt-1 text-[12px] text-muted">{say(changedItsWords({ en: what("en"), ar: what("ar"), ru: what("ru") }, c.at, c.from === "link", checking))}</p>;
}

/** For a buyer: where its supplier stands, in one line, with a warning when the bank account on its invoices changed. */
export function SupplierLine({ o }: { o: Org }) {
  const say = useSay();
  if (!o.kyb) return null;
  const status = kybStatus(o);
  // (only Sila suspending it holds it; a possible match is for Sila's reviewer, never shown here)
  if (status === "hold") return <p className="mt-1 text-[12px] font-medium text-bad">{say(KYB_UI.suspendedBySila)}{o.suspended?.reason ? `: ${o.suspended.reason}` : ""}</p>;
  if (status === "verified") return <><p className="mt-1 text-[12px] text-muted">{say(KYB_UI.verifiedBySila)} · {say(KYB_UI.screenedDaily)}</p><Changed o={o} /></>;
  // (an application sent back is still being verified, to the buyer: view.ts withoutRefusals)
  return <p className="mt-1 text-[12px] text-warn">{status === "review" || status === "refused" ? say(KYB_UI.silaIsVerifyingIt) : say(KYB_UI.hasnTGivenWhatVerifies)}</p>;
}

/** A file chosen to upload, once uploaded. */
type Picked = { name: string; size?: number; sha256?: string; mime?: string };

/**
 * For a supplier: how Sila knows its company, and the accounts its invoices are paid to. It adds an account in its
 * workspace with its bank's letter (never from a request link: whoever holds a link must not redirect a buyer's
 * payments), and names, on a file, which of its verified accounts that file's payments go to (the owner, 3 November).
 */
export function OwnChecks({ me, onLink, s, card }: { me: Me; onLink?: boolean; s?: Shipment; card?: unknown }) {
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const ta = (en: string, plural: string, one: string, ru?: string) => tx(en, onLink ? plural : one, ru);
  const [open, setOpen] = useState(false);
  const [bank, setBank] = useState("");
  const [iban, setIban] = useState("");
  const [letter, setLetter] = useState<Picked | null>(null);
  // (why an upload failed, as every upload says it: state.ts uploadTrouble)
  const [trouble, setTrouble] = useState<string | null>(null);
  const letterInput = useRef<HTMLInputElement>(null);
  const o = me.org;
  // (the card as the page model has it: party-cards.ts ownChecksCard)
  const c = (card as OwnChecksCard | undefined) ?? ownChecksCard(me.st, o.id);
  if (!o.kyb || !c) return null;
  const status = c.data.status;
  const added = o.kyb.accounts ?? [];
  const verified = verifiedAccounts(o);
  const onFile = s && s.exporter === o.id ? (s.sellerAccount ?? verified[0]?.iban) : undefined;
  const asDoc = (x: Picked) => ({ name: x.name, size: x.size ?? 48_000, ...(x.sha256 ? { sha256: x.sha256, mime: x.mime } : {}) });
  return (
    <Card className="mt-6">
      <CardHeader title={L(c.title)} action={<Badge tone={kybTone(status)}>{L(c.status)}</Badge>} />
      <div className="py-1.5"><KybChecks o={o} /></div>
      {/* the accounts added since it was verified, each with where Sila's check of its letter stands */}
      {added.length > 0 && (
        <ul className="divide-y divide-line border-t border-line text-[13px]">
          {added.map((x) => (
            <li key={x.id} className="flex items-start gap-2.5 px-5 py-2.5">
              <CheckMark c={x.check} className="mt-0.5" />
              <span className="min-w-0"><span className="ltr font-medium">{x.iban}</span>{x.bank ? <span className="text-muted"> · {x.bank}</span> : null}
                <span className="block text-[12px] text-muted">{L(x.check.source)}</span></span>
            </li>
          ))}
        </ul>
      )}
      {/* on a file: which verified account this file's payments go to, when it has more than one */}
      {s && onFile && verified.length > 1 && actsAsSeller(me.st, s, me.actor) && (
        <div className="border-t border-line px-5 py-3.5">
          <label htmlFor="file-account" className={label}>{say(KYB_UI.thisFileSPaymentsGo)}</label>
          <Select id="file-account" value={onFile} onChange={(e) => pickAccount(me.actor, s.id, e.target.value)} className={cx(field, "ltr")}>
            {verified.map((x) => <option key={x.iban} value={x.iban}>{x.iban}{x.bank ? ` · ${x.bank}` : ""}</option>)}
          </Select>
        </div>
      )}
      {o.kyb.since && verifiedAsSupplier(me.st, me.actor) && <div className="border-t border-line px-5 py-4">
        {open ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label htmlFor="kyb-bank" className={label}>{say(KYB_UI.bankAndSwiftCode)}</label><input id="kyb-bank" value={bank} onChange={(e) => setBank(e.target.value)} className={field} /></div>
              <div><label htmlFor="kyb-iban" className={label}>{say(KYB_UI.ibanOrAccountNumber)}</label><input id="kyb-iban" value={iban} onChange={(e) => setIban(e.target.value)} className={cx(field, "ltr")} /></div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5 text-[13px]">
              <span><span className="font-medium">{letter?.name ?? say(KYB_UI.letterFromYourBank)}</span>
                {!letter && <span className="block text-[12px] text-muted">{say(KYB_UI.confirmingThisAccountIsIn)}</span>}</span>
              <button onClick={() => letterInput.current?.click()} className="shrink-0 text-[12.5px] font-medium text-accent-text">{letter ? say(KYB_UI.anotherFile) : say(KYB_UI.chooseTheFile)}</button>
            </div>
            <input ref={letterInput} type="file" multiple className="hidden" accept=".pdf,image/*" onChange={async (e) => {
              const xs = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (!xs.length) return;
              if (!LIVE) { setLetter({ name: xs[0].name }); return; }
              setTrouble(null);
              try { setLetter((await uploadChosen(xs)).up); } catch (e) { setTrouble(uploadTrouble(xs, tx, e)); }
            }} />
            {trouble && <p role="alert" className="text-[12px] text-bad">{trouble}</p>}
            <p className="text-[12px] text-muted">{say(KYB_UI.silaChecksTheLetterThe)}</p>
            <div className="flex flex-wrap gap-2">
              <button disabled={!iban.trim() || !letter} onClick={() => { addAccount(me.actor, iban.trim(), bank.trim(), asDoc(letter!)); setOpen(false); setIban(""); setBank(""); setLetter(null); }} className={btn.primary}>{say(KYB_UI.addTheAccount)}</button>
              <button onClick={() => setOpen(false)} className={btn.ghost}>{say(UI.cancel)}</button>
            </div>
          </div>
        ) : onLink && LIVE ? <p className="text-[12.5px] text-muted">{ta("To add a bank account for your invoices, ", "لإضافة حساب مصرفي لفواتيركم، ", "لإضافة حساب مصرفي لفواتيرك، ", "Чтобы добавить банковский счет для инвойсов, ")}<Link href="/login/" className="font-medium text-accent-text">{ta("sign in to your account", "سجّلوا الدخول إلى حسابكم", "سجّل الدخول إلى حسابك", "войдите в свою учетную запись")}</Link>.</p>
          : <button onClick={() => setOpen(true)} className={btn.secondary}>{say(KYB_UI.addABankAccount)}</button>}
      </div>}
    </Card>
  );
}
