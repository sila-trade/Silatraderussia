"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, CircleAlert, FileSearch, History, LoaderCircle, Search, ShieldCheck, Upload } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { btn, cx, field } from "@/components/ui";
import { fmtDate, short } from "@/lib/format";
import { DOC } from "@/lib/sila/catalog";
import { useSila } from "@/lib/sila/store";
import type { BankSet, Doc } from "@/lib/sila/types";
import { TermHelp } from "@/components/sila/explain";
import { eblHandedWords, onPlatformWords, replacedByWords, setMadeByWords, setReplacedWords, versionWords } from "@/lib/sila/verify-words";
import { L_VERIFY_BOX_UI } from "@/lib/sila/library-ui";
import { withVersion } from "@/lib/sila/doc-words";
import { eblHolderOf, eblOf, eblStage, isEbl } from "@/lib/sila/bills";
import { newerIn, replacedIn } from "@/lib/sila/rows";

async function sha256(file: File) {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Public verification: a document number, a fingerprint, or a file → what Sila holds about it. */
export function VerifyBox({ initial = "" }: { initial?: string }) {
  const st = useSila();
  const { L, lang } = useT();
  const tx = (en: string, ar: string, ru?: string) => (lang === "ar" ? ar : lang === "ru" && ru !== undefined ? ru : en), say = (w: { en: string; ar: string; ru?: string }) => tx(w.en, w.ar, w.ru);
  const [q, setQ] = useState(initial);
  const [phase, setPhase] = useState<"idle" | "checking" | "done">(initial ? "checking" : "idle");
  const [hit, setHit] = useState<Doc | null>(null);
  // a document set made for a bank, by its reference
  const [set, setSet] = useState<BankSet | null>(null);
  const [asked, setAsked] = useState(initial);

  const find = (v: string) => {
    const k = v.trim().toLowerCase();
    if (!k) return null;
    return Object.values(st.docs).find((d) => d.fingerprint === k || d.number.toLowerCase() === k) ?? null;
  };

  const findSet = (v: string) => (st.bankSets ?? []).find((x) => x.id.toLowerCase() === v.trim().toLowerCase()) ?? null;
  const run = (v: string) => {
    setAsked(v); setPhase("checking");
    setTimeout(() => { setHit(find(v)); setSet(findSet(v)); setPhase("done"); }, 900);
  };

  useEffect(() => {
    if (!initial) return;
    const t = setTimeout(() => { setHit(find(initial)); setSet(findSet(initial)); setPhase("done"); }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const issuer = hit ? st.orgs[hit.submittedBy] : undefined;
  const newer = hit ? newerIn(Object.values(st.docs), hit.id) : undefined;
  // only a matching fingerprint proves the copy in hand is unchanged; a number only proves the document is registered
  const byPrint = !!hit && hit.fingerprint === asked.trim().toLowerCase();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <form onSubmit={(e) => { e.preventDefault(); run(q); }} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} dir="auto" aria-label={say(L_VERIFY_BOX_UI.documentNumber)} className={cx(field, "ps-10")} placeholder={say(L_VERIFY_BOX_UI.documentNumber)} />
          </div>
          <button className={btn.primary} disabled={!q.trim()}><FileSearch className="size-4" />{say(L_VERIFY_BOX_UI.verify)}</button>
        </form>
        <label className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-white/50 px-6 py-8 text-center hover:border-sea-400">
          <Upload className="size-6 text-sea-500" strokeWidth={1.5} />
          <span className="text-[13px] font-semibold">{say(L_VERIFY_BOX_UI.orChooseThePdfYou)}</span>
          <span className="text-[12px] text-muted">{say(L_VERIFY_BOX_UI.weCheckItIsExactly)}</span>
          <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const h = await sha256(f); setQ(h); run(h); } }} />
        </label>
        <p className="mt-4 text-[12px] text-faint">{say(L_VERIFY_BOX_UI.useTheNumberPrintedOn)}<span className="ltr whitespace-nowrap">IL-2026-118834</span>{say(L_VERIFY_BOX_UI.aBillOfLadingNumber)}</p>
      </div>

      <div data-show="verify-result" className={cx("rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6", phase === "idle" && "max-lg:hidden")}>
        {phase === "idle" && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center text-muted">
            <ShieldCheck className="size-10 text-sea-400" strokeWidth={1.3} />
            <p className="max-w-xs text-[13px]">{say(L_VERIFY_BOX_UI.youWillSeeWhoSent)}</p>
          </div>
        )}
        {phase === "checking" && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
            <LoaderCircle className="size-8 animate-spin text-sea-500" />
            <p className="text-[13px] font-medium">{say(L_VERIFY_BOX_UI.checking)}</p>
            <p className="ltr max-w-[300px] truncate font-mono text-[12px] text-faint">{asked}</p>
          </div>
        )}
        {phase === "done" && set && <SetResult set={set} />}
        {phase === "done" && !hit && !set && (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
            <CircleAlert className="size-10 text-warn" strokeWidth={1.4} />
            <div className="text-[15px] font-semibold">{say(L_VERIFY_BOX_UI.notFoundOnSila)}</div>
            <p className="max-w-xs text-[12.5px] text-muted">{say(L_VERIFY_BOX_UI.nothingOnSilaMatchesEither)}</p>
          </div>
        )}
        {phase === "done" && hit && (
          <div className="rise">
            <div className={cx("flex items-center gap-2 text-[13px] font-semibold", newer ? "text-warn" : "text-ok")}>
              {newer ? <History className="size-5" /> : <ShieldCheck className="size-5" />}
              {newer ? say(L_VERIFY_BOX_UI.foundButANewerVersion) : byPrint ? say(L_VERIFY_BOX_UI.genuineAndUnchanged) : say(L_VERIFY_BOX_UI.foundOnSila)}
            </div>
            <div className="title mt-3 text-[20px] text-fg">{L(DOC[hit.type].name)}</div>
            <div className="mt-1 text-[12px] text-muted"><span className="ltr font-mono">{hit.number}</span>{hit.version > 1 ? ` · ${say(versionWords(hit.version))}` : ""}</div>
            <dl className="mt-5 divide-y divide-line rounded-xl border border-line bg-white text-[12.5px]">
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{say(L_VERIFY_BOX_UI.sentBy)}</dt><dd className="inline-flex items-center gap-1.5 font-medium">{L(issuer?.short ?? { en: "—", ar: "—" })}{issuer?.verified === "verified" ? <BadgeCheck className="size-3.5 text-sea-500" /> : <CircleAlert className="size-3.5 text-warn" />}</dd></div>
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{say(L_VERIFY_BOX_UI.companyCheckedBySila)}</dt><dd>{issuer?.verified === "verified" ? say(L_VERIFY_BOX_UI.yes) : say(L_VERIFY_BOX_UI.notYet)}</dd></div>
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{say(L_VERIFY_BOX_UI.signedBy)}</dt><dd>{L(st.people[hit.person]?.name ?? { en: "—", ar: "—" })}</dd></div>
              <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{say(L_VERIFY_BOX_UI.when)}</dt><dd>{fmtDate(hit.at, lang, true)}</dd></div>
              {isEbl(hit) && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{say(L_VERIFY_BOX_UI.billOfLadingHeldBy)}</dt><dd className="text-end">{eblStage(hit) === "active" ? L(st.orgs[eblHolderOf(hit)!]?.short ?? { en: "", ar: "" }) : eblStage(hit) === "surrendered" ? say(eblHandedWords(st.orgs[eblHolderOf(hit)!]?.short ?? null)) : eblStage(hit) === "transferring" || eblStage(hit) === "elsewhere" ? say(onPlatformWords(eblOf(hit)?.dcsa?.to?.platform)) : say(L_VERIFY_BOX_UI.switchedToPaper)}</dd></div>}
              {newer && <div className="flex justify-between gap-3 px-4 py-2.5"><dt className="text-muted">{say(L_VERIFY_BOX_UI.newestVersion)}</dt><dd>{say(versionWords(newer.version))} · {fmtDate(newer.at, lang)}</dd></div>}
            </dl>
            <div className="mt-5">
              <p className="text-start text-[12px] text-muted"><span className="flex items-center gap-1 font-medium text-fg">{say(L_VERIFY_BOX_UI.digitalFingerprint)}<TermHelp term="fingerprint" /></span><span className="ltr mt-0.5 block break-all font-mono text-[10.5px]">{hit.fingerprint}</span></p>
            </div>
            <p className="mt-4 text-[12px] text-faint">{byPrint ? say(L_VERIFY_BOX_UI.yourFileIsExactlyThe) : say(L_VERIFY_BOX_UI.aDocumentWithThisNumber)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A document set made for a bank: who made it and when, and each document in it with its sender and whether it is
 * still the current version. The bank compares these fingerprints with the pages it holds.
 */
function SetResult({ set }: { set: BankSet }) {
  const st = useSila();
  const { L, lang } = useT();
  const tx = (en: string, ar: string, ru?: string) => (lang === "ar" ? ar : lang === "ru" && ru !== undefined ? ru : en), say = (w: { en: string; ar: string; ru?: string }) => tx(w.en, w.ar, w.ru);
  const all = Object.values(st.docs);
  const docs = set.docs.map((id) => st.docs[id]).filter(Boolean);
  const replaced = docs.filter((d) => replacedIn(all, d.id)).length;
  return (
    <div className="rise">
      <div className={cx("flex items-center gap-2 text-[13px] font-semibold", replaced ? "text-warn" : "text-ok")}>
        {replaced ? <History className="size-5" /> : <ShieldCheck className="size-5" />}
        {replaced ? say(setReplacedWords(replaced)) : say(L_VERIFY_BOX_UI.foundOnSila2)}
      </div>
      <div className="title mt-3 text-[20px] text-fg">{say(L_VERIFY_BOX_UI.documentSetForABank)}</div>
      <div className="mt-1 text-[12px] text-muted"><span className="ltr font-mono">{set.id}</span> · {say(setMadeByWords(L(st.orgs[set.org]?.short ?? { en: "—", ar: "—" })))} · {fmtDate(set.at, lang, true)}</div>
      <ul className="mt-5 divide-y divide-line rounded-xl border border-line bg-white text-[12.5px]">
        {docs.map((d) => {
          const newer = newerIn(all, d.id);
          const by = st.orgs[d.submittedBy];
          return (
            <li key={d.id} className="px-4 py-2.5">
              <div className="flex items-baseline justify-between gap-3"><span className="font-medium">{L(withVersion(DOC[d.type].name, d.version))}</span><span className="ltr shrink-0 font-mono text-[11.5px] text-muted">{short(d.fingerprint)}</span></div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted">
                <span className="ltr font-mono">{d.number}</span> · <span className="inline-flex items-center gap-1">{L(by?.short ?? { en: "—", ar: "—" })}{by?.verified === "verified" && <BadgeCheck className="size-3.5 text-sea-500" />}</span> · {fmtDate(d.at, lang)}
                {newer && <span className="text-warn"> · {say(replacedByWords(newer))}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[12px] text-faint">{say(L_VERIFY_BOX_UI.eachDocumentWasSignedIn)}</p>
    </div>
  );
}
