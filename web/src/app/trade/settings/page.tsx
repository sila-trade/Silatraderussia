"use client";
import { BadgeCheck, CircleAlert } from "lucide-react";
import { useT } from "@/components/i18n-provider";
import { OwnChecks } from "@/components/sila/kyb";
import { VerifyCompany } from "@/components/sila/verify-company";
import { useSilaPlatform } from "@/components/sila/send-elsewhere";
import { TeamCard } from "@/components/sila/team";
import { CloseCompanyCard } from "@/components/sila/close-account";
import { ContactLine, CustomsCodeLine, IndustryLine, PaperDetail } from "@/components/sila/change-email";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { useMe } from "@/lib/sila/me";
import { type CompanyRow, settingsPage } from "@/lib/sila/settings-page";


export default function Settings() {
  const me = useMe();
  const { L } = useT();
  const platform = useSilaPlatform();
  if (!me) return null;
  const o = me.org;
  // the details as the page's model has them (settings-page.ts settingsPage); each drawn with the paper that changes it
  const page = settingsPage(o, platform ?? undefined);
  const value = (r: CompanyRow): React.ReactNode => {
    switch (r.key) {
      case "name": return <PaperDetail key="name" me={me} type="CR" value={L(r.value!)} />;
      case "address": return <PaperDetail key="address" me={me} type="CR" value={L(r.value!)} />;
      case "cr": return <PaperDetail key="cr" me={me} type="CR" value={<span className="ltr">{o.ids.cr}</span>} />;
      case "il": return <PaperDetail key="il" me={me} type="IL" value={o.ids.importLicence && <span className="ltr">{o.ids.importLicence}</span>} />;
      case "customs": return <CustomsCodeLine key="customs" me={me} />;
      case "industry": return <IndustryLine key="industry" me={me} />;
      case "chamber": return <PaperDetail key="chamber" me={me} type="CHAMBERCERT" value={<span className="ltr">{o.ids.chamber}</span>} />;
      case "contact": return <ContactLine key="contact" me={me} />;
      default: return r.value && L(r.value);
    }
  };
  const rows: [string, React.ReactNode][] = page.rows.map((r) => [L(r.label), value(r)]);
  return (
    <>
      <PageHeader title={L(page.title)} sub={L(page.sub)} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader title={L(o.name)} action={page.verified ? <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-sea-600"><BadgeCheck className="size-4" />{L(page.status)}</span> : <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-warn"><CircleAlert className="size-4" />{L(page.status)}</span>} />
          <dl className="divide-y divide-line text-[13px]">
            {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-3 px-5 py-3 sm:grid-cols-[11rem_minmax(0,1fr)]"><dt className="text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
          </dl>
        </Card>
        <TeamCard me={me} />
        <CloseCompanyCard me={me} />
      </div>
      {/* a supplier abroad: Sila's checks on it, and changing the bank account on its invoices */}
      {o.kyb && <VerifyCompany me={me} className="mt-6" />}
      {o.kyb && <OwnChecks me={me} />}
    </>
  );
}
