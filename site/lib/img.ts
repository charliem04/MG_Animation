/**
 * srcset for a photo under /work/, over the WebP copies
 * scripts/images.mjs makes at build time (public/work/_r/). Keep
 * WIDTHS in step with that script.
 *
 * Anything else (an outside URL, an SVG) gets no srcset and loads as
 * it is.
 */
const WIDTHS = [400, 800, 1200];
const WORK_PHOTO = /^\/work\/([^/]+)\.(jpe?g|png|webp)$/i;

export function workSrcSet(path: string): string | undefined {
  const m = path.match(WORK_PHOTO);
  if (!m) return undefined;
  return WIDTHS.map((w) => `/work/_r/${m[1]}-${w}.webp ${w}w`).join(", ");
}

/** One mid-size copy, for CSS backgrounds that can't take a srcset. */
export function workCopy(path: string, width = 800): string {
  const m = path.match(WORK_PHOTO);
  return m ? `/work/_r/${m[1]}-${width}.webp` : path;
}
