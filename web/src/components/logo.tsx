import type { Lang } from "@/lib/i18n";
import { cx } from "./ui";

// The Sila crescent: two wave crescents that flow into one S (see brand/logo/marks.py).
// The brand mark is the cut-crystal render of that exact outline (brand/blender/sila_assets.py → emblem-mark),
// framed like the SVG viewBox (100 × 122) so it can stand in for the vector one-for-one.
const CRESCENT = "M72.553,28.792 A24.0,24.0 0 1,0 50.000,61.000 A20.01707547449172,20.01707547449172 0 1,1 72.553,28.792 Z";

export function Mark({ className, tone = "crystal", id = "sila" }: { className?: string; tone?: "crystal" | "navy" | "white"; id?: string }) {
  if (tone === "crystal") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/3d/logo-emblem-mark.png" alt="" aria-hidden draggable={false} className={cx("aspect-[100/122] h-8 w-auto select-none", className)} />;
  }
  const fill = tone === "navy" ? "#0e2a4f" : "#ffffff";
  return (
    <svg viewBox="0 0 100 122" className={cx("h-8 w-auto", className)} aria-hidden data-id={id}>
      <path d={CRESCENT} fill={fill} />
      <path d={CRESCENT} fill={fill} transform="rotate(180 50 61)" />
    </svg>
  );
}

export function Logo({ lang, className, light = false, size = "md", arabic = false }: { lang: Lang; className?: string; light?: boolean; size?: "sm" | "md" | "lg"; arabic?: boolean }) {
  const h = size === "lg" ? "h-12" : size === "sm" ? "h-7" : "h-9";
  const t = size === "lg" ? "text-[28px]" : size === "sm" ? "text-[18px]" : "text-[22px]";
  return (
    <div className={cx("flex items-center gap-2.5", className)}>
      <Mark className={h} />
      <div className={cx("flex items-baseline gap-2 font-semibold leading-none tracking-[-0.01em]", t, light ? "text-white" : "text-navy-800")}>
        <span>Sila</span>
        {(arabic || lang === "ar") && <span className={cx("font-semibold", light ? "text-white" : "text-navy-800")} style={{ fontFamily: "var(--font-arabic)" }}>صلة</span>}
      </div>
    </div>
  );
}
