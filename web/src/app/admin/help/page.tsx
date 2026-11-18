"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Inbox } from "@/components/sila/messages";
import { cx, PageHeader } from "@/components/ui";
import { helpOn } from "@/lib/sila/env";
import { useMe } from "@/lib/sila/me";
import { AD_HELP_UI } from "@/lib/sila/admin-ui";
import { useSay } from "@/components/sila/bits";

/** The questions companies ask Sila's team from the header's Help (help.tsx), each company's in one conversation. */
function Help() {
  const me = useMe();
  const say = useSay();
  const params = useSearchParams();
  const other = params.get("with") ?? undefined, file = params.get("file") ?? undefined;
  if (!me || !helpOn()) return null;
  return (
    <>
      <div className={cx(file && "max-lg:hidden")}>
        <PageHeader title={say(AD_HELP_UI.help)} sub={say(AD_HELP_UI.questionsCompaniesAskSilaS)} />
      </div>
      <Inbox me={me} base="/admin/help/" file={file} other={other} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Help /></Suspense>;
}
