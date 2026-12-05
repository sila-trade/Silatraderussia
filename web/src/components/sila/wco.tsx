"use client";
import { Download } from "lucide-react";
import type { Shipment, State } from "@/lib/sila/types";
import { wcoFile } from "@/lib/sila/wco";
import { btn } from "../ui";
import { L_WCO_UI } from "@/lib/sila/library-ui";
import { useSay } from "@/components/sila/bits";

/** Download the file as a goods declaration on the WCO Data Model, for reference: not the FCS format, no customs system takes it in (DT-03). */
export function WcoDownload({ s, st, className }: { s: Shipment; st: State; className?: string }) {
  const say = useSay();
  const save = () => {
    const f = wcoFile(st, s);
    const url = URL.createObjectURL(new Blob([f.body], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <button onClick={save} className={className ?? btn.secondary}><Download className="size-4" />{say(L_WCO_UI.declarationDataWco)}</button>;
}
