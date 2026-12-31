"use client";
import { Card, Empty, PageHeader } from "@/components/ui";
import { ChainCard, MailCard, System } from "@/components/sila/platform";
import { LIVE } from "@/lib/mode";
import { AD_HEALTH_UI } from "@/lib/sila/admin-ui";
import { useSay } from "@/components/sila/bits";

/** Whether what Sila does by itself keeps up: its e-mail, every job by area, the public distributed ledger. */
export default function Health() {
  const say = useSay();
  return (
    <>
      <PageHeader title={say(AD_HEALTH_UI.platformHealth)}
        sub={say(AD_HEALTH_UI.whatSilaDoesByItself)} />
      {!LIVE ? <Card><Empty icon="drafts" title={say(AD_HEALTH_UI.availableOnTheLivePlatform)} /></Card> : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <System />
          <div className="space-y-6">
            <MailCard />
            <ChainCard />
          </div>
        </div>
      )}
    </>
  );
}
