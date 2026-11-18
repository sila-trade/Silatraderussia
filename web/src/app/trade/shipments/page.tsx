"use client";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { OlderFiles, ShipmentTable } from "@/components/sila/table";
import { btn, PageHeader } from "@/components/ui";
import { partiesOf } from "@/lib/sila/engine";
import { useMe } from "@/lib/sila/me";
import { T_SHIPMENTS_UI } from "@/lib/sila/trade-ui";
import { useSay } from "@/components/sila/bits";

export default function Shipments() {
  const me = useMe();
  const say = useSay();
  if (!me) return null;
  const rows = me.st.shipments.filter((s) => partiesOf(s).includes(me.org.id));
  const importer = me.org.profile === "importer";
  return (
    <>
      <PageHeader title={say(T_SHIPMENTS_UI.allShipments)}
        sub={say(T_SHIPMENTS_UI.everyShipmentFileYouRe)}
        actions={importer ? <Link href="/trade/new/" className={btn.primary}><FilePlus2 className="size-4" />{say(T_SHIPMENTS_UI.newShipment)}</Link> : undefined} />
      <ShipmentTable rows={rows} st={me.st} href={(s) => `/trade/shipment/?id=${s.id}`} me={me} />
      <OlderFiles className="mt-3 px-1" />
    </>
  );
}
