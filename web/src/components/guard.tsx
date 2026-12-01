"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HOME, useSession } from "@/lib/auth";
import { useMe } from "@/lib/sila/me";
import type { Ws } from "@/lib/sila/types";
import { fileHref } from "@/lib/sila/actions";
import { Shell } from "./shell";
import { LIVE } from "@/lib/mode";
import { ensureState } from "@/lib/live/state";
import { ApiError, setLink } from "@/lib/live/api";
import { Loading, useLiveReady } from "./live";

/** The file a page shows, by the path every workspace opens a file at (actions.ts fileHref). */
const fileOf = (l: Pick<Location, "pathname" | "search">) =>
  /^\/(trade\/shipment|broker\/file|customs\/pack|agency\/file)\/?$/.test(l.pathname) ? new URLSearchParams(l.search).get("id") ?? undefined : undefined;

export function WorkspaceGuard({ ws, children }: { ws: Ws; children: React.ReactNode }) {
  const s = useSession();
  const me = useMe();
  const router = useRouter();
  const ready = useLiveReady();
  const ok = ready && me && me.ws === ws && (!s?.scope || s.scope === ws);
  // live mode: the viewer's slice comes from the server once the seat is known
  useEffect(() => {
    if (!LIVE || !s?.org || s.ws !== ws) return;
    setLink("");
    // the session ended: sign in again; anything else (a busy or restarting server, the network) is tried again, more
    // slowly each time, never bounced through the sign-in page and back
    let gone = false, wait = 5_000, t: ReturnType<typeof setTimeout> | undefined;
    const load = () => void ensureState().catch((e: unknown) => {
      if (gone) return;
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) router.replace("/login/");
      else { t = setTimeout(load, wait); wait = Math.min(60_000, wait * 2); }
    });
    load();
    return () => { gone = true; if (t) clearTimeout(t); };
  }, [s?.org, s?.ws, ws, router]);
  useEffect(() => {
    if (s === undefined) return;
    if (!s) router.replace("/login/");
    // an account for one workspace goes back to it
    else if (s.scope && s.scope !== ws) router.replace(s.ws === s.scope && s.org ? HOME[s.scope] : "/workspaces/");
    // a file's link from another workspace (the importer's, pasted to its broker) opens the same file on the reader's own
    // side, not the choice of where to work (run D on Test, 10 November)
    else if (s.ws && s.org && s.ws !== ws && fileOf(window.location)) router.replace(fileHref(s.ws, fileOf(window.location)!));
    else if (s.ws !== ws || !s.org) router.replace("/workspaces/");
    // (the demo: a seat this browser's demo doesn't hold, its company or person, goes back to the choice, not a blank page)
    else if (!LIVE && !me) router.replace("/workspaces/");
  }, [s, ws, router, me]);
  if (!ok) return LIVE ? <Loading /> : <div className="min-h-screen bg-ice" />;
  return <Shell me={me}>{children}</Shell>;
}
