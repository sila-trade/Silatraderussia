"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Inbox } from "@/components/sila/messages";
import { cx, PageHeader } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { T_MESSAGES_UI } from "@/lib/sila/trade-ui";
import { useSay } from "@/components/sila/bits";

/** A trading company's conversations with its broker, suppliers and buyers, each message tied to its file. */
function Messages() {
  const me = useMe();
  const say = useSay();
  const params = useSearchParams();
  const other = params.get("with") ?? undefined, file = params.get("file") ?? undefined, person = params.get("person") ?? undefined;
  if (!me) return null;
  return (
    <>
      <div className={cx(file && "max-lg:hidden")}>
        <PageHeader title={say(T_MESSAGES_UI.messages)} />
      </div>
      <Inbox me={me} base="/trade/messages/" file={file} other={other} person={person} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Messages /></Suspense>;
}
