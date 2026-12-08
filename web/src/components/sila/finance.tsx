"use client";
import { Td, Th, cx } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { useT } from "@/components/i18n-provider";
import { fmtDate, fmtMoney } from "@/lib/format";
import { renderBi } from "@/lib/sila/msg";
import { entryWords, type journalOf } from "@/lib/sila/finance";
import { FINANCE_UI as F } from "@/lib/sila/finance-ui";

/** An importer's journal: the day, what it was, the amount and the balance after it (the admin's 3.5, the importer's 2.1). */
export function JournalTable({ rows }: { rows: ReturnType<typeof journalOf> }) {
  const say = useSay();
  const { lang } = useT();
  const rub = (n: number) => fmtMoney(n, "RUB", lang);
  if (!rows.length) return <p className="px-5 pb-4 text-[12.5px] text-muted">{say(F.noEntries)}</p>;
  return (
    <div className="overflow-x-auto"><table className="w-full text-[13px]">
      <thead><tr><Th>{say(F.date)}</Th><Th>{say(F.operation)}</Th><Th end>{say(F.amount)}</Th><Th end>{say(F.left)}</Th></tr></thead>
      <tbody>{rows.map((e) => (
        <tr key={e.id} className="border-t border-line">
          <Td>{fmtDate(e.at, lang)}</Td>
          <Td>{say(renderBi(entryWords(e)))}</Td>
          <Td className={cx("text-end tabular-nums", e.kind === "topup" ? "text-ok" : undefined)}>{e.kind === "invoice" ? rub(e.rub) : `${e.kind === "topup" ? "+" : "−"}${rub(e.rub)}`}</Td>
          <Td className="text-end tabular-nums">{rub(e.after)}</Td>
        </tr>))}
      </tbody>
    </table></div>
  );
}
