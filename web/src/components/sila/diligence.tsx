"use client";
import { useState } from "react";
import { CircleAlert, CircleCheck, CircleDashed, CircleSlash, ExternalLink } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { api } from "@/lib/live/api";
import { LIVE } from "@/lib/mode";
import { DD_NAME, findingOf, LEVEL_ASKS, LEVEL_NAME, RISK_NAME, riskOf, riskTone } from "@/lib/sila/diligence";
import type { DdCheck, DdKey, Org } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Badge, btn, cx } from "../ui";
import { useSay } from "./bits";
import { TermHelp } from "./explain";
import { quietChecksWords } from "@/lib/sila/count-words";
import { A_DILIGENCE_UI } from "@/lib/sila/account-ui";

/** A check's mark: nothing found, something to review, nothing held there, or the source couldn't be read. */
function Mark({ c }: { c: DdCheck }) {
  const cls = "mt-0.5 size-4 shrink-0";
  if (c.state === "found") return <CircleAlert className={cx(cls, c.review && !c.review.relevant ? "text-faint" : "text-bad")} />;
  if (c.state === "failed") return <CircleSlash className={cx(cls, "text-warn")} />;
  if (c.state === "none") return <CircleDashed className={cx(cls, "text-faint")} />;
  return <CircleCheck className={cx(cls, "text-ok")} />;
}

/** What a check found, item by item, for the reviewer to compare. */
function Items({ c }: { c: DdCheck }) {
  if (!c.items?.length) return null;
  return (
    <ul className="mt-1.5 space-y-1">
      {c.items.map((i) => (
        <li key={i.label + (i.url ?? "")} className="text-[12px]">
          {i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline">{i.label}<ExternalLink className="size-3" /></a> : <span className="font-medium">{i.label}</span>}
          {i.detail && <span className="block text-muted">{i.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * A party's due diligence, for Sila's reviewers (docs/adr/0021): its risk and level of diligence, the factors behind
 * it, then each check with where it was made. Findings wait for the reviewer's call; checks that found nothing fold
 * into one line.
 */
export function Diligence({ o, onReview }: { o: Org; onReview: (key: DdKey, relevant: boolean) => void }) {
  const { L, lang } = useT();
  const say = useSay();
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);
  const r = riskOf(o);
  if (!r) return null;
  const checks = o.dd?.checks ?? [];
  const attention = checks.filter((c) => c.state === "found" || c.state === "failed");
  const quiet = checks.filter((c) => c.state === "clear" || c.state === "none");
  // a factor a finding below already says isn't said twice
  const factors = r.factors.filter((f) => !attention.some((c) => c.key === f.on && c.state === "found"));
  const again = async () => {
    setBusy(true);
    try { await api("POST", "/api/diligence/run", { org: o.id }); setAsked(say(A_DILIGENCE_UI.checkedAgain)); }
    catch { setAsked(say(A_DILIGENCE_UI.couldnTCheckAgainNow)); }
    finally { setBusy(false); }
  };
  return (
    <div className="border-t border-line px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="inline-flex items-center gap-1 text-[13px] font-semibold">{say(A_DILIGENCE_UI.dueDiligence)}<TermHelp term="screening" /></span>
        <Badge tone={riskTone(r.risk)}>{L(RISK_NAME[r.risk])}</Badge>
        <span className="text-[12px] text-muted">{L(LEVEL_NAME[r.level])}{o.dd ? ` · ${say(A_DILIGENCE_UI.checked)} ${fmtDate(o.dd.at, lang)}` : ` · ${say(A_DILIGENCE_UI.notCheckedYet)}`}</span>
        {LIVE && <button onClick={again} disabled={busy} className={cx(btn.ghost, "ms-auto px-2 py-1 text-[12px]")}>{asked ?? say(A_DILIGENCE_UI.checkAgain)}</button>}
      </div>
      {factors.length > 0 && (
        <ul className="mt-2 space-y-1">
          {factors.map((f) => <li key={f.on + f.text.en} className={cx("text-[12.5px]", f.risk === "high" ? "text-bad" : "text-warn")}>{L(f.text)}</li>)}
        </ul>
      )}
      {r.level === "enhanced" && (
        <p className="mt-2 text-[12px] text-muted">{say(A_DILIGENCE_UI.enhancedDiligence)}{LEVEL_ASKS.enhanced.map((x) => L(x)).join(lang === "ar" ? "؛ " : "; ")}</p>
      )}
      {attention.length > 0 && (
        <ul className="mt-2 divide-y divide-line">
          {attention.map((c) => (
            <li key={c.key} className="flex items-start gap-3 py-2.5">
              <Mark c={c} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium">{L(findingOf(c, o).title)}</div>
                <ul className="text-[12px] text-muted">{findingOf(c, o).lines.map((x, i) => <li key={i}>{L(x)}</li>)}</ul>
                {c.key !== "papers" && <Items c={c} />}
                {findingOf(c, o).means && <p className="mt-1 text-[12px] text-muted">{L(findingOf(c, o).means!)}</p>}
                <div className="mt-1 text-[11.5px] text-faint">{L(c.source)}</div>
                {c.review && <p className="mt-1 text-[12px] text-muted">{c.review.relevant ? say(A_DILIGENCE_UI.countedAsARisk) : say(A_DILIGENCE_UI.notAConcern)} · {fmtDate(c.review.at, lang)} · {c.review.note}</p>}
              </div>
              {c.state === "found" && !c.review && (
                <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                  <button onClick={() => onReview(c.key, false)} className={cx(btn.secondary, "px-2.5 py-1 text-[12px]")}>{say(A_DILIGENCE_UI.notAConcern)}</button>
                  <button onClick={() => onReview(c.key, true)} className={cx(btn.danger, "px-2.5 py-1 text-[12px]")}>{say(A_DILIGENCE_UI.countAsARisk)}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {quiet.length > 0 && (
        <details className="group mt-2">
          <summary className="cursor-pointer list-none text-[12px] text-muted hover:text-fg [&::-webkit-details-marker]:hidden">
            {attention.length
              ? say(quietChecksWords(quiet.length, true))
              : say(quietChecksWords(quiet.length, false))}
          </summary>
          <ul className="mt-1.5 space-y-1.5">
            {quiet.map((c) => (
              <li key={c.key} className="flex items-start gap-2.5">
                <Mark c={c} />
                <span className="min-w-0 text-[12px]"><span className="font-medium">{L(DD_NAME[c.key])}</span><span className="text-muted"> · {L(c.note)}</span><span className="block text-[11.5px] text-faint">{L(c.source)}</span></span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
