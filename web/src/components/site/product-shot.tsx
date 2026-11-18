"use client";
import { useT } from "../i18n-provider";
import { cx } from "../ui";
import { SCENES, sceneSrc, type SceneId } from "@/lib/scenes";

/** the size a small screen is drawn at before it is scaled down: a laptop's */
const MINI = { w: 1280, h: 800 };

/**
 * A real screen of Sila on the public site (lib/scenes.ts), small: a still of the product page itself, as the person it
 * belongs to sees it on the platform's example scenario, taken at a laptop's size by scripts/screens.cjs from the page
 * at `/show/` (named here, so the script and the scenes test find it). It loads with the page, never on scroll.
 */
export function ScreenMini({ scene, className }: { scene: SceneId; className?: string }) {
  const { L, lang } = useT();
  return (
    <figure className={cx("rounded-[14px] bg-[linear-gradient(155deg,#16406f_0%,#0d2a4d_55%,#0a1f3b_100%)] p-1.5 shadow-float sm:p-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the still is served as it is */}
      <img src={`/media/screens/${scene}-${lang === "ar" ? "ar" : "en"}.webp`} data-show-src={sceneSrc(scene)} alt={L(SCENES[scene].title)}
        width={MINI.w} height={MINI.h} loading="eager" decoding="async" draggable={false}
        className="block h-auto w-full select-none rounded-[9px] bg-ice" />
    </figure>
  );
}
