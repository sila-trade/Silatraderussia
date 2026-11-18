"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSay } from "@/components/sila/bits";
import { Inbox } from "@/components/sila/messages";
import { cx, PageHeader } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { BROKER_MESSAGES_UI } from "@/lib/sila/broker-ui";

/** The brokerage's conversations with its clients, their suppliers and forwarders, each message tied to its file. */
function Messages() {
  const me = useMe();
  const say = useSay();
  const params = useSearchParams();
  const other = params.get("with") ?? undefined, file = params.get("file") ?? undefined, person = params.get("person") ?? undefined;
  if (!me) return null;
  return (
    <>
      <div className={cx(file && "max-lg:hidden")}>
        <PageHeader title={say(BROKER_MESSAGES_UI.messages)} />
      </div>
      <Inbox me={me} base="/broker/messages/" file={file} other={other} person={person} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Messages /></Suspense>;
}
