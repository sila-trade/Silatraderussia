"use client";
import { useState } from "react";
import { Check, FileUp } from "lucide-react";
import { useT } from "../i18n-provider";
import { btn, Card, CardHeader, cx, PageHeader } from "../ui";
import { useSay, useTx } from "./bits";
import { ISSUER, PaperUpload } from "./paper-upload";
import { papersFor, DOC } from "@/lib/sila/catalog";
import type { Me } from "@/lib/sila/me";
import { PAPER_BASIS } from "@/lib/sila/parties";
import { papersMissing } from "@/lib/sila/policy";
import { Cites } from "./law";
import type { DocType } from "@/lib/sila/types";
import { papersOnceWords } from "@/lib/sila/org-words";
import { A_FINISH_REGISTERING_UI } from "@/lib/sila/account-ui";

/**
 * Registering's second step, for an importer, a brokerage, and a carrier, ship agent or bank that took an account: the
 * company's papers, given once. Until they are on its
 * account the company doesn't open files or take appointments; every shipment, its broker and customs' checks then
 * use them from there, and none of them asks for them again.
 */
export function FinishRegistering({ me }: { me: Me }) {
  const { L } = useT();
  const tx = useTx(), say = useSay();
  const [adding, setAdding] = useState<DocType | null>(null);
  const all = papersFor(me.org);
  const missing = papersMissing(me.st, me.org.id);
  const first = all.find((t) => missing.includes(t));
  return (
    <div className="mx-auto max-w-[760px]">
      <PageHeader title={say(A_FINISH_REGISTERING_UI.finishRegistering)}
        sub={say(papersOnceWords(me.org.kind, L(me.org.name)))} />
      <Card>
        <CardHeader title={say(A_FINISH_REGISTERING_UI.yourCompanySPapers)} count={missing.length || undefined} sub={say(A_FINISH_REGISTERING_UI.silaSReviewerChecksEach)} />
        <ul className="divide-y divide-line">
          {all.map((t) => {
            const p = me.st.papers.find((x) => x.org === me.org.id && x.type === t);
            const given = !missing.includes(t);
            const by = ISSUER[t];
            return (
              <li key={t} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block text-[14px] font-semibold text-fg">{L(DOC[t].name)}</span>
                  <span className="mt-0.5 block text-[12.5px] text-muted">{given && p ? <span className="ltr">{p.number}</span> : by ? tx(by.en, by.ar, by.ru) : PAPER_BASIS[t] ? <>{say(A_FINISH_REGISTERING_UI.askedUnder)} <Cites cs={PAPER_BASIS[t]!} /></> : ""}</span>
                </span>
                {given
                  ? <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ok"><Check className="size-4" />{say(A_FINISH_REGISTERING_UI.added)}</span>
                  : <button onClick={() => setAdding(t)} className={cx(t === first ? btn.primary : btn.secondary, "px-3 py-1.5")}><FileUp className="size-4" />{say(A_FINISH_REGISTERING_UI.add)}</button>}
              </li>
            );
          })}
        </ul>
      </Card>
      {adding && <PaperUpload me={me} type={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
