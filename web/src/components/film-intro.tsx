"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { type FramePlayer, PORTRAIT, pick, playFrames, SEA_REEL, type Reel, type Shape, watchStart } from "./hero-video";
import { cx } from "./ui";

/** how long the site takes to slide up over the film */
const SLIDE = 1200;
/** how much of the slide before the header comes in */
const HEADER_AT = 0.8;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The home page's opening, as a curtain. The sea film fills the first screen on its own (no header, no words over it)
 * and plays for as long as the visitor watches it; the site, a sheet of paper, slides up over it on the visitor's first
 * move (a scroll, a swipe, a key or a tap), the whole way in one movement. The film eases larger and darker as it is
 * covered and pauses once it is; the header comes in when the sheet has nearly arrived. Every browser gets the <video>
 * first; if it is refused (iOS Low Power Mode refuses any <video>), the film plays as its own frames on a canvas: the same
 * frames at the same size and rate, looping in the same way. With reduced motion or data saver nothing moves by itself,
 * and a link to a section further down opens there.
 */
export function FilmCurtain({ reel = SEA_REEL, focus, label, children }: {
  reel?: Reel;
  focus: Record<Shape, string>;
  /** the cue's name for screen readers: where it takes the visitor */
  label: string;
  /** the sheet: the page's first section, which slides up over the film */
  children: React.ReactNode;
}) {
  const [shape, setShape] = useState<Shape | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [covered, setCovered] = useState(false);
  const [cue, setCue] = useState(false);
  const [refusedVideo, setRefusedVideo] = useState(false);
  /** the file whose video has shown its first moving frame: the still over it fades */
  const [playingSrc, setPlayingSrc] = useState<string | null>(null);
  const playing = src !== null && playingSrc === src;
  const film = useRef<HTMLDivElement>(null);
  /** the film's frame: hidden once the sheet covers it, so the paused video isn't composited under the whole page */
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  /** the shade that darkens the film as the sheet covers it: its opacity alone changes, so the film is never repainted */
  const shade = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<FramePlayer | null>(null);
  const tried = useRef(new Set<string>());
  /** reduced motion or data saver: nothing moves by itself */
  const calm = useRef(false);
  const sliding = useRef<number | null>(null);

  const refused = useCallback(() => { vid.current?.pause(); setSrc(null); setRefusedVideo(true); }, []);

  /** where the sheet sits on the page: the film shows above it */
  const sheetTop = () => (sheet.current ? sheet.current.getBoundingClientRect().top + window.scrollY : 0);

  /** the site slides up over the film, the whole way, in one movement */
  const slide = useCallback(() => {
    if (!sheet.current || sliding.current !== null) return;
    const from = window.scrollY, to = sheetTop();
    if (to <= from) return;
    if (calm.current) { window.scrollTo(0, to); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / SLIDE);
      window.scrollTo(0, from + (to - from) * ease(t));
      sliding.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    sliding.current = requestAnimationFrame(step);
  }, []);

  // the cut follows the screen's shape; reduced motion and data saver stay still
  useEffect(() => {
    calm.current = matchMedia("(prefers-reduced-motion: reduce)").matches
      || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const s = window.setTimeout(() => setShape(matchMedia(PORTRAIT).matches ? "phone" : "desk"), 0);
    const c = window.setTimeout(() => setCue(true), 1500);
    return () => { clearTimeout(s); clearTimeout(c); };
  }, []);

  // the visitor's first move while the film shows takes the site up over it: a scroll or swipe down, a key that moves
  // the page down, a tap on the film; the gesture itself doesn't also scroll the page, and nothing interrupts the slide
  useEffect(() => {
    const onFilm = () => window.scrollY < sheetTop() - 4;
    const take = (e: Event) => { if (e.cancelable) e.preventDefault(); slide(); };
    const wheel = (e: WheelEvent) => {
      if (sliding.current !== null) { if (e.cancelable) e.preventDefault(); return; }
      if (e.deltaY > 0 && onFilm()) take(e);
    };
    let y0: number | null = null;
    const touchStart = (e: TouchEvent) => { y0 = e.touches[0]?.clientY ?? null; };
    const touchMove = (e: TouchEvent) => {
      if (sliding.current !== null) { if (e.cancelable) e.preventDefault(); return; }
      const y = e.touches[0]?.clientY;
      if (y0 !== null && y !== undefined && y0 - y > 6 && onFilm()) take(e);
    };
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (["ArrowDown", "PageDown", " ", "Spacebar"].includes(e.key) && onFilm()) take(e);
    };
    addEventListener("wheel", wheel, { passive: false });
    addEventListener("touchstart", touchStart, { passive: true });
    addEventListener("touchmove", touchMove, { passive: false });
    addEventListener("keydown", key);
    return () => { removeEventListener("wheel", wheel); removeEventListener("touchstart", touchStart); removeEventListener("touchmove", touchMove); removeEventListener("keydown", key); };
  }, [slide]);

  // the <video> first, everywhere (not for a still opening)
  useEffect(() => {
    if (!shape || calm.current) return;
    pick(reel[shape]).then(setSrc);
  }, [shape, reel]);

  // refused: the film's own frames on the canvas (where neither stream decodes, the still stays)
  useEffect(() => {
    const cv = canvas.current;
    if (!refusedVideo || !shape || !cv) return;
    let live = true;
    playFrames(cv, reel[shape]).then((pl) => {
      if (!live) { pl?.stop(); return; }
      if (!pl) return;
      player.current = pl;
      if (window.scrollY >= window.innerHeight) pl.pause();
    });
    return () => { live = false; player.current?.stop(); player.current = null; };
  }, [refusedVideo, shape, reel]);

  // start the chosen file; if the browser won't play it, the film's frames
  useEffect(() => {
    const v = vid.current;
    if (!v || !src) return;
    v.muted = true;
    v.setAttribute("muted", "");
    v.play().catch((e: DOMException) => { if (e?.name === "NotAllowedError") refused(); });
    return watchStart(v, refused);
  }, [src, refused]);

  // the film eases larger and darker as the sheet covers it, and pauses once it is covered. Only the compositor's
  // properties change while scrolling (a transform, an opacity, the sheet's own corners): a filter on the film repainted
  // the video every frame, and a custom property on the sheet restyled the whole page under it, and the scroll stuttered
  // (the owner, 17 December). Once covered, nothing is written per frame and the film's frame is hidden, so the rest of
  // the page scrolls with no film layer under it (the owner, 17 December: "after the film the frame rate drops again")
  useEffect(() => {
    let frame = 0, wasCovered: boolean | null = null, wasRadius = -1, wasP = -1;
    const desk = matchMedia("(min-width: 640px)");
    const paint = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
      if (p !== wasP) {
        if (stage.current && (p >= 1) !== (wasP >= 1)) stage.current.style.visibility = p >= 1 ? "hidden" : "";
        wasP = p;
        if (film.current && !calm.current) film.current.style.transform = `scale(${1 + 0.06 * p})`;
        if (shade.current && !calm.current) shade.current.style.opacity = String(0.3 * p);
      }
      // the sheet's top corners square off as it arrives, so none of the film shows under the header
      const radius = Math.round((desk.matches ? 40 : 28) * Math.min(1, (1 - p) * 4));
      if (sheet.current && radius !== wasRadius) {
        wasRadius = radius;
        sheet.current.style.borderTopLeftRadius = sheet.current.style.borderTopRightRadius = `${radius}px`;
      }
      const isCovered = p >= HEADER_AT;
      if (isCovered !== wasCovered) { wasCovered = isCovered; setCovered(isCovered); }
      const v = vid.current;
      // back in view: it plays on, or, where the browser now refuses it (iOS in Low Power Mode), as its own frames
      if (v) { if (p >= 1 && !v.paused) v.pause(); else if (p < 1 && v.paused && v.currentTime > 0) v.play().catch((e: DOMException) => { if (e?.name === "NotAllowedError") refused(); }); }
      const pl = player.current;
      if (pl) { if (p >= 1) pl.pause(); else pl.play(); }
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(paint); };
    paint();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); if (frame) cancelAnimationFrame(frame); };
  }, [refused]);

  const c = shape ? reel[shape] : reel.desk;
  const pos = shape ? focus[shape] : undefined;
  return (
    <div className="relative">
      {/* the film alone while it fills the screen: the header waits for the sheet */}
      {!covered && <style>{".site-header{opacity:0;visibility:hidden;transform:translateY(-12px);pointer-events:none}"}</style>}
      <div ref={stage} className="sticky top-0 h-[100svh] overflow-hidden bg-[#0d2a4d]" onClick={() => slide()}>
        <div ref={film} aria-hidden className="absolute inset-0 origin-[50%_60%] will-change-transform">
          <picture>
            <source media={PORTRAIT} srcSet={reel.phone.poster} />
            <img src={reel.desk.poster} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: pos }} />
          </picture>
          {refusedVideo && <canvas ref={canvas} className="film-frames absolute inset-0 h-full w-full object-cover" style={{ objectPosition: pos }} />}
          {src && (
            <video ref={vid} key={src} src={src} muted autoPlay loop playsInline preload="auto" disablePictureInPicture
              onError={() => {
                const other = src === c.h264 ? c.av1 : c.h264;
                tried.current.add(src);
                if (!tried.current.has(other)) setSrc(other); else refused();
              }}
              onPlaying={(e) => { setPlayingSrc(src); if (window.scrollY >= window.innerHeight) e.currentTarget.pause(); }}
              onTimeUpdate={(e) => { if (!playing && e.currentTarget.currentTime > 0) setPlayingSrc(src); }}
              className="film-video absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: pos }} />
          )}
          {src && (
            <picture>
              <source media={PORTRAIT} srcSet={reel.phone.poster} />
              <img src={reel.desk.poster} alt="" className={cx("pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500", playing ? "opacity-0" : "opacity-100")} style={{ objectPosition: pos }} />
            </picture>
          )}
          <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 bg-black opacity-0 will-change-[opacity]" />
        </div>
        <button type="button" onClick={(e) => { e.stopPropagation(); slide(); }} aria-label={label}
          className={cx("absolute inset-x-0 bottom-7 mx-auto grid size-11 place-items-center rounded-full border border-white/40 bg-white/15 text-white backdrop-blur-sm transition duration-700 hover:bg-white/25",
            cue ? "opacity-100" : "translate-y-2 opacity-0")}>
          <ChevronDown className="size-5 motion-safe:animate-[nudge_2.4s_ease-in-out_infinite]" />
        </button>
      </div>
      {/* the sheet: the site, sliding up over the film */}
      <div ref={sheet} className="relative z-10 rounded-t-[28px] bg-[#f7f9fc] shadow-[0_-30px_60px_-36px_rgb(8_28_56/0.55)] sm:rounded-t-[40px]">
        {children}
      </div>
      <noscript><style>{".site-header{opacity:1!important;visibility:visible!important;transform:none!important;pointer-events:auto!important}"}</style></noscript>
    </div>
  );
}
