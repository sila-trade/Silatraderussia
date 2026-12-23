"use client";
import { HeroVideo, SEA_REEL } from "../hero-video";
import { cx } from "../ui";

/** the plain sea, no letters: the still under every band but the home page's, and under the windows' panels */
const SEA_STILL = "/media/reel/sea-plain.jpg";

/**
 * Sea horizon (the owner, 21 December): the sea as one light, rounded band set 12px in from the page, a veil over its
 * text side. On the home page the film plays in it; elsewhere it is the film's still. What the band holds is its
 * children; the header lies over its top.
 */
export function SeaBand({ film = false, className, children }: { film?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section className={cx("sea-band", className)}>
      {film
        // the home page's film, its glass SILA on the open water clear of the words: on a phone its own cut, centred on
        // the sign
        ? <HeroVideo reel={SEA_REEL} className="sea-film" focus={{ desk: "30% 50%", phone: "50% 50%" }} />
        // the plain sea's still, covering the band whatever its height, cropped as the film is
        : (
          <div aria-hidden className="sea-film sea-still">
            {/* eslint-disable-next-line @next/next/no-img-element -- a static export: the still is served as it is */}
            <img src={SEA_STILL} alt="" className="h-full w-full object-cover object-[30%_50%] max-md:object-[40%_50%]" />
          </div>
        )}
      <div aria-hidden className="sea-veil" />
      {children}
    </section>
  );
}

/**
 * A window on the sea: a panel of the sea still, reaching the page's edge on the far side, with the window (a product
 * screen or an example) standing on it and hanging off its near side, the way the Sea horizon direction shows the
 * product. `side` is where the stage sits in its row: "end" (the window on the right of a left-to-right page) or
 * "start".
 */
export function SeaStage({ side = "end", children, className }: { side?: "start" | "end"; children: React.ReactNode; className?: string }) {
  const end = side === "end";
  return (
    <div className={cx("sea-stage relative md:pb-16 md:pt-[52px]", className)}>
      <div aria-hidden className={cx("sea-panel top-0 bottom-16 max-md:hidden md:bottom-24",
        end ? "start-10 end-[calc(-1*var(--bleed))] md:start-[120px]" : "end-10 start-[calc(-1*var(--bleed))] md:end-[120px] [transform:scaleX(-1)]")} />
      <div className={cx("relative", !end && "md:me-9")}>{children}</div>
    </div>
  );
}
