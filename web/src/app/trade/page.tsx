"use client";
import Link from "next/link";
import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, FileSignature } from "lucide-react";
import { RecordClient } from "@/components/sila/record-client";
import { recordsClients } from "@/lib/sila/policy";
import { BROKER_DESK_UI } from "@/lib/sila/broker-ui";
import { useNow, useSay } from "@/components/sila/bits";
import { Arriving, DueSoon, NeedsYou } from "@/components/sila/overview";
import { BankClient, TitlesDesk } from "@/components/sila/titles";
import { btn, Card, CardHeader, cx, Empty, PageHeader } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { deskPage } from "@/lib/sila/desk-page";
import type { PageBlock } from "@/lib/sila/page";
import { T_TRADE_UI } from "@/lib/sila/trade-ui";

/**
 * A trading company's overview: what needs it now (one line per file, with the button), what's on the way by
 * arrival date, and the documents due. The details live in each shipment's own page.
 */
export default function TradeHome() {
  const me = useMe();
  const say = useSay();
  const now = useNow();
  const router = useRouter();
  const [recording, setRecording] = useState(false);
  if (!me) return null;
  // a forwarder opens shipments for the clients it holds a forwarding contract with, recorded here (ГК РФ ст. 801)
  const forwarder = me.org.profile === "forwarder" && recordsClients(me.st, me.actor);
  // the desk as its model lays it out (desk-page.ts deskPage): a bank's files by client; else what needs it now, the
  // eBLs it holds or passes on, its files by arrival and the documents due
  const page = deskPage(me, now);
  const importer = me.org.profile === "importer", bank = me.org.kind === "bank";
  const draw = (b: PageBlock) => {
    switch (b.id) {
      case "papers needed": return <PapersNeeded block={b} />;
      case "a client's files": return <BankClient me={me} block={b} />;
      case "no files": return <Card>{b.title && <CardHeader title={say(b.title)} />}<Empty icon="archive" title={b.line ? say(b.line) : ""} /></Card>;
      case "needs you": return <NeedsYou me={me} block={b} />;
      case "the eBLs": return <TitlesDesk me={me} />;
      case "arriving": return <Arriving me={me} block={b} />;
      case "documents due": return <DueSoon me={me} block={b} />;
    }
  };
  // (the side column: the documents due)
  const SIDE = new Set(["documents due"]);
  const drawn = (side: boolean) => page.filter((b) => b.shown && SIDE.has(b.id) === side).map((b) => <Fragment key={`${b.id} ${b.key ?? ""}`}>{draw(b)}</Fragment>);
  return (
    <>
      <PageHeader
        title={bank || me.org.kind === "carrier" ? say(T_TRADE_UI.yourFiles) : importer ? say(T_TRADE_UI.yourShipments) : say(T_TRADE_UI.yourShipmentsToRussia)}
        actions={importer || forwarder ? <>
          <Link href="/trade/new/" className={btn.primary}><FilePlus2 className="size-4" />{say(T_TRADE_UI.newShipment)}</Link>
          {forwarder && <button onClick={() => setRecording(true)} className={btn.secondary}><FileSignature className="size-4" />{say(BROKER_DESK_UI.recordAClient)}</button>}
        </> : undefined} />
      {forwarder && <RecordClient open={recording} onClose={() => setRecording(false)} onDone={(org) => { setRecording(false); router.push(`/trade/new/?client=${org}`); }} />}
      {/* the desk as its model lays it out */}
      {bank ? <div className="space-y-6">{drawn(false)}</div> : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">{drawn(false)}</div>
          <div className="space-y-6">{drawn(true)}</div>
        </div>
      )}
    </>
  );
}

/**
 * A carrier's or a bank's papers, only when something needs them: an eBL passing through it, or a credit it issues that
 * counts once Sila has confirmed the bank. Once given, one line while Sila checks them.
 */
function PapersNeeded({ block }: { block: PageBlock }) {
  const say = useSay();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-solid px-5 py-4">
      <p className="min-w-0 flex-1 basis-60 text-[13px]">{block.line && say(block.line)}</p>
      {block.act && <Link href="/trade/papers/" className={cx(btn.primary, "px-3 py-1.5")}>{say(T_TRADE_UI.addPapers)}</Link>}
    </div>
  );
}
