"use client";
import { useT } from "../i18n-provider";
import { cx } from "../ui";
import { SCENES, sceneSrc, type SceneId } from "@/lib/scenes";

/** the size a small screen is drawn at before it is scaled down: a laptop's, and a phone's at twice its pixels */
const MINI = { w: 1280, h: 800 };
const PHONE = { w: 780, h: 1440 };

/**
 * A real screen of Sila on the public site (lib/scenes.ts), small: a still of the product page itself, as the person it
 * belongs to sees it on the platform's example scenario, in the visitor's language, taken at a laptop's size and at a
 * phone's by scripts/screens.cjs from the page at `/show/` (named here, so the script and the scenes test find it). On a
 * phone the site shows the phone's still, in a phone's frame: a laptop's screen made that small cannot be read. It loads
 * with the page.
 */
export function ScreenMini({ scene, className }: { scene: SceneId; className?: string }) {
  const { L, lang } = useT();
  const still = `/media/screens/${scene}-${lang === "en" ? "en" : "ru"}`;
  return (
    <figure className={cx("mx-auto w-full max-w-[320px] rounded-[30px] bg-[linear-gradient(155deg,#16406f_0%,#0d2a4d_55%,#0a1f3b_100%)] p-2 shadow-float md:max-w-none md:rounded-[14px] md:p-2.5", className)}>
      <picture>
        <source media="(max-width: 767px)" srcSet={`${still}-phone.webp`} width={PHONE.w} height={PHONE.h} />
        <img src={`${still}.webp`} data-show-src={sceneSrc(scene)} alt={L(SCENES[scene].title)}
          width={MINI.w} height={MINI.h} loading="eager" decoding="async" draggable={false}
          className="block h-auto w-full select-none rounded-[23px] bg-ice md:rounded-[9px]" />
      </picture>
    </figure>
  );
}
