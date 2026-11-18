"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BankSetScreen } from "@/components/sila/bank-set";
import { useSay } from "@/components/sila/bits";
import { btn, Card, Empty } from "@/components/ui";
import { partiesOf } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { useFileById } from "@/lib/live/state";
import { TRADE_BANK_SET_UI } from "@/lib/sila/bank-ui";
import { holdingBank } from "@/lib/sila/money";

// /trade/bank-set/?id=SF-…[&set=BDS-…]: a new document set for the bank, or one already made.
function Inner() {
  const q = useSearchParams();
  const id = q.get("id") ?? "";
  // a file finished long ago isn't in the state until asked for by its address
  const waiting = useFileById(id);
  const me = useMe();
  const say = useSay();
  if (!me) return null;
  // the file's parties, and a bank named on it (it opens the sets presented to it or through it from its desk)
  const bank = me.org.kind === "bank";
  const s = me.st.shipments.find((x) => x.id === id && (partiesOf(x).includes(me.org.id) || (bank && [x.bank, x.sellerBank, holdingBank(x)].includes(me.org.id))));
  if (!s) return waiting ? null : <Card><Empty icon="queue" title={say(TRADE_BANK_SET_UI.shipmentNotFound)} action={<Link href="/trade/shipments/" className={btn.secondary}>{say(TRADE_BANK_SET_UI.allShipments)}</Link>} /></Card>;
  return <BankSetScreen key={q.get("set") ?? "new"} s={s} me={me} setId={q.get("set") ?? undefined} back={bank ? { href: "/trade/", label: say(TRADE_BANK_SET_UI.backToYourDesk) } : { href: `/trade/shipment/?id=${s.id}#documents`, label: say(TRADE_BANK_SET_UI.backToTheFile) }} />;
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
