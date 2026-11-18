"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BankSetScreen } from "@/components/sila/bank-set";
import { useSay } from "@/components/sila/bits";
import { btn, Card, Empty } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { useFileById } from "@/lib/live/state";
import { BROKER_BANK_SET_UI } from "@/lib/sila/bank-ui";

// /broker/bank-set/?id=SF-…[&set=BDS-…]: a document set for the importer's bank, made by its broker.
function Inner() {
  const q = useSearchParams();
  const id = q.get("id") ?? "";
  // a file finished long ago isn't in the state until asked for by its address
  const waiting = useFileById(id);
  const me = useMe();
  const say = useSay();
  if (!me) return null;
  const s = me.st.shipments.find((x) => x.id === id && x.broker === me.org.id);
  if (!s) return waiting ? null : <Card><Empty icon="drafts" title={say(BROKER_BANK_SET_UI.fileNotFound)} action={<Link href="/broker/" className={btn.secondary}>{say(BROKER_BANK_SET_UI.backToTheDesk)}</Link>} /></Card>;
  return <BankSetScreen key={q.get("set") ?? "new"} s={s} me={me} setId={q.get("set") ?? undefined} back={{ href: `/broker/file/?id=${s.id}#documents`, label: say(BROKER_BANK_SET_UI.backToTheFile) }} />;
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
