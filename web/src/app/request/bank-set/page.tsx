"use client";
import { bankSpace, viewFor } from "@/lib/sila/view";
import { LIVE } from "@/lib/mode";
import { Loading, useLinkState } from "@/components/live";
import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useT } from "@/components/i18n-provider";
import { Logo } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { BankSetScreen } from "@/components/sila/bank-set";
import { useSay } from "@/components/sila/bits";
import { Card, Empty } from "@/components/ui";
import type { Me } from "@/lib/sila/me";
import { useSila } from "@/lib/sila/store";
import { REQUEST_BANK_SET_UI } from "@/lib/sila/bank-ui";

/** A document set from a request link: the supplier makes and presents it under the credit or the collection; the bank it was presented to records what it did. */
function Inner() {
  const q = useSearchParams();
  const token = q.get("t") ?? "";
  const all = useSila();
  const link = useLinkState(token);
  const { lang } = useT();
  const say = useSay();
  const req0 = all.requests.find((r) => r.token === token);
  // what the party the link is for may see (docs/adr/0014)
  const st = useMemo(() => (req0 ? viewFor(all, req0.to) : all), [all, req0]);
  const req = st.requests.find((r) => r.token === token);
  const s = req ? st.shipments.find((x) => x.id === req.shipment) : undefined;
  const org = req ? st.orgs[req.to] : undefined;
  const person = org ? Object.values(st.people).find((p) => p.org === org.id && !p.left) : undefined;
  const frame = (body: React.ReactNode) => (
    <main className="min-h-screen bg-ice text-fg">
      <header className="relative z-30 border-b border-line bg-white/70 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-[60px] max-w-[1180px] items-center gap-3 px-4 sm:px-8">
          <Logo lang={lang} size="sm" />
          <LangToggle wrap="ms-auto" className="rounded-lg text-muted hover:bg-surface-2" />
        </div>
      </header>
      <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-8 sm:px-8 print:p-0">{body}</div>
    </main>
  );
  if (LIVE && !link.ready && !link.failed) return <Loading />;

  // the seller makes and presents its sets here; the bank a set was presented to examines it here, while its space is open
  const setId = q.get("set") ?? undefined;
  const bank = !!org && !!s && org.kind === "bank" && !!setId && (st.bankSets ?? []).some((x) => x.id === setId && x.shipment === s.id && x.to === org.id) && !!bankSpace(st, s, org.id);
  if (!req || !s || !org || !person || (org.id !== s.exporter && !bank) || org.suspended) return frame(<Card><Empty icon="inbox" title={say(REQUEST_BANK_SET_UI.thisLinkIsNotValid)} sub={say(REQUEST_BANK_SET_UI.itMayHaveExpiredOr)} /></Card>);
  const me: Me = { ws: "trade", org, person, actor: { org: org.id, person: person.id }, admin: true, licensed: false, st };
  return frame(<BankSetScreen key={q.get("set") ?? "new"} s={s} me={me} setId={q.get("set") ?? undefined} token={token} back={{ href: `/request/?t=${token}`, label: say(REQUEST_BANK_SET_UI.backToTheRequest) }} />);
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
