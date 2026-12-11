"use client";

/**
 * The things that follow the scroll, all in the nav bar:
 *
 *  · the thin orange progress bar along the bar's bottom edge, which
 *    fills left to right as you move down the page;
 *  · which section link is lit. The link for the section you're in
 *    gets aria-current="location" (styled in globals.css);
 *  · the needle, a short orange line that slides under the link you
 *    point at and settles back on the lit one (desktop only). After a
 *    click it goes straight to that link and holds there while the
 *    smooth scroll glides past the sections in between, so it doesn't
 *    stutter across every link on the way;
 *  · data-scrolled on the header once the page has moved, which turns
 *    the clear bar over the hero into a solid one.
 *
 * Both are read on scroll, once per frame at most, and written straight
 * to the DOM so the nav never re-renders. Lenis (SmoothScroll) moves
 * the real window scroll, so ordinary scroll events see its motion.
 *
 * "The section you're in" is the last one whose top has passed 40% of
 * the way down the screen, and the last section once the page is
 * scrolled to the bottom (Contact is too short to reach that line on
 * tall screens). On pages without the sections, no link is lit.
 */
import { useEffect, useRef } from "react";

export function NavScrollState() {
  const bar = useRef<HTMLSpanElement>(null);
  const needle = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.sg-nav-links a[href^="/#"]'));
    const targets = links
      .map((a) => ({ a, el: document.getElementById(a.getAttribute("href")!.slice(2)) }))
      .filter((t): t is { a: HTMLAnchorElement; el: HTMLElement } => !!t.el);

    let frame = 0;
    let current: HTMLAnchorElement | null = null;
    let hovered: HTMLAnchorElement | null = null;
    // The link just clicked, held until the scroll it started settles.
    let going: HTMLAnchorElement | null = null;
    let settle = 0;
    let giveUp = 0;
    const header = bar.current?.closest<HTMLElement>(".sg-navbar") ?? null;

    // Measured against the header, so it follows the links wherever
    // the bar lays them out. Hidden when no link is on show.
    const placeNeedle = () => {
      const n = needle.current;
      const a = hovered ?? going ?? current;
      if (!n || !header) return;
      if (!a || !a.offsetWidth) {
        n.style.opacity = "0";
        return;
      }
      const h = header.getBoundingClientRect();
      const r = a.getBoundingClientRect();
      const t = `translateX(${(r.left - h.left).toFixed(1)}px) scaleX(${r.width.toFixed(1)})`;
      if (n.style.transform === t && n.style.opacity === "1") return;
      // Coming out of hiding, it appears in place rather than sliding
      // in from wherever it was last.
      if (n.style.opacity !== "1") {
        n.style.transition = "none";
        n.style.transform = t;
        void n.offsetWidth;
        n.style.transition = "";
      }
      n.style.opacity = "1";
      n.style.transform = t;
    };
    const arrive = () => {
      clearTimeout(settle);
      clearTimeout(giveUp);
      going?.removeAttribute("data-going");
      going = null;
      placeNeedle();
    };
    const go = (e: Event) => {
      going?.removeAttribute("data-going");
      going = e.currentTarget as HTMLAnchorElement;
      going.setAttribute("data-going", "");
      clearTimeout(settle);
      clearTimeout(giveUp);
      // If the page doesn't move (already there), let go soon anyway.
      settle = window.setTimeout(arrive, 400);
      giveUp = window.setTimeout(arrive, 3000);
      placeNeedle();
    };
    const enter = (e: Event) => {
      hovered = e.currentTarget as HTMLAnchorElement;
      placeNeedle();
    };
    const leave = () => {
      hovered = null;
      placeNeedle();
    };
    links.forEach((a) => {
      a.addEventListener("pointerenter", enter);
      a.addEventListener("pointerleave", leave);
      a.addEventListener("click", go);
    });

    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      // Clear over the reel until it has scrolled away under the nav;
      // on pages without it, as soon as the page moves.
      const reel = document.querySelector(".sg-hf");
      const past = reel ? reel.getBoundingClientRect().bottom <= (header?.offsetHeight ?? 64) : y > 8;
      header?.toggleAttribute("data-scrolled", past);
      if (bar.current) {
        const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        bar.current.style.transform = `scaleX(${p})`;
      }

      let next: HTMLAnchorElement | null = null;
      if (targets.length) {
        const line = window.innerHeight * 0.4;
        for (const t of targets) if (t.el.getBoundingClientRect().top <= line) next = t.a;
        if (max > 0 && y >= max - 2) next = targets[targets.length - 1].a;
      }
      if (next !== current) {
        current?.removeAttribute("aria-current");
        next?.setAttribute("aria-current", "location");
        current = next;
      }
      if (going) {
        clearTimeout(settle);
        settle = window.setTimeout(arrive, 180);
      }
      placeNeedle();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Images, the form's sent panel and fonts change the page height.
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      clearTimeout(giveUp);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
      links.forEach((a) => {
        a.removeEventListener("pointerenter", enter);
        a.removeEventListener("pointerleave", leave);
        a.removeEventListener("click", go);
      });
      current?.removeAttribute("aria-current");
    };
  }, []);

  return (
    <>
      <span ref={needle} className="sg-needle" aria-hidden="true" />
      <span ref={bar} className="sg-progress" aria-hidden="true" />
    </>
  );
}
