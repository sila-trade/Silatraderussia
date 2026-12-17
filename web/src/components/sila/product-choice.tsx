"use client";
import { codeChoices, NONE_CHOSEN } from "@/lib/sila/engine";
import { dotted } from "@/lib/sila/tariff";
import { CHOICE_WORDS, choiceName, listedRowRef } from "@/lib/sila/conformity-words";
import { cx } from "../ui";
import { useSay } from "./bits";

/**
 * What the goods under a code are, where the code alone doesn't settle the documents they need (engine.ts codeChoices):
 * each choice names the document it brings, and the rows of the Commission's list it stands for open on request. The
 * declarant ticks what the goods are, or that they are none of these; asked with the code (the opening form's goods step),
 * and on the file only for a code added later or to change what was said.
 */
export function ProductChoice({ hs, picks, onPick, readOnly }: { hs: string; picks?: string[]; onPick: (picks: string[]) => void; readOnly?: boolean }) {
  const say = useSay();
  const choices = codeChoices(hs);
  if (!choices.length) return null;
  const on = (k: string) => !!picks?.includes(k);
  const toggle = (k: string) => {
    if (k === NONE_CHOSEN) return onPick([NONE_CHOSEN]);
    const next = on(k) ? (picks ?? []).filter((x) => x !== k) : [...(picks ?? []).filter((x) => x !== NONE_CHOSEN), k];
    onPick(next);
  };
  const box = (k: string, label: string, rows?: string[]) => (
    <li key={k}>
      <label className={cx("flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-[13px]", !readOnly && "cursor-pointer hover:bg-surface-2", on(k) && "bg-ice-100/60")}>
        <input type="checkbox" checked={on(k)} disabled={readOnly} onChange={() => toggle(k)} className="mt-0.5 size-4 shrink-0 accent-sea-600" />
        <span className="min-w-0">
          <span className={cx(on(k) && "font-medium")}>{label}</span>
          {rows && rows.length > 0 && (
            <details className="mt-0.5 text-[12px] text-muted">
              <summary className="cursor-pointer">{say(CHOICE_WORDS.rows())}</summary>
              <ul className="mt-1 list-disc space-y-0.5 ps-4">{rows.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </details>
          )}
        </span>
      </label>
    </li>
  );
  return (
    <fieldset className="mt-2 rounded-lg border border-line bg-white px-2 py-2">
      <legend className="px-1 text-[12.5px] font-medium text-fg">{say(CHOICE_WORDS.title(dotted(hs)))}</legend>
      <ul className="space-y-0.5">
        {choices.map((c) => box(c.key, say(choiceName(c)), c.rows.map((r) => say(listedRowRef(r)))))}
        {box(NONE_CHOSEN, say(CHOICE_WORDS.none()))}
      </ul>
      {picks?.length ? null : !readOnly && <p className="px-2.5 pt-1 text-[12px] text-muted">{say(CHOICE_WORDS.needed())}</p>}
    </fieldset>
  );
}
