"use client";
import { useSay } from "@/components/sila/bits";
import { Card } from "@/components/ui";
import type { PageBlock } from "@/lib/sila/page";
import { BlockHeader } from "./page-block";
import { MetaLine } from "./steps";

/** The steps taken on the file with something still open, as the party's page model gives them (went-ahead.ts): each
 *  its step, who took it and when, and what was open. */
export function WentAheadCard({ block }: { block: PageBlock }) {
  const say = useSay();
  if (!block.shown || !block.rows?.length) return null;
  return (
    <Card className="mt-6">
      <BlockHeader title={block.title} count={block.rows.length} />
      <ul className="divide-y divide-line">
        {block.rows.map((r, i) => (
          <li key={i} className="px-5 py-3">
            <span className="block text-[13px] font-medium">{say(r.heading)}</span>
            {r.meta && <span className="block text-[12px] text-muted"><MetaLine m={r.meta} /></span>}
            {r.more?.map((m, j) => <span key={j} className="mt-1 block text-[12.5px]">{say(m)}</span>)}
          </li>
        ))}
      </ul>
    </Card>
  );
}
