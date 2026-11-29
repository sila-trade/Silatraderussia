"use client";
import { Check, Minus } from "lucide-react";
import { Card, CardHeader, cx } from "../ui";
import { useT } from "../i18n-provider";
import { fmtDate } from "@/lib/format";
import type { Meta } from "@/lib/sila/page";
import { useSay } from "./bits";

/**
 * A job as a list of steps, the way people work through it: one line on where it stands, each finished step as one
 * line (who, when, the reference), the step in hand open with its action, and the later ones saying what they involve.
 */
export type Step = {
  /** the step's name while it's ahead or in hand ("Approve"), and once done ("Approved") */
  name: string;
  done?: string;
  state: "done" | "current" | "later" | "skipped";
  /** a finished step's one line; a later step's one-line description */
  meta?: React.ReactNode;
  hint?: React.ReactNode;
  /** the step in hand: what to do, and the button or form */
  body?: React.ReactNode;
};

export function StepList({ title, status, steps, className, action, footer }: { title: React.ReactNode; status: React.ReactNode; steps: Step[]; className?: string; action?: React.ReactNode;
  /** what the steps act on, under them in the same card (a collection's instruction) */
  footer?: React.ReactNode }) {
  return (
    <Card className={className}>
      <CardHeader title={title} sub={status} action={action} />
      <ol className="divide-y divide-line text-[12.5px]">
        {steps.map((x, i) => {
          const done = x.state === "done", current = x.state === "current", skipped = x.state === "skipped";
          return (
            <li key={i} aria-current={current ? "step" : undefined} className={cx("px-5 py-3", current && "bg-ice-50")}>
              <div className="flex items-start gap-3">
                {done ? <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-ok-soft"><Check className="size-3.5 text-ok" /></span>
                  : current ? <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-sea-500"><span className="size-2 rounded-full bg-sea-500" /></span>
                  : skipped ? <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full border border-line-strong"><Minus className="size-3 text-faint" /></span>
                  : <span className="mt-px size-5 shrink-0 rounded-full border border-line-strong" />}
                <div className="min-w-0 flex-1">
                  <div className={cx("text-[13.5px] font-semibold", done || current ? "text-fg" : "text-muted")}>{done ? x.done ?? x.name : x.name}</div>
                  {(done || skipped) && x.meta && <div className="mt-0.5 text-muted">{x.meta}</div>}
                  {x.state === "later" && x.hint && <div className="mt-0.5 text-faint">{x.hint}</div>}
                  {current && <div className="mt-2 space-y-3">{x.body}</div>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {footer && <div className="border-t border-line px-5 py-3 text-[13px]">{footer}</div>}
    </Card>
  );
}

/** A finished step's one line as page.ts metaLine lays it out: who, what it ended as, its reference, its day, what goes
 * with it, joined by " · ". One builder for every step list (the walks read the same). */
export function MetaLine({ m }: { m?: Meta }) {
  const { lang } = useT();
  const say = useSay();
  if (!m) return null;
  const parts: React.ReactNode[] = [m.who && say(m.who), m.status && say(m.status), m.ref && <span className="ltr font-mono">{m.ref}</span>, m.at && fmtDate(m.at, lang), m.extra && say(m.extra)].filter(Boolean);
  return parts.length ? <>{parts.map((x, i) => <span key={i}>{i > 0 && " · "}<bdi>{x}</bdi></span>)}</> : null;
}
