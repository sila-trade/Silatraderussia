"use client";
import { brokerFiles } from "@/lib/sila/broker-words";
import { OlderFiles, ShipmentTable } from "@/components/sila/table";
import { PageHeader } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { BROKER_FILES_UI } from "@/lib/sila/broker-ui";
import { useSay } from "@/components/sila/bits";

/** Every file the brokerage works or has worked, for every client: searchable, the past ones under Archive. */
export default function Files() {
  const me = useMe();
  const say = useSay();
  if (!me) return null;
  return (
    <>
      <PageHeader title={say(BROKER_FILES_UI.allFiles)} />
      <ShipmentTable rows={brokerFiles(me.st, me.org.id)} st={me.st} href={(s) => `/broker/file/?id=${s.id}`} />
      <OlderFiles className="mt-3 px-1" />
    </>
  );
}
