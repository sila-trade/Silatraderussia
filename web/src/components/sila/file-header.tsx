"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, PencilLine } from "lucide-react";
import { useT } from "../i18n-provider";
import { HasOwnBack } from "../shell";
import { Journey, RouteLine, StageBadge, useSay } from "./bits";
import { isGov } from "@/lib/sila/gov";
import { FILE_UI } from "@/lib/sila/file-ui";
import { canNameFile } from "@/lib/sila/policy";
import { nameFile } from "@/lib/sila/store";
import { fileName } from "@/lib/sila/titles";
import { btn, field } from "../ui";
import type { Me, Shipment } from "@/lib/sila/types";

/**
 * The head of a file's «Досье», the same for every party (the owner, m-file, m-link): its number, its goods, where it
 * stands and its route; a party's own lines under it (what it runs on the file, its order accepted).
 */
export function FileHeader({ s, me, back, actions, number: own, notes }: { s: Shipment; me?: Me; back?: { href: string; label: React.ReactNode }; actions?: React.ReactNode; number?: string; notes?: React.ReactNode }) {
  const { L } = useT();
  const say = useSay();
  return (
    <div className="rise mb-5">
      {/* on a phone the tab bar carries the way back: one arrow, not two */}
      {back && <><HasOwnBack /><Link href={back.href} className="-mt-2 mb-1 hidden items-center gap-1.5 py-2 text-[13px] font-medium text-muted hover:text-fg lg:inline-flex"><ArrowLeft className="size-4" />{back.label}</Link></>}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <div className="mb-1 text-[13px] text-muted">{say(FILE_UI.shipmentFile)} <span className="ltr font-mono text-[12.5px]">{s.id}{own ? ` · ${own}` : ""}</span></div>
          <FileName s={s} me={me} />
          {/* the trader's stage is the trader's: to an officer it would read as an instruction */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">{!(me && isGov(me.st, me.org.id)) && <StageBadge s={s} />}<RouteLine s={s} compact /></div>
          {notes}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="mt-5"><Journey s={s} /></div>
    </div>
  );
}


/** The file's name on the company's own screens (titles.ts fileName): the goods' short name until whoever runs it gives
 * its own (policy.ts canNameFile; the owner, 31 December). The goods' whole description is in «Товары». */
function FileName({ s, me }: { s: Shipment; me?: Me }) {
  const { L } = useT();
  const say = useSay();
  const [editing, setEditing] = useState<string | undefined>();
  const org = me?.org.id;
  const may = !!me && canNameFile(me.st, s, me.actor);
  if (editing !== undefined && me) {
    const save = () => { nameFile(me.actor, s.id, editing); setEditing(undefined); };
    return (
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mt-1 max-w-xl">
        <label htmlFor="file-name" className="sr-only">{say(FILE_UI.fileNameLabel)}</label>
        <div className="flex flex-wrap items-center gap-2">
          <input id="file-name" autoFocus value={editing} maxLength={120} placeholder={L(s.goods)} onChange={(e) => setEditing(e.target.value)} className={field + " min-w-0 flex-1"} />
          <button type="submit" className={btn.primary}>{say(FILE_UI.saveName)}</button>
          <button type="button" onClick={() => setEditing(undefined)} className={btn.ghost}>{say(FILE_UI.cancelName)}</button>
        </div>
        <p className="mt-1.5 text-[12.5px] text-muted">{say(FILE_UI.fileNameNote)}</p>
      </form>
    );
  }
  return (
    <h1 className="title text-[22px] text-fg sm:text-[26px]">
      <bdi>{L(fileName(s, org))}</bdi>
      {may && <button type="button" onClick={() => setEditing((org && s.names?.[org]) ?? "")} aria-label={say(FILE_UI.renameFile)} title={say(FILE_UI.renameFile)} className="ms-2 inline-flex size-8 items-center justify-center rounded-lg align-middle text-muted hover:bg-surface-2 hover:text-fg"><PencilLine className="size-4" /></button>}
    </h1>
  );
}
