"use client";

/**
 * The cut between pages: a channel change. The screen drops to
 * broadcast black with Matt's extruded MG mark in the middle, then the
 * same glowing orange scan line that reveals the sections sweeps up
 * from the bottom, uncovering the new page and scanning the mark away
 * as it passes. About 0.85s. Styles are .page-cut in app/globals.css.
 *
 * ── WHY IT REVEALS RATHER THAN COVERS ───────────────────────────────
 * This is a static export with client-side routing: the next page is
 * already there in well under a tenth of a second. Covering first and
 * uncovering once it arrived would add a deliberate delay to every
 * click. So the cover starts in place and sweeps away: the navigation
 * is never blocked and the new page is underneath the whole time.
 * ────────────────────────────────────────────────────────────────────
 *
 * It does not run on first load (the power-on has that moment, and an
 * overlay there would cost the Largest Contentful Paint), never under
 * prefers-reduced-motion, and it never takes a pointer event.
 */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { usePrefersReducedMotion } from "@/lib/reducedMotion";
import { BrandMark } from "@/components/signal/BrandMark";

export function PageTransition() {
  const pathname = usePathname();
  const still = usePrefersReducedMotion();
  /**
   * `run` counts navigations, so returning to a page replays the cut.
   * The last path is held rather than a "first mount" flag, because
   * React Strict Mode (on in `next dev`) runs effects twice on mount
   * and would spend such a flag; comparing paths only fires on an
   * actual change of route.
   */
  const [run, setRun] = useState(0);
  const seen = useRef(pathname);

  useEffect(() => {
    if (seen.current === pathname) return;
    seen.current = pathname;
    setRun((n) => n + 1);
  }, [pathname]);

  if (still || run === 0) return null;

  return (
    // The run number is the key, so every navigation remounts and
    // replays it from black.
    <div key={run} aria-hidden data-page-wipe className="page-cut">
      <div className="page-cut-cover">
        <BrandMark variant="extruded" className="page-cut-mark" />
      </div>
      <span className="page-cut-line" />
    </div>
  );
}
