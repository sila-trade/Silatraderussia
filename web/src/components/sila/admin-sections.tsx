"use client";
import { useRouter } from "next/navigation";
import { Tabs } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { agenciesOn } from "@/lib/sila/env";
import { LIVE } from "@/lib/mode";
import { SHELL_NAV_UI } from "@/lib/sila/shell-ui";

/**
 * Sila's team works a party's check in one place and the organisations in another (the owner, m-a-sanctions and
 * m-a-customs): one menu item each, and its parts as tabs at the head of the screen.
 */
const SECTIONS = {
  checks: () => [
    { value: "/admin/verifications/", label: SHELL_NAV_UI.companyVerification },
    { value: "/admin/monitoring/", label: SHELL_NAV_UI.screening },
  ],
  organisations: () => [
    { value: "/admin/organisations/", label: SHELL_NAV_UI.organisations },
    ...(LIVE ? [{ value: "/admin/desks/", label: agenciesOn() ? SHELL_NAV_UI.customsAndAgencies : SHELL_NAV_UI.customsDesks }] : []),
  ],
} as const;

export function AdminSections({ part, at }: { part: keyof typeof SECTIONS; at: string }) {
  const router = useRouter();
  const say = useSay();
  const items = SECTIONS[part]().map((x) => ({ value: x.value, label: say(x.label) }));
  if (items.length < 2) return null;
  return <div className="mb-5"><Tabs value={at} onChange={(v) => router.push(v)} items={items} /></div>;
}
