"use client";
import { originalsOwed, originalsWhat } from "@/lib/sila/originals";
import type { Me } from "@/lib/sila/me";
import { receiveBills } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, Modal } from "../ui";
import { useSay } from "./bits";
import { billsReachedWords } from "@/lib/sila/file-words";
import { BILLS_IN_UI } from "@/lib/sila/bank-ui";
import { UI } from "@/lib/sila/ui-words";
import { originalsSending } from "@/lib/sila/bills";

/**
 * Outside the banks, the importer records the original bills of lading received, by courier (or with the truck): the
 * delivery order is collected with one, endorsed by it.
 */
export function ReceiveBills({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const { L } = useT();
  const say = useSay();
  const owed = originalsOwed(me.st, s);
  if (!owed) return null;
  const what = originalsWhat(s, owed), sent = originalsSending(s);
  return (
    <Modal open={open} onClose={onClose} title={say(BILLS_IN_UI.recordTheOriginalBillsOf)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button onClick={() => { receiveBills(me.actor, s.id); onClose(); }} className={btn.primary}>{say(BILLS_IN_UI.recordThemReceived)}</button>
      </>}>
      <p className="text-[13px] text-muted">{say(billsReachedWords(what, L(me.st.orgs[owed.from]?.short ?? { en: "", ar: "" }), sent))}</p>
    </Modal>
  );
}
