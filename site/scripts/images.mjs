#!/usr/bin/env node
/**
 * ════════════════════════════════════════════════════════════════════
 *  SMALL COPIES OF EVERY PHOTO.
 *
 *  The stills and the headshot are uploaded through Pages CMS at full
 *  size (1280×720 thumbnails, a 960px headshot) and a phone shows them
 *  a few hundred pixels wide. PageSpeed counted ~515 KiB of the home
 *  page's weight as pixels nobody sees.
 *
 *  This makes WebP copies of each image in public/work/ at the widths
 *  in WIDTHS, into public/work/_r/<name>-<width>.webp. lib/img.ts turns
 *  an image path into a srcset over those copies, and the browser
 *  fetches the smallest one that is still sharp on its screen. The
 *  original stays as the <img> src, so nothing breaks if a copy is
 *  missing.
 *
 *  It runs before `next dev` and `next build`, so a photo Matt uploads
 *  in the CMS gets its copies on the next Cloudflare build without
 *  anyone doing anything. The copies are not committed (see
 *  .gitignore): they are rebuilt from the originals every time.
 *
 *  A copy is only rewritten when its original is newer, so a dev
 *  restart doesn't re-encode everything.
 * ════════════════════════════════════════════════════════════════════
 */
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const SRC = "public/work";
const OUT = join(SRC, "_r");

/** Keep in step with WIDTHS in lib/img.ts. */
const WIDTHS = [400, 800, 1200];
const RASTER = /\.(jpe?g|png|webp)$/i;

export async function makeImages() {
  if (!existsSync(SRC)) {
    console.error(`[images] ${SRC}/ is missing.`);
    return false;
  }
  mkdirSync(OUT, { recursive: true });

  const sources = readdirSync(SRC).filter((f) => RASTER.test(f) && statSync(join(SRC, f)).isFile());
  const wanted = new Set();
  let made = 0;

  for (const file of sources) {
    const src = join(SRC, file);
    const srcTime = statSync(src).mtimeMs;
    const { name } = parse(file);
    for (const w of WIDTHS) {
      const outName = `${name}-${w}.webp`;
      const out = join(OUT, outName);
      wanted.add(outName);
      if (existsSync(out) && statSync(out).mtimeMs >= srcTime) continue;
      try {
        // Never upscale: a 560px still asked for at 800 stays 560px.
        await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74 }).toFile(out);
        made++;
      } catch (e) {
        // A broken upload must not ship a page with a srcset pointing
        // at nothing. Stop the build and name the file.
        console.error(`[images] could not read ${src}: ${e.message}`);
        return false;
      }
    }
  }

  // Copies of photos that were deleted or renamed in the CMS.
  for (const f of readdirSync(OUT)) {
    if (!wanted.has(f)) rmSync(join(OUT, f));
  }

  console.log(`[images] ${sources.length} photos, ${made} copies written`);
  return true;
}

if (process.argv[1] && process.argv[1].endsWith("images.mjs")) {
  makeImages().then((ok) => process.exit(ok ? 0 : 1));
}
