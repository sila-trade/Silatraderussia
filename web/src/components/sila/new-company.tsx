"use client";

import type { NewParty } from "@/lib/sila/actions";
import { countriesBy } from "@/lib/sila/catalog";
import { UI } from "@/lib/sila/ui-words";
import { useT } from "../i18n-provider";
import { cx, field, label, Select } from "../ui";
import { useSay } from "./bits";

/**
 * A company named by its name and e-mail, not on Sila yet: every form that names one draws its fields from here, its
 * country stated on screen with them. Nothing assumes it from the file (manual run 10, M140: a shipping line a Thai
 * supplier named was made a Thai company, with no field to say otherwise; its registry extract was Singapore's).
 */
// (none chosen: the one who names it says where it is; only an agent at the port of arrival is known to be in Kuwait)
export const newCompany = (country = ""): NewParty => ({ name: "", email: "", country });
export const newCompanyOk = (x: NewParty | undefined) => !!x && !!x.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email.trim()) && !!x.country;

/** Its name, its e-mail and its country, each labelled: `${id}-name`, `${id}-email`, `${id}-country` (less the countries
 * `except` names: a supplier abroad is never in Kuwait). */
export function NewCompanyFields({ id, value, onChange, nameLabel, emailLabel, except = [], className }: {
  id: string; value: NewParty; onChange: (v: NewParty) => void; nameLabel: string; emailLabel?: string; except?: string[]; className?: string;
}) {
  const { L } = useT();
  const say = useSay();
  return (
    <div className={cx("grid gap-2 sm:grid-cols-2", className)}>
      <div className="sm:col-span-2"><label className={label} htmlFor={`${id}-name`}>{nameLabel}</label><input id={`${id}-name`} value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} maxLength={200} className={field} /></div>
      <div><label className={label} htmlFor={`${id}-email`}>{emailLabel ?? say(UI.itsEmail)}</label><input id={`${id}-email`} type="email" value={value.email} onChange={(e) => onChange({ ...value, email: e.target.value })} className={cx(field, "ltr")} /></div>
      <div><label className={label} htmlFor={`${id}-country`}>{say(UI.country)}</label>
        <Select id={`${id}-country`} value={value.country} onChange={(e) => onChange({ ...value, country: e.target.value })} className={field}>
          <option value="" disabled>{say(UI.choose)}</option>
          {countriesBy(L, except).map(([k, v]) => <option key={k} value={k}>{L(v)}</option>)}
        </Select>
      </div>
    </div>
  );
}
