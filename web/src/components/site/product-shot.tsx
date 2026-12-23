"use client";
import { preload } from "react-dom";
import { useT } from "../i18n-provider";
import { cx } from "../ui";
import { SCENES, sceneSrc, type Scene, type SceneId } from "@/lib/scenes";

/** a still's size: the part of its page the window shows (lib/scenes.ts crop), at twice its pixels; a window's usual
 * shape is 764:440 */
const sizeOf = (scene: SceneId) => {
  const parts = (SCENES[scene] as Scene).parts;
  if (parts) return { w: parts[0][2] * 2, h: parts.reduce((n, p) => n + p[3], 0) * 2 };
  const [, , w = 1092, h] = (SCENES[scene] as Scene).crop ?? [];
  return { w: w * 2, h: (h ?? Math.round((w * 440) / 764)) * 2 };
};

/**
 * A real screen of Sila on the public site (lib/scenes.ts): a still of the product page itself, as the person it belongs
 * to sees it on the platform's example scenario, taken at a laptop's width by scripts/screens.cjs from the page at
 * `/show/` (named here, so the script and the scenes test find it). A computer's screen on every device (the owner,
 * 21 December: "computer screens across all the screens ... more elegant and professional"), and only the part of it
 * that shows what the section says (the scene's crop: "a screen which shows value, not generic"). The screen at the
 * head of a page (`priority`) is fetched first, with the page; the others with it too, behind it, so none is still
 * empty when it scrolls into view (a phone's browser waits too long for a lazy one).
 */
export function ScreenMini({ scene, className, priority = false }: { scene: SceneId; className?: string; priority?: boolean }) {
  const { L, lang } = useT();
  const base = `/media/screens/${scene}-${lang === "en" ? "en" : "ru"}`, src = `${base}.webp`;
  const pcrop = (SCENES[scene] as Scene).pcrop;
  // the head of a page's screen is fetched with the page, the phone's own crop on a phone (the owner, 22 December: the
  // screen "loaded longer than the page")
  if (priority && !pcrop) preload(src, { as: "image", fetchPriority: "high" });
  const size = sizeOf(scene);
  return (
    <div className="shot-stage">
      {priority && pcrop && <>
        <link rel="preload" as="image" href={`${base}-p.webp`} media="(max-width: 767px)" fetchPriority="high" />
        <link rel="preload" as="image" href={src} media="(min-width: 768px)" fetchPriority="high" />
      </>}
      <figure className={cx("shot window relative w-full", (SCENES[scene] as Scene).fade && "shot-fade", className)}>
        <picture>
          {/* on a phone, the screen's main column only, so its text can be read (the owner, 22 December) */}
          {pcrop && <source media="(max-width: 767px)" srcSet={`${base}-p.webp`} width={pcrop[2] * 2} height={pcrop[3] * 2} />}
          <img src={src} data-show-src={sceneSrc(scene)} alt={L(SCENES[scene].title)}
            width={size.w} height={size.h} loading="eager" fetchPriority={priority ? "high" : "low"}
            decoding="async" draggable={false} className="block h-auto w-full select-none" />
        </picture>
      </figure>
    </div>
  );
}
