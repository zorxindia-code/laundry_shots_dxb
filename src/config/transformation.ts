import type { ImageAsset } from "@/types/assets";

/**
 * Image pair for the cursor-controlled cleaning reveal (The Shots Difference).
 *
 * A matched pair of the same short-sleeve shirt, before and after cleaning,
 * prepared as one registered set (public/images/transformation/):
 *
 * - Same canvas: both 1163 × 1163, the "after" photo resampled once onto the
 *   "before" photo's coordinates (uniform scale 0.955 + sub-pixel offset,
 *   found by feature matching and refined with ECC — rigid only, the fabric
 *   is never stretched). Collar, placket, pocket and hems agree to ~1–2 px.
 * - Same silhouette: both use one shared alpha mask keyed from the "before"
 *   photo's white backdrop, so the outline cannot shift during the reveal and
 *   the two studio backgrounds (white vs light grey) are gone — both sit on
 *   the frame's navy backdrop. Grey fringe in the "after" edge band was
 *   repainted from neighbouring fabric.
 * - WebP (q90, lossless alpha) to keep the fabric texture.
 *
 * To replace the pair: export both photos with identical dimensions and
 * framing (transparent background), point `dirty` / `clean` at them, keep
 * `clean.align` at `{ scale: 1, x: 0, y: 0 }`. No component changes needed.
 */
export interface TransformationPair {
  /** Shown first (fully dirty). Its canvas defines the coordinate system. */
  dirty: ImageAsset;
  clean: ImageAsset & {
    /** Placement of the clean image in dirty-canvas units: width = scale × dirty width; x/y = top-left offset (fractions of dirty width/height). */
    align: { scale: number; x: number; y: number };
  };
  /** Visible window of the frame, in dirty-canvas fractions (top < 0 adds headroom above the dirty image). */
  frame: { top: number; bottom: number; left: number; right: number };
  /** True once a genuinely matched photo pair is in use. */
  matched: boolean;
}

export const transformationPair: TransformationPair = {
  dirty: {
    src: "/images/transformation/shirt-before.webp",
    width: 1163,
    height: 1163,
    alt: "A stained short-sleeve shirt before cleaning",
  },
  clean: {
    src: "/images/transformation/shirt-after.webp",
    width: 1163,
    height: 1163,
    alt: "The same shirt after cleaning, fresh and white",
    align: { scale: 1, x: 0, y: 0 },
  },
  // A little headroom above the collar keeps it clear of the "Transformation complete" label.
  frame: { top: -0.07, bottom: 1, left: 0, right: 1 },
  matched: true,
};
