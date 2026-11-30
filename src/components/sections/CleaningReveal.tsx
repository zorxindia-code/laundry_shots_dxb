"use client";

import { ArrowUpDown, RotateCcw } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, useEffect, useRef } from "react";

import { transformationPair } from "@/config/transformation";
import { cn } from "@/lib/utils";

/**
 * Cursor-controlled cleaning reveal: one portrait frame, the stained shirt on
 * top of its clean counterpart (perfectly overlaid; see
 * src/config/transformation.ts). Everything above the reveal line is clean,
 * everything below still dirty.
 *
 * - Desktop: no click needed — the cursor (a small yellow ring) cleans as it
 *   moves down and reverses as it moves up. Leaving keeps the current state.
 * - Touch: drag the yellow handle, or tap anywhere to move the line there;
 *   the rest of the frame scrolls the page normally (no scroll trapping).
 * - Keyboard: the frame is a slider (arrows, Page Up/Down, Home/End).
 * - The clean layer sits underneath, fully opaque; the dirty layer on top is
 *   wiped away by a feathered gradient mask (no translucent band). One rAF loop
 *   eases toward the target and writes CSS variables — no React re-renders.
 *   Reduced motion: no easing.
 * - Both layers share one canvas (identical size, framing and silhouette), so
 *   they are positioned identically and only the fabric changes. The reveal
 *   stays disabled until both images have loaded and decoded, so the first
 *   movement never exposes a half-loaded layer.
 */

const { dirty, clean, frame } = transformationPair;
const FRAME_W = frame.right - frame.left;
const FRAME_H = frame.bottom - frame.top;
/** Frame aspect ratio (width / height) in pixels of the dirty canvas. */
const FRAME_ASPECT = (FRAME_W * dirty.width) / (FRAME_H * dirty.height);
/** Feathered edge, as a fraction of the frame height. */
const FEATHER = 0.018;
const EASE = 0.16;
/** Both layers request the same responsive width, so they decode at the same resolution. */
const SIZES = "(min-width: 1024px) 36vw, 92vw";
const pct = (v: number) => `${(v * 100).toFixed(4)}%`;

const dirtyStyle: CSSProperties = {
  left: pct((0 - frame.left) / FRAME_W),
  top: pct((0 - frame.top) / FRAME_H),
  width: pct(1 / FRAME_W),
};
const cleanStyle: CSSProperties = {
  left: pct((clean.align.x - frame.left) / FRAME_W),
  top: pct((clean.align.y - frame.top) / FRAME_H),
  width: pct(clean.align.scale / FRAME_W),
};

export function CleaningReveal({ className }: { className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const state = useRef({ target: 0, current: 0, ringX: 0, ringY: 0, ringTx: 0, ringTy: 0, raf: 0, reduce: false, announced: -1, ready: false, loaded: new Set<string>() });

  // Enable the reveal once both layers are loaded and decoded.
  const markLoaded = (img: HTMLImageElement | null) => {
    const s = state.current;
    const layer = img?.dataset.layer;
    if (!img || !layer || s.loaded.has(layer)) return;
    s.loaded.add(layer);
    (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).finally(() => {
      s.loaded.add(`${layer}:decoded`);
      const el = frameRef.current;
      if (s.ready || !el || !s.loaded.has("dirty:decoded") || !s.loaded.has("clean:decoded")) return;
      s.ready = true;
      el.dataset.ready = "true";
      el.removeAttribute("aria-disabled");
    });
  };

  // Render loop: ease the reveal (and the cursor ring) toward their targets.
  const schedule = () => {
    const s = state.current;
    if (s.raf) return;
    s.raf = requestAnimationFrame(function tick() {
      s.raf = 0;
      const el = frameRef.current;
      if (!el) return;
      const k = s.reduce ? 1 : EASE;
      s.current += (s.target - s.current) * k;
      if (Math.abs(s.target - s.current) < 0.0005) s.current = s.target;
      s.ringX += (s.ringTx - s.ringX) * (s.reduce ? 1 : 0.35);
      s.ringY += (s.ringTy - s.ringY) * (s.reduce ? 1 : 0.35);

      const p = s.current;
      // Mask position overshoots by the feather so 0 and 1 are fully dirty / fully clean.
      const reveal = p * (1 + 2 * FEATHER) - FEATHER;
      el.style.setProperty("--p", pct(p));
      el.style.setProperty("--reveal", pct(reveal));
      el.dataset.touched = p > 0.02 ? "true" : "false";
      el.dataset.complete = p > 0.985 ? "true" : "false";
      const value = Math.round(p * 100);
      if (value !== s.announced) {
        s.announced = value;
        el.setAttribute("aria-valuenow", String(value));
        el.setAttribute("aria-valuetext", value >= 99 ? "Fully clean" : `${value}% clean`);
      }
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${s.ringX}px, ${s.ringY}px, 0) translate(-50%, -50%)`;
      if (s.current !== s.target || Math.abs(s.ringTx - s.ringX) > 0.3 || Math.abs(s.ringTy - s.ringY) > 0.3) {
        s.raf = requestAnimationFrame(tick);
      }
    });
  };

  useEffect(() => {
    const s = state.current;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => (s.reduce = media.matches);
    sync();
    media.addEventListener("change", sync);
    // Images that finished loading before hydration don't fire onLoad.
    frameRef.current?.querySelectorAll<HTMLImageElement>("img[data-layer]").forEach((img) => {
      if (img.complete && img.naturalWidth > 0) markLoaded(img);
    });
    return () => {
      media.removeEventListener("change", sync);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const setTarget = (value: number) => {
    if (!state.current.ready) return;
    state.current.target = Math.min(1, Math.max(0, value));
    schedule();
  };
  const fromClientY = (clientY: number) => {
    const rect = frameRef.current!.getBoundingClientRect();
    return (clientY - rect.top) / rect.height;
  };

  /* Desktop / pen: hovering is enough. */
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const rect = frameRef.current!.getBoundingClientRect();
    const s = state.current;
    s.ringTx = event.clientX - rect.left;
    s.ringTy = event.clientY - rect.top;
    if (frameRef.current!.dataset.hover !== "true") {
      // First move after entering: start the ring at the pointer.
      s.ringX = s.ringTx;
      s.ringY = s.ringTy;
      frameRef.current!.dataset.hover = "true";
    }
    setTarget(fromClientY(event.clientY));
  };
  const onPointerLeave = () => {
    if (frameRef.current) frameRef.current.dataset.hover = "false";
  };

  /* Touch: tap anywhere to move the line (scrolling stays native). */
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.nativeEvent as globalThis.PointerEvent).pointerType === "mouse") return;
    if ((event.target as HTMLElement).closest("button")) return;
    setTarget(fromClientY(event.clientY));
  };

  /* Touch: drag the handle (this band alone captures the gesture). */
  const onHandleDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    frameRef.current!.dataset.dragging = "true";
  };
  const onHandleMove = (event: PointerEvent<HTMLSpanElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    setTarget(fromClientY(event.clientY));
  };
  const onHandleUp = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    frameRef.current!.dataset.dragging = "false";
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const t = state.current.target;
    const steps: Record<string, number> = {
      ArrowDown: t + 0.05,
      ArrowRight: t + 0.05,
      ArrowUp: t - 0.05,
      ArrowLeft: t - 0.05,
      PageDown: t + 0.2,
      PageUp: t - 0.2,
      Home: 0,
      End: 1,
    };
    if (event.key in steps) {
      event.preventDefault();
      setTarget(steps[event.key]);
    }
  };

  return (
    <div className={cn("group/wrap relative", className)} style={{ "--frame-aspect": FRAME_ASPECT } as CSSProperties}>
      <div
        ref={frameRef}
        role="slider"
        tabIndex={0}
        aria-label="Clean the shirt: move down to reveal the cleaned shirt"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-valuetext="0% clean"
        aria-disabled
        data-ready="false"
        data-touched="false"
        data-complete="false"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className="group/reveal relative isolate w-full touch-pan-y select-none overflow-hidden bg-[#0a1c68] outline-none [@media(hover:hover)]:data-[ready=true]:cursor-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-yellow"
        style={{ aspectRatio: String(FRAME_ASPECT), "--p": "0%", "--reveal": pct(-FEATHER) } as CSSProperties}
      >
        {/* Shared backdrop: identical behind both states, so only the shirt changes. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_42%,rgb(168_184_224/0.22),transparent_70%)]"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/20 to-transparent" />

        {/* Clean layer: always fully opaque underneath — no see-through band at the line.
            Hidden until both layers are ready, so the dirty state is always shown first. */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-0 group-data-[ready=true]/reveal:opacity-100"
        >
          <Image
            src={clean.src}
            width={clean.width}
            height={clean.height}
            alt=""
            data-layer="clean"
            onLoad={(event) => markLoaded(event.currentTarget)}
            sizes={SIZES}
            draggable={false}
            className="absolute h-auto max-w-none drop-shadow-[0_30px_40px_rgb(0_0_0/0.3)]"
            style={cleanStyle}
          />
        </div>

        {/* Dirty layer on top: wiped away above the reveal line (feathered edge) */}
        <div
          className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent_calc(var(--reveal)_-_1.8%),#000_calc(var(--reveal)_+_1.8%))]"
        >
          <Image
            src={dirty.src}
            width={dirty.width}
            height={dirty.height}
            alt={dirty.alt}
            data-layer="dirty"
            onLoad={(event) => markLoaded(event.currentTarget)}
            sizes={SIZES}
            draggable={false}
            className="absolute h-auto max-w-none drop-shadow-[0_30px_40px_rgb(0_0_0/0.3)]"
            style={dirtyStyle}
          />
        </div>

        {/* Reveal line (hidden until cleaning starts) */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-px bg-brand-yellow/90 opacity-0 transition-opacity duration-500 group-data-[touched=true]/reveal:opacity-100 group-data-[complete=true]/reveal:opacity-0"
          style={{ top: "var(--p)" }}
        />

        {/* Touch handle: a full-width band only this gesture captures */}
        <span
          aria-hidden
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          className="absolute inset-x-0 z-10 flex h-12 -translate-y-1/2 touch-none items-center justify-end pr-4 opacity-0 transition-opacity duration-500 group-data-[ready=false]/reveal:pointer-events-none group-data-[ready=true]/reveal:opacity-100 [@media(hover:hover)]:pointer-events-none"
          style={{ top: "clamp(1.5rem, var(--p), calc(100% - 1.5rem))" }}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-brand-yellow text-brand-navy shadow-[0_8px_20px_rgb(0_0_0/0.3)] transition-transform duration-300 group-data-[dragging=true]/reveal:scale-110 [@media(hover:hover)]:size-9">
            <ArrowUpDown className="size-4 motion-safe:animate-[nudge_2.4s_ease-in-out_infinite] group-data-[touched=true]/reveal:animate-none" strokeWidth={2} />
          </span>
        </span>

        {/* Custom cursor (pointer devices): a minimal yellow ring */}
        <span
          ref={ringRef}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-20 hidden size-10 rounded-full border border-brand-yellow opacity-0 transition-opacity duration-300 group-data-[ready=true]/reveal:group-data-[hover=true]/reveal:opacity-100 [@media(hover:hover)]:block"
        >
          <span className="absolute left-1/2 top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-yellow" />
        </span>

        {/* State labels */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-4 top-4 rounded-full bg-brand-navy/80 px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-brand-white backdrop-blur-sm transition-opacity duration-500 group-data-[complete=true]/reveal:opacity-0"
        >
          Before
        </span>
        <span
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 top-5 flex justify-center opacity-0 transition-opacity duration-700 group-data-[complete=true]/reveal:opacity-100"
        >
          <span className="flex items-center gap-2.5 rounded-full bg-brand-navy/85 px-4 py-2 text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-brand-white backdrop-blur-sm">
            <span aria-hidden className="size-1.5 rounded-full bg-brand-yellow" />
            <span className="hidden group-data-[complete=true]/reveal:inline">Transformation complete</span>
          </span>
        </span>
      </div>

      {/* Discreet reset (appears once cleaning has started) */}
      <button
        type="button"
        onClick={() => setTarget(0)}
        className="absolute -bottom-10 left-0 lg:left-auto lg:right-0 flex items-center gap-2 text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-brand-soft-blue opacity-0 transition-opacity duration-500 hover:text-brand-yellow focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-yellow group-has-[[data-touched=true]]/wrap:opacity-100"
      >
        <RotateCcw aria-hidden className="size-3.5" strokeWidth={1.75} />
        Reset
      </button>
    </div>
  );
}
