/**
 * Puts the site's stylesheet inside each page instead of making the
 * browser fetch it before it can draw anything.
 *
 * Next writes one <link rel="stylesheet"> per page. On a slow phone that
 * is a whole extra round trip before the first paint, and the fonts it
 * names can't be found until it arrives. The CSS is small (about 11 KB
 * compressed), so this copies it into a <style> in the page.
 *
 * The <link> stays, switched to media="print" so it no longer holds up
 * the paint: React looks for it by its href when the app starts, and
 * if it were missing it would add it again and wait for it. Nothing
 * else about the page changes, and the policy already allows inline
 * styles (style-src 'unsafe-inline' in scripts/csp.mjs).
 *
 * Runs after `next build`, on the static export in out/.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const LINK = /<link rel="stylesheet" href="(\/_next\/static\/css\/[a-z0-9]+\.css)" data-precedence="next"\/>/g;

const pages = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (f !== "_next") walk(p);
    } else if (f.endsWith(".html")) pages.push(p);
  }
};
walk(OUT);

const cache = new Map();
let done = 0;
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  let n = 0;
  const next = html.replace(LINK, (tag, href) => {
    if (!cache.has(href)) {
      const css = readFileSync(join(OUT, href), "utf8");
      if (css.includes("</style")) throw new Error(`[inline-css] ${href} contains "</style"; refusing to inline it`);
      cache.set(href, css);
    }
    n++;
    return `<style>${cache.get(href)}</style>${tag.replace('rel="stylesheet"', 'rel="stylesheet" media="print"')}`;
  });
  if (n) {
    writeFileSync(page, next);
    done++;
  }
}

const kb = [...cache.values()].reduce((t, c) => t + c.length, 0) / 1024;
console.log(`[inline-css] inlined ${cache.size} stylesheet (${kb.toFixed(0)} KB) into ${done} of ${pages.length} pages`);
