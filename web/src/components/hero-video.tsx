"use client";
import { useEffect, useRef, useState } from "react";
import { cx } from "./ui";

/**
 * One cut of the film: H.264 for every browser, AV1 where it decodes smoothly, the first frame as a still, and the same
 * frames as streams the page decodes itself, for browsers that refuse to autoplay video.
 */
type Cut = { h264: string; av1: string; poster: string; frames: string; w: number; h: number };
/** The film in two art-directed cuts: 16:9 for laptops, 9:16 for phones (brand/film/encode_reel.py). */
export type Reel = { desk: Cut; phone: Cut };
export type Shape = keyof Reel;

const cut = (name: string, w: number, h: number): Cut => ({ h264: `/media/reel/${name}.mp4`, av1: `/media/reel/${name}.av1.mp4`, poster: `/media/reel/${name}.jpg`, frames: `/media/reel/${name}.frames`, w, h });
/** The sea film behind the home page: the wide cut for the sea band, and for a portrait screen the frame's middle
 * around the glass SILA at 1.5 times, so a phone shows the sign at its own pixels (brand/blender/sila_assets.py band-anim
 * and sign-anim, brand/film/sign_comp.py; the owner, 21 and 22 December: "stunning quality", "make the sign itself
 * crystal clear"). */
export const SEA_REEL: Reel = { desk: cut("sea-band", 2560, 1152), phone: cut("sea-band-phone", 1536, 1728) };
/** the same sea with no letters, for a screen whose own content stands where the sign would (the sign-in page) */
const SEA_PLAIN = cut("sea-plain", 2560, 1152);
export const SEA_PLAIN_REEL: Reel = { desk: SEA_PLAIN, phone: SEA_PLAIN };

export const PORTRAIT = "(max-aspect-ratio: 1/1)";
const AV1 = 'video/mp4; codecs="av01.0.08M.08"';

/**
 * AV1 only where the device says it decodes it smoothly and efficiently (hardware);
 * everywhere else H.264, which every browser plays. Answers within 600 ms either way.
 */
export function pick(c: Cut): Promise<string> {
  const probe = document.createElement("video");
  const mc = (navigator as Navigator & { mediaCapabilities?: { decodingInfo: (cfg: object) => Promise<{ supported: boolean; smooth: boolean; powerEfficient: boolean }> } }).mediaCapabilities;
  if (!probe.canPlayType(AV1) || !mc) return Promise.resolve(c.h264);
  return Promise.race([
    mc.decodingInfo({ type: "file", video: { contentType: AV1, width: c.w, height: c.h, bitrate: 1_500_000, framerate: 24 } })
      .then((r) => (r.supported && r.smooth && r.powerEfficient ? c.av1 : c.h264))
      .catch(() => c.h264),
    new Promise<string>((ok) => setTimeout(() => ok(c.h264), 600)),
  ]);
}

/** A film playing as its own frames on a canvas: paused while out of sight, as the video is. */
export type FramePlayer = { play: () => void; pause: () => void; stop: () => void };
type FrameIndex = { codec: string; fps: number; description?: string; sizes: number[]; keys: number[] };
type Decoded = { timestamp: number; close: () => void };
type Codecs = {
  VideoDecoder?: { new (init: { output: (f: Decoded) => void; error: (e: unknown) => void }): { configure: (c: object) => void; decode: (c: unknown) => void; close: () => void; state: string; decodeQueueSize: number }; isConfigSupported: (c: object) => Promise<{ supported?: boolean }> };
  EncodedVideoChunk?: new (init: { type: "key" | "delta"; timestamp: number; duration: number; data: Uint8Array }) => unknown;
};

/** The frame streams, in order: the video's own H.264, then the same frames as AV1 (brand/film/encode_reel.py). */
const STREAMS = ["", "-av1"];

/**
 * The film's own frames painted on a canvas, where the browser refuses to autoplay <video> (iOS in Low Power Mode refuses
 * every <video> but decodes video for a page that asks, through WebCodecs): the same H.264 frames as the video at its 24
 * fps and full size, decoded a few frames ahead of the one on screen and painted on time, looping as the video does, so
 * the film looks and moves exactly as it does elsewhere. The frames play as they download, as the video does. Resolves
 * null where the browser can decode neither stream (the still stays); if decoding fails later, the canvas clears to the
 * still.
 */
export async function playFrames(canvas: HTMLCanvasElement, c: Cut): Promise<FramePlayer | null> {
  const W = window as unknown as Codecs;
  if (!W.VideoDecoder || !W.EncodedVideoChunk) return null;
  const VD = W.VideoDecoder, Chunk = W.EncodedVideoChunk;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  try {
    // the first stream this browser decodes
    let found: { ix: FrameIndex; config: object; bin: string } | null = null;
    for (const s of STREAMS) {
      const r = await fetch(`${c.frames}${s}.json`);
      if (!r.ok) continue;
      const ix = (await r.json()) as FrameIndex;
      const config = { codec: ix.codec, codedWidth: c.w, codedHeight: c.h, ...(ix.description ? { description: Uint8Array.from(atob(ix.description), (ch) => ch.charCodeAt(0)) } : {}) };
      if ((await VD.isConfigSupported(config).catch(() => ({ supported: false }))).supported) { found = { ix, config, bin: `${c.frames}${s}.bin` }; break; }
    }
    if (!found) return null;
    const { ix, config } = found;
    const res = await fetch(found.bin);
    if (!res.ok) return null;
    const n = ix.sizes.length, step = 1e6 / ix.fps, keys = new Set(ix.keys);
    const offsets = ix.sizes.reduce<number[]>((o, s, i) => { o.push(i ? o[i - 1] + ix.sizes[i - 1] : 0); return o; }, []);
    const total = offsets[n - 1] + ix.sizes[n - 1];
    // the stream as it arrives: a frame is decoded once all of it is here
    const data = new Uint8Array(total);
    let loaded = 0;
    const ready: Decoded[] = [];
    let broken = false, fed = 0, raf = 0, on = false, started = false, t0 = 0, played = 0, retries = 0;
    const fail = () => { if (broken) return; stop(); ctx.clearRect(0, 0, canvas.width, canvas.height); };
    canvas.width = c.w; canvas.height = c.h;
    const firstKey = [...keys].sort((a, b) => a - b);
    const make = () => {
      const d = new VD({ output: (f) => { if (broken) f.close(); else { retries = 0; ready.push(f); } }, error: () => renew() });
      d.configure(config);
      return d;
    };
    let decoder = make();
    // the browser took the decoder back (Safari does with one left idle while the film is covered, sometimes without a
    // word): a new one, from the next keyframe, and the film goes on; a stream that keeps failing stops for good
    function renew() {
      if (broken) return;
      if (++retries > 3) return fail();
      try { decoder.close(); } catch { /* closed */ }
      ready.splice(0).forEach((f) => f.close());
      const at = fed % n, next = firstKey.find((k) => k >= at) ?? firstKey[0];
      fed += (next - at + n) % n;
      decoder = make();
    }
    if (res.body) {
      const reader = res.body.getReader();
      (async () => {
        for (;;) {
          const { done, value } = await reader.read();
          if (done || broken) break;
          data.set(value.subarray(0, total - loaded), loaded);
          loaded = Math.min(total, loaded + value.length);
        }
      })().catch(fail);
    } else {
      data.set(new Uint8Array(await res.arrayBuffer()).subarray(0, total));
      loaded = total;
    }
    // a few frames ahead of the one on screen, looping from the first frame (a keyframe) after the last
    const feed = () => {
      while (!broken && decoder.state === "configured" && ready.length + decoder.decodeQueueSize < 6) {
        const i = fed % n;
        if (offsets[i] + ix.sizes[i] > loaded) break;
        decoder.decode(new Chunk({ type: keys.has(i) ? "key" : "delta", timestamp: fed * step, duration: step, data: data.subarray(offsets[i], offsets[i] + ix.sizes[i]) }));
        fed++;
      }
    };
    const tick = (now: number) => {
      raf = 0;
      if (!on || broken) return;
      if (decoder.state === "closed") renew();
      feed();
      if (ready.length) {
        // the clock starts with the first frame on screen
        if (!started) { started = true; t0 = now - played; }
        const due = (now - t0) * 1000;
        let f: Decoded | null = null;
        while (ready.length && ready[0].timestamp <= due) { f?.close(); f = ready.shift()!; }
        if (f) {
          ctx.drawImage(f as unknown as CanvasImageSource, 0, 0, c.w, c.h);
          // far behind (the tab was away, the download or the device stalled): the film goes on from here instead of
          // racing to catch up
          if (due - f.timestamp > 250_000) t0 = now - f.timestamp / 1000;
          f.close();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const play = () => { if (on || broken) return; on = true; if (started) t0 = performance.now() - played; raf = requestAnimationFrame(tick); };
    const pause = () => { if (!on) return; on = false; if (started) played = performance.now() - t0; if (raf) cancelAnimationFrame(raf); raf = 0; };
    function stop() { pause(); broken = true; try { decoder.close(); } catch { /* closed */ } ready.splice(0).forEach((f) => f.close()); }
    play();
    return { play, pause, stop };
  } catch {
    return null;
  }
}

/** How long a <video> may take to start before we look at whether the browser is going to play it. */
const START_WAIT = 2000;

/**
 * Calls `refuse` when the browser won't autoplay the film: it turned play() down (iOS in Low Power Mode refuses every
 * <video>; the film then plays as its own frames on a canvas), or START_WAIT after the start the
 * video still hasn't moved though it has the data to play, or has stopped loading it. A video still downloading over a
 * slow connection isn't refused: it plays as soon as it can, as it always did. Returns the clean-up.
 */
export function watchStart(v: HTMLVideoElement, refuse: () => void): () => void {
  let t = 0;
  const check = () => {
    if (v.currentTime >= 0.05) return;
    if (v.readyState >= v.HAVE_FUTURE_DATA || v.networkState !== v.NETWORK_LOADING) refuse();
    else t = window.setTimeout(check, 1000);
  };
  t = window.setTimeout(check, START_WAIT);
  return () => clearTimeout(t);
}

/**
 * The film as a full-bleed background. The still paints first and the video starts under it, the still fading once the
 * film moves, so nothing flashes and no play button shows; the video itself is never hidden while it starts, because
 * Safari will not autoplay hidden video. It pauses when scrolled out of view, and stays a still for
 * reduced motion or data saver.
 */
export function HeroVideo({ reel = SEA_REEL, className, focus = { desk: "30% 55%", phone: "50% 50%" } }: {
  reel?: Reel;
  className?: string;
  focus?: Record<Shape, string>;
}) {
  const [shape, setShape] = useState<Shape | null>(null);
  const [still, setStill] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  // files that failed to play here; the other format is tried once, then the still stays
  const tried = useRef(new Set<string>());

  // the cut follows the screen's shape, and rotating the device swaps it
  useEffect(() => {
    const shapeQ = window.matchMedia(PORTRAIT);
    const motionQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const apply = () => {
      setShape(shapeQ.matches ? "phone" : "desk");
      setStill(motionQ.matches || saveData);
    };
    apply();
    shapeQ.addEventListener("change", apply);
    motionQ.addEventListener("change", apply);
    return () => {
      shapeQ.removeEventListener("change", apply);
      motionQ.removeEventListener("change", apply);
    };
  }, []);

  /** refused <video> (iOS in Low Power Mode): the film's own frames on a canvas */
  const [refused, setRefused] = useState(false);
  /** the file whose video has shown its first moving frame: the still over it fades */
  const [playingSrc, setPlayingSrc] = useState<string | null>(null);
  const playing = src !== null && playingSrc === src;
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<FramePlayer | null>(null);

  // choose the file for this cut
  useEffect(() => {
    if (!shape || still) return;
    let live = true;
    const load = () => { setSrc(null); setRefused(false); tried.current.clear(); pick(reel[shape]).then((u) => { if (live) setSrc(u); }); };
    load();
    return () => { live = false; };
  }, [shape, still, reel]);

  // play only while on screen; if the browser won't play it, the film's own frames
  useEffect(() => {
    const v = vid.current, el = box.current;
    if (!v || !el || !src || !shape) return;
    let gone = false;
    const refuse = () => { if (gone) return; gone = true; io.disconnect(); v.pause(); setRefused(true); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch((x: DOMException) => { if (x?.name === "NotAllowedError") refuse(); }); else v.pause(); }, { threshold: 0 });
    io.observe(el);
    const stop = watchStart(v, refuse);
    return () => { io.disconnect(); stop(); };
  }, [src, shape, reel]);

  // refused: the film's own frames on the canvas, while in view (where neither stream decodes, the still stays)
  useEffect(() => {
    const cv = canvas.current, el = box.current;
    if (!refused || !shape || !cv || !el) return;
    let live = true, io: IntersectionObserver | null = null;
    playFrames(cv, reel[shape]).then((pl) => {
      if (!live) { pl?.stop(); return; }
      if (!pl) return;
      player.current = pl;
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? pl.play() : pl.pause()), { threshold: 0 });
      io.observe(el);
    });
    return () => { live = false; io?.disconnect(); player.current?.stop(); player.current = null; };
  }, [refused, shape, reel]);

  const c = shape ? reel[shape] : reel.desk;
  return (
    <div ref={box} className={cx("overflow-hidden", className)} aria-hidden>
      {shape && !still && src && !refused && (
        <video ref={vid} key={src} src={src} muted loop playsInline autoPlay preload="auto" disablePictureInPicture
          onError={() => { if (!tried.current.has(src === c.h264 ? c.av1 : c.h264)) { tried.current.add(src); setSrc(src === c.h264 ? c.av1 : c.h264); } }}
          onPlaying={() => setPlayingSrc(src)}
          onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) setPlayingSrc(src); }}
          className="film-video absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: focus[shape] }} />
      )}
      {/* the still: painted with the page and lying over the video, so nothing the browser draws on a video that hasn't
          started (a phone's play button) is ever seen; it fades once the film moves (the owner, 22 December: "for a
          brief frame you can see a play button") */}
      <picture>
        <source media={PORTRAIT} srcSet={reel.phone.poster} />
        <img src={reel.desk.poster} alt="" fetchPriority="high" className={cx("pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500", playing ? "opacity-0" : "opacity-100")} style={{ objectPosition: shape ? focus[shape] : undefined }} />
      </picture>
      {shape && refused && <canvas ref={canvas} className="film-frames absolute inset-0 h-full w-full object-cover" style={{ objectPosition: focus[shape] }} />}
    </div>
  );
}

