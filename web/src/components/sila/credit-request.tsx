"use client";
import { BlockHeader, wordsOf } from "./page-block";
import type { PageBlock } from "@/lib/sila/page";
import { CircleCheck } from "lucide-react";
import type { Me } from "@/lib/sila/me";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { Card, CardHeader } from "../ui";
import { useSay } from "./bits";
import { creditRequestCard, type CreditRequestCard } from "@/lib/sila/own-cards";
import { creditTermsCard } from "@/lib/sila/file-page";


/**
 * The credit the importer asks its bank for, as the file states it: what the applicant writes on its bank's form and
 * the bank keys in. Until the credit is in.
 */
export function CreditTerms({ s, me, block, model }: { s: Shipment; me: Me; block?: PageBlock; model?: ReturnType<typeof creditTermsCard> }) {
  const { L } = useT();
  // (the card as the page model has it: file-page.ts creditTermsCard)
  const c = model ?? (block?.card as ReturnType<typeof creditTermsCard> | undefined) ?? creditTermsCard(me.st, s, me.org.id);
  if (!c) return null;
  const rows = c.rows;
  return (
    <Card className="@container mt-6">
      {(() => { const w = wordsOf(block, { title: c.title, line: c.sub }); return <BlockHeader title={w.title} sub={w.line} />; })()}
      <dl className="divide-y divide-line">
        {rows.map((r, i) => (
          // (two columns only where the card is wide enough for the value; in a narrow column the name stands over it)
          <div key={i} className="grid gap-x-4 gap-y-0.5 px-5 py-2.5 @md:grid-cols-[170px_1fr]">
            <dt className="text-[12.5px] text-muted">{L(r.k)}</dt>
            <dd className="text-[13.5px]">{L(r.v)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** The importer's side: the credit it asks for, and what its bank asked it for (each goes to the bank on upload). */
export function CreditRequest({ s, me, card }: { s: Shipment; me: Me; card?: CreditRequestCard }) {
  const { L } = useT();
  const say = useSay();
  // (the card as the page model has it: own-cards.ts creditRequestCard)
  const c = card ?? creditRequestCard(me.st, s, me.org.id);
  if (!c) return null;
  const asked = c.asked;
  return (
    <>
      <CreditTerms s={s} me={me} model={c.terms} />
      {asked && (
        <Card className="mt-6">
          <CardHeader title={say(asked.title)} count={asked.rows.filter((r) => r.data.open).length || undefined} />
          <ul className="divide-y divide-line">
            {asked.rows.map((r) => {
              return (
                <li key={r.data.key} className="flex items-center justify-between gap-3 px-5 py-3 text-[13.5px]">
                  <span className="min-w-0">
                    <span className="block font-medium">{L(r.name)}</span>
                    <span className="block text-[12px] text-muted">{say(r.line)}</span>
                  </span>
                  {!r.data.open && <CircleCheck className="size-5 shrink-0 text-ok" />}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
