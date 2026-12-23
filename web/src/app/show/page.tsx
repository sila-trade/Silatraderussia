"use client";
import dynamic from "next/dynamic";
import { Suspense, useEffect, useState, type ComponentType } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { WorkspaceGuard } from "@/components/guard";
import { showAs } from "@/lib/auth";
import { SHOWING } from "@/lib/mode";
import { sceneOf, type ShowPage } from "@/lib/scenes";
import { PREP } from "@/lib/scene-prep";
import { showScene } from "@/lib/sila/store";

// A product view for the public site (lib/scenes.ts): the real page, as the person it belongs to, on the example
// scenario, in this frame only. Rendered in the browser alone, once the scenario is ready.
const PAGES: Record<ShowPage, ComponentType> = {
  "trade/shipment": dynamic(() => import("../trade/shipment/page"), { ssr: false }),
  "trade/shipments": dynamic(() => import("../trade/shipments/page"), { ssr: false }),
  "trade/home": dynamic(() => import("../trade/page"), { ssr: false }),
  "trade/new": dynamic(() => import("../trade/new/page"), { ssr: false }),
  "trade/bank-set": dynamic(() => import("../trade/bank-set/page"), { ssr: false }),
  "broker/home": dynamic(() => import("../broker/page"), { ssr: false }),
  "broker/declaration": dynamic(() => import("../broker/declaration/page"), { ssr: false }),
  "broker/package": dynamic(() => import("../broker/package/page"), { ssr: false }),
  "customs/home": dynamic(() => import("../customs/page"), { ssr: false }),
  "customs/arrivals": dynamic(() => import("../customs/arrivals/page"), { ssr: false }),
  "customs/pack": dynamic(() => import("../customs/pack/page"), { ssr: false }),
  "customs/brief": dynamic(() => import("../customs/brief/page"), { ssr: false }),
  "agency/home": dynamic(() => import("../agency/page"), { ssr: false }),
  "agency/file": dynamic(() => import("../agency/file/page"), { ssr: false }),
  request: dynamic(() => import("../request/page"), { ssr: false }),
  "request/bank-set": dynamic(() => import("../request/bank-set/page"), { ssr: false }),
  verify: dynamic(() => import("../verify/page"), { ssr: false }),
};

function Inner() {
  const scene = sceneOf(useSearchParams().get("scene") ?? "");
  const [ready, setReady] = useState(false);
  const router = useRouter();
  // only the site's own screen stills open this page: a visitor without a scene goes to the home page
  useEffect(() => { if (!scene) router.replace("/"); }, [scene, router]);
  useEffect(() => {
    if (!scene || !SHOWING) return;
    // a picture of the screen: no scrolling inside the frame, nothing to tab into
    document.documentElement.style.overflow = "hidden";
    if (scene.as) showAs(scene.as);
    void showScene(scene.prep && PREP[scene.prep]).then(() => setReady(true));
  }, [scene]);
  useEffect(() => {
    if (!ready || !scene?.open) return;
    // a part shown opened (lib/scenes.ts open): its control pressed once the page has drawn
    const opener = document.querySelector<HTMLElement>(`[data-show-open="${scene.open}"][aria-expanded="false"]`);
    opener?.click();
  }, [ready, scene]);
  useEffect(() => {
    if (!ready || !scene?.focus) return;
    // the part may come a moment after the page (a result being worked out): looked for until it is there
    let n = 0;
    const t = setInterval(() => {
      const el = document.querySelector(`[data-show="${scene.focus}"]`);
      if (el && scene.expand) el.querySelector<HTMLButtonElement>('button[aria-expanded="false"]')?.click();
      el?.scrollIntoView({ block: "start" });
      if (el || ++n > 20) clearInterval(t);
    }, 150);
    return () => clearInterval(t);
  }, [ready, scene]);
  if (!scene || !ready) return null;
  const Page = PAGES[scene.page];
  return scene.as ? <WorkspaceGuard ws={scene.as.ws}><Page /></WorkspaceGuard> : <Page />;
}

export default function Show() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
