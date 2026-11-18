"use client";
import type { ReactNode } from "react";
import { CardHeader } from "../ui";
import { useSay } from "./bits";
import type { Bi } from "@/lib/i18n";
import type { PageBlock } from "@/lib/sila/page";

/**
 * A card's head as its page's model has it (page.ts PageBlock, said once by page.ts onePage): its title and the line under
 * it. Where the page said its title above it, the card has no heading of its own: its line, and its action, stand alone.
 */
export function BlockHeader({ title, sub, action, count }: { title?: Bi; sub?: Bi; action?: ReactNode; count?: number }) {
  const say = useSay();
  if (title) return <CardHeader title={say(title)} sub={sub ? say(sub) : undefined} action={action} count={count} />;
  if (!sub && !action) return null;
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3.5">
      {sub && <p className="min-w-0 flex-1 basis-40 text-[12.5px] leading-relaxed text-muted">{say(sub)}</p>}
      {action}
    </div>
  );
}

/** A card's words: the block's, where the page draws from its model, else the card's own (a page not drawn from one yet). */
export const wordsOf = (block: PageBlock | undefined, own: { title?: Bi; line?: Bi; text?: Bi[] }) => block ? { title: block.title, line: block.line, text: block.text } : own;
