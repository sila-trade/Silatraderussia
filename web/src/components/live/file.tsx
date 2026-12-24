"use client";
import { useState } from "react";
import { Download, FileText, LoaderCircle } from "lucide-react";
import { download, readHeaders } from "@/lib/live/api";
import { btn } from "../ui";

/** Open the file a document came in as (live mode): fetched with the session or the link, shown in a new tab. */
export function OpenFile({ sha256, label }: { sha256: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    const tab = window.open("", "_blank");
    try {
      const res = await fetch(`/api/blobs/${sha256}`, { credentials: "same-origin", headers: readHeaders() });
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url; else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { tab?.close(); }
    setBusy(false);
  };
  return <button onClick={() => void open()} disabled={busy} className={btn.secondary}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <FileText className="size-4" />}{label}</button>;
}

/** Save the file a document came in as (live mode), under a name that says what it is. */
export function SaveFile({ sha256, name, label }: { sha256: string; name: string; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button onClick={async () => { setBusy(true); await download(`/api/blobs/${sha256}`, name).catch(() => {}); setBusy(false); }} disabled={busy} aria-label={label}
      className="shrink-0 rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-fg">
      {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}
    </button>
  );
}

/** Save each of several files as it came in (live mode), one after another, each under a name that says what it is. */
export function SaveEach({ files, label, className }: { files: { sha256: string; name: string }[]; label: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    for (const f of files) await download(`/api/blobs/${f.sha256}`, f.name).catch(() => {});
    setBusy(false);
  };
  return <button onClick={() => void save()} disabled={busy || !files.length} className={className ?? btn.secondary}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}{label}</button>;
}
