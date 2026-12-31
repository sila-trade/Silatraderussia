"use client";
import { useState } from "react";
import { initialsOf } from "@/lib/i18n";
import { UserPlus } from "lucide-react";
import type { Me } from "@/lib/sila/me";
import { ACCESS, CUSTOMS_POSITIONS, isAdmin, powerOfAttorney, titleOf } from "@/lib/sila/roles";
import { AD_DESKS_UI } from "@/lib/sila/admin-ui";
import { JoinLinkBody } from "./join-link";
import { addMember, removeMember, setAccess } from "@/lib/sila/store";
import { canOpenJoinLink, changesAccess, isTeamAdmin } from "@/lib/sila/policy";
import { useT } from "../i18n-provider";
import { Badge, btn, Card, CardHeader, cx, field, label, Select, useConfirm } from "../ui";
import { useSay, WithRefs } from "./bits";
import { invitationSentWords, isAdminWords, isLicensedWords, removeWho } from "@/lib/sila/org-words";

export { teamShown } from "@/lib/sila/roles";
import { teamShown } from "@/lib/sila/roles";
import { A_TEAM_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * The people who work together in Sila: a company's team, or for customs the officers of one post. Everyone works all
 * of the company's files; an admin (the head, at a customs post) adds and removes people, and at a brokerage a
 * authorised signatory approves declarations.
 */
export function TeamCard({ me }: { me: Me }) {
  const { L } = useT();
  const say = useSay();
  const access = ACCESS[me.ws];
  const customs = me.ws === "customs", broker = me.ws === "broker";
  const people = teamShown(me).sort((a, b) => Number(!!b.admin) - Number(!!a.admin) || Number(!!b.licence) - Number(!!a.licence));

  const blank = { name: "", email: "", title: "", admin: false, licensed: false, licence: "" };
  const [f, setF] = useState(blank);
  const [adding, setAdding] = useState(false);
  // at customs one «Пригласить» opens a choice: one person by e-mail (a head), or a link for several (anyone: c24)
  const byMail = isTeamAdmin(me.st, me.actor), byLink = customs && canOpenJoinLink(me.st, me.actor);
  const [how, setHow] = useState<"mail" | "link">(byMail ? "mail" : "link");
  const [confirming, ask] = useConfirm();
  const [sent, setSent] = useState("");
  const [licence, setLicence] = useState<{ id: string; value: string } | null>(null);
  const ok = !!f.name.trim() && /\S+@\S+\.\S+/.test(f.email) && (!f.licensed || !!f.licence.trim());
  const add = () => {
    addMember(me.actor, { name: f.name, email: f.email, title: f.title, admin: f.admin, licence: f.licensed ? f.licence : undefined });
    setSent(f.email.trim());
    setF(blank);
    setAdding(false);
  };

  // (no line under «Должностные лица»: the owner, c91)
  const sub = customs ? undefined
    : me.admin ? say(A_TEAM_UI.everyoneWorksAllOfThe)
      : say(A_TEAM_UI.everyoneWorksAllOfThe2);

  const check = (id: string, checked: boolean, on: (v: boolean) => void, name: string, hint: string) => (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-[12.5px]">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => on(e.target.checked)} className="mt-0.5 size-4 accent-sea-500" />
      <span><span className="block text-[13px] font-semibold">{name}</span><span className="text-muted">{hint}</span></span>
    </label>
  );

  return (
    <Card>
      {confirming}
      <CardHeader title={customs ? say(A_TEAM_UI.officers) : say(A_TEAM_UI.team)} count={people.length} sub={sub}
        action={(byMail || byLink) && !adding ? <button onClick={() => { setAdding(true); setSent(""); setHow(byMail ? "mail" : "link"); }} className={cx(btn.secondary, "shrink-0 whitespace-nowrap px-3 py-1.5")}><UserPlus className="size-4" />{say(A_TEAM_UI.invite)}</button> : undefined} />

      {adding && byMail && byLink && (
        <div role="radiogroup" aria-label={say(A_TEAM_UI.invite)} className="flex flex-wrap gap-2 border-b border-line bg-ice-50/60 px-5 pt-4 pb-1">
          {(["mail", "link"] as const).map((h) => (
            <button key={h} role="radio" aria-checked={how === h} onClick={() => setHow(h)}
              className={cx("rounded-lg border px-3 py-1.5 text-[12.5px] font-medium", how === h ? "border-sea-500 bg-white text-fg" : "border-line text-muted hover:text-fg")}>
              {h === "mail" ? say(A_TEAM_UI.oneByEMail) : say(A_TEAM_UI.severalByLink)}</button>
          ))}
        </div>
      )}
      {adding && how === "link" && (
        <div className="space-y-3 border-b border-line bg-ice-50/60 px-5 py-4">
          <JoinLinkBody me={me} />
          <button onClick={() => setAdding(false)} className={btn.ghost}>{say(UI.cancel)}</button>
        </div>
      )}
      {adding && how === "mail" && (
        <div className="space-y-3 border-b border-line bg-ice-50/60 px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className={label} htmlFor="tm-name">{say(A_TEAM_UI.fullName)}</label><input id="tm-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} /></div>
            <div><label className={label} htmlFor="tm-email">{customs ? say(A_TEAM_UI.governmentEMail) : say(A_TEAM_UI.workEMail)}</label><input id="tm-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={cx(field, "ltr")} /></div>
            {customs
              // (an officer's position from the Service's own list: c42)
              ? <div><label className={label} htmlFor="tm-title">{say(AD_DESKS_UI.position)}</label>
                  <Select id="tm-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={field}>
                    <option value="" disabled>{say(AD_DESKS_UI.choosePosition)}</option>
                    {Object.entries(CUSTOMS_POSITIONS).map(([k, x]) => <option key={k} value={k}>{L(x)}</option>)}
                  </Select></div>
              : <div><label className={label} htmlFor="tm-title">{say(A_TEAM_UI.jobTitleIfYouLike)}</label><input id="tm-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={field} /></div>}
          </div>
          {!customs && (
            <div className="grid gap-3 sm:grid-cols-2">
              {check("tm-admin", f.admin, (v) => setF({ ...f, admin: v }), L(access.admin.name), L(access.admin.can))}
              {broker && access.licensed && check("tm-licensed", f.licensed, (v) => setF({ ...f, licensed: v }), L(access.licensed.name), L(access.licensed.can))}
            </div>
          )}
          {f.licensed && <div className="max-w-xs"><label className={label} htmlFor="tm-licence">{say(A_TEAM_UI.theirCustomsBrokerLicenceNumber)}</label><input id="tm-licence" value={f.licence} onChange={(e) => setF({ ...f, licence: e.target.value })} className={cx(field, "ltr")} /></div>}
          <div className="flex flex-wrap gap-2">
            <button disabled={!ok} onClick={add} className={btn.primary}>{say(A_TEAM_UI.sendTheInvitation)}</button>
            <button onClick={() => { setAdding(false); setF(blank); }} className={btn.ghost}>{say(UI.cancel)}</button>
          </div>
        </div>
      )}
      {sent && <div className="border-b border-line px-5 py-2.5 text-[12.5px] text-ok"><WithRefs text={say(invitationSentWords(sent))} /></div>}

      <ul className="divide-y divide-line">
        {people.map((p) => {
          const you = p.id === me.person.id;
          const edit = changesAccess(me.st, me.actor, p.id) && !customs;
          const remove = changesAccess(me.st, me.actor, p.id) && (!customs || !isAdmin(p));
          return (
            <li key={p.id} className="px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy-700 text-[12px] font-semibold text-white">{initialsOf(L(p.name))}</span>
                <span className="min-w-0 flex-1 basis-48">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="truncate text-[13.5px] font-semibold">{L(p.name)}{you && <span className="font-normal text-faint"> · {say(A_TEAM_UI.you)}</span>}</span>
                    {p.invited && <Badge tone="neutral">{say(A_TEAM_UI.invited)}</Badge>}
                    {p.checking && <Badge tone="warn">{say(A_TEAM_UI.licenceBeingChecked)}</Badge>}
                  </span>
                  <span className="block truncate text-[12px] text-muted">{L(titleOf(me.ws, p))}</span>
                  <span className="ltr block truncate text-start text-[12px] text-faint">{p.email}{powerOfAttorney(me.st, p) ? ` · ${powerOfAttorney(me.st, p)}` : ""}</span>
                </span>
                {(edit || remove) && (
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {edit && <label className="flex items-center gap-1.5 text-[12.5px]"><input type="checkbox" checked={!!p.admin} onChange={(e) => setAccess(me.actor, p.id, { admin: e.target.checked })} aria-label={say(isAdminWords(L(p.name)))} className="size-4 accent-sea-500" />{L(access.admin.name)}</label>}
                    {edit && broker && <label className="flex items-center gap-1.5 text-[12.5px]"><input type="checkbox" checked={!!p.licence || licence?.id === p.id} onChange={(e) => e.target.checked ? setLicence({ id: p.id, value: "" }) : (setLicence(null), setAccess(me.actor, p.id, { licence: null }))} aria-label={say(isLicensedWords(L(p.name)))} className="size-4 accent-sea-500" />{say(A_TEAM_UI.licensed)}</label>}
                    {remove && <button onClick={() => ask({ title: say(removeWho(L(p.name))), body: say(A_TEAM_UI.theirAccessEndsNowTheir), confirm: say(A_TEAM_UI.remove), danger: true, run: () => removeMember(me.actor, p.id) })} className={cx(btn.ghost, "px-2 py-1 text-[12.5px]")}>{say(A_TEAM_UI.remove)}</button>}
                  </span>
                )}
              </div>
              {licence?.id === p.id && !p.licence && (
                <div className="mt-3 flex flex-wrap items-end gap-2 ps-11">
                  <div><label className={label} htmlFor="tm-promote">{say(A_TEAM_UI.theirCustomsBrokerLicenceNumber)}</label><input id="tm-promote" value={licence.value} onChange={(e) => setLicence({ ...licence, value: e.target.value })} className={cx(field, "ltr w-48")} /></div>
                  <button disabled={!licence.value.trim()} onClick={() => { setAccess(me.actor, p.id, { licence: licence.value }); setLicence(null); }} className={btn.primary}>{say(A_TEAM_UI.sendForChecking)}</button>
                  <button onClick={() => setLicence(null)} className={btn.ghost}>{say(UI.cancel)}</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="border-t border-line px-5 py-4">
        <div className="mb-2 text-[13px] font-semibold">{say(A_TEAM_UI.whatPeopleCanDo)}</div>
        {access.does ? <ul className="list-disc space-y-1 ps-5 text-[12.5px] text-muted">{access.does.map((x) => <li key={x.en}>{L(x)}</li>)}</ul>
          : <dl className="space-y-2">
            {[access.member, access.admin, ...(access.licensed ? [access.licensed] : []), ...(access.signs ? [access.signs] : [])].map((r) => <div key={r.name.en} className="text-[12.5px]"><dt className="inline font-medium">{L(r.name)}: </dt><dd className="inline text-muted">{L(r.can)}</dd></div>)}
          </dl>}
      </div>
    </Card>
  );
}
