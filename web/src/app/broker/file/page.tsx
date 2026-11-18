"use client";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FileSignature } from "lucide-react";
import { useSay } from "@/components/sila/bits";
import { shipmentsAskedOf } from "@/components/sila/appoint";
import { AskedOfYou } from "@/components/sila/asked-of-you";
import { FileView } from "@/components/sila/file-view";
import { btn, Card, Empty } from "@/components/ui";
import { stage } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { useFileById } from "@/lib/live/state";
import { BROKER_FILE_UI } from "@/lib/sila/broker-ui";

// /broker/file/?id=SF-… : the shared file with the broker's tools (return, remind, answer customs, share).
function Inner() {
  const id = useSearchParams().get("id") ?? "";
  // a file finished long ago isn't in the state until asked for by its address
  const waiting = useFileById(id);
  const me = useMe();
  const say = useSay();
  if (!me) return null;
  const s = me.st.shipments.find((x) => x.id === id && x.broker === me.org.id);
  // (a shipment a client asked this brokerage to take on is in its requests until it answers)
  if (!s && shipmentsAskedOf(me.st, me.org.id).some((x) => x.id === id)) return <AskedOfYou id={id} />;
  if (!s) return waiting ? null : <Card><Empty icon="queue" title={say(BROKER_FILE_UI.fileNotFound)} sub={say(BROKER_FILE_UI.itMayBelongToAnother)} action={<Link href="/broker/" className={btn.secondary}>{say(BROKER_FILE_UI.backToTheDesk)}</Link>} /></Card>;
  const k = stage(s);
  return <FileView s={s} me={me} back={{ href: "/broker/", label: say(BROKER_FILE_UI.clientFiles) }}
    // until it is declared the next step leads to the sheet; after, the sheet stays a tap away
    actions={k === "declared" && <Link href={`/broker/declaration/?id=${s.id}`} className={btn.primary}><FileSignature className="size-4" />{say(BROKER_FILE_UI.declarationSheet)}</Link>} />;
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
