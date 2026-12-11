"use client";

/**
 * Hero, "Shrink": the showreel opens full bleed under a clear nav.
 * Scrolling pins it and pulls the frame in to a border, clipping its
 * corners to the logo's octagon, until it locks; then an orange
 * hairline traces the frame and a broadcast slate fades in below it,
 * and after a short hold the page scrolls on. Styles and the numbers
 * (border width, lock point) are in app/globals.css under "hero:
 * Shrink".
 *
 * Inside the frame sits the broadcast package: the name keyed in as a
 * super (REC chip with a running timecode, an orange bar, the
 * condensed name, the role in italic serif) and a news crawl of what
 * Matt makes. The crawl runs left to right nonstop and pauses on hover.
 * Clicking the picture opens the full reel with sound.
 *
 * The picture: a sharp still, then the small muted loop, paint at
 * once; after the page has loaded, the HD cut of the reel (encoded from
 * Matt's master, from just past its title card to the end, hosted with
 * the site) takes over where the loop is and fades in. Only the full
 * reel with sound, opened by clicking, comes from Vimeo.
 *
 * On phones the frame is tall, so instead of cropping the reel to fill
 * it, the whole 16:9 picture is letterboxed on broadcast black between
 * orange guide lines, the REC chip above it and the name as a lower
 * third over its bottom edge.
 *
 * On the first visit the power-on (app/layout.tsx) opens the frame and
 * the super keys in after the ident lands in the nav.
 *
 * This component writes --p (0 → 1 across the pinned run) on the
 * section. Under reduced motion the CSS pins nothing and shows the
 * reel already locked.
 *
 * The words come from content/hero.json and the crawl from the ticker
 * list in content/work.json, both edited in Pages CMS.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { client } from "@/client.config";
import { showreel, ticker, vimeoEmbed } from "@/content/work";
import { workCopy, workSrcSet } from "@/lib/img";
import { hero } from "@/content/hero";
import { VideoLightbox, type LightboxItem } from "./VideoLightbox";

const pad = (n: number) => String(n).padStart(2, "0");

/** One pass of the crawl: the list, repeated so a pass outruns wide screens. */
const PASS = [...ticker, ...ticker];

export function ReelHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hdRef = useRef<HTMLVideoElement>(null);
  const [hdOn, setHdOn] = useState(false);
  const hdOnRef = useRef(false);
  const tcRefs = useRef<HTMLElement[]>([]);
  const [open, setOpen] = useState<LightboxItem | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const tcRef = (i: number) => (el: HTMLElement | null) => {
    if (el) tcRefs.current[i] = el;
  };

  // Timecode follows the loop's currentTime, written straight to the
  // nodes so it never re-renders the hero 60 times a second.
  useEffect(() => {
    let raf = 0;
    let last = "";
    const tick = () => {
      const playing = hdOnRef.current ? hdRef.current : videoRef.current;
      const t = (playing?.currentTime ?? 0) + showreel.loopOffset;
      const tc = `00:${pad(Math.floor(t / 60))}:${pad(Math.floor(t) % 60)}:${pad(Math.floor((t % 1) * 24))}`;
      if (tc !== last) {
        last = tc;
        tcRefs.current.forEach((el) => (el.textContent = tc));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // The shrink: --p is how far through the pinned run the page is.
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const run = section.offsetHeight - stage.offsetHeight;
      const top = section.getBoundingClientRect().top;
      const p = run > 0 ? Math.min(1, Math.max(0, -top / run)) : 0;
      const r = Math.round(p * 1000) / 1000;
      if (r !== last) {
        last = r;
        section.style.setProperty("--p", String(r));
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // The HD cut waits for the page's own load to finish, then for the
  // browser to be idle, so it never competes with the hero's first
  // paint, the fonts or the app starting up. On a decent connection that
  // is about a second in; the small loop plays meanwhile. Once the HD cut
  // can play through, it picks up where the loop is (both start at the
  // same point in the reel), fades in over it, and the loop stops.
  useEffect(() => {
    const hd = hdRef.current;
    const loop = videoRef.current;
    if (!hd) return;
    let idle = 0;
    let timer = 0;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const onReady = () => {
      if (hdOnRef.current) return;
      if (loop && loop.currentTime < hd.duration) hd.currentTime = loop.currentTime;
      hd.play()
        .then(() => {
          hdOnRef.current = true;
          setHdOn(true);
          loop?.pause();
        })
        .catch(() => {});
    };
    const start = () => {
      const size = matchMedia("(max-width: 600px)").matches ? showreel.hd.phone : showreel.hd.desktop;
      hd.src = hd.canPlayType('video/mp4; codecs="av01.0.08M.08"') === "probably" ? size.av1 : size.h264;
      hd.addEventListener("canplaythrough", onReady, { once: true });
      hd.load();
    };
    const go = () => {
      if (w.requestIdleCallback) idle = w.requestIdleCallback(start, { timeout: 1500 });
      else timer = window.setTimeout(start, 300);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      hd.removeEventListener("canplaythrough", onReady);
      if (idle) w.cancelIdleCallback?.(idle);
      clearTimeout(timer);
    };
  }, []);

  // Pause the picture while the full reel plays over it.
  useEffect(() => {
    const v = hdOnRef.current ? hdRef.current : videoRef.current;
    if (!v) return;
    if (open) v.pause();
    else v.play().catch(() => {});
  }, [open]);

  return (
    <>
      <section ref={sectionRef} id="reel" className="sg-hf" aria-labelledby="hero-name">
        <div ref={stageRef} className="sg-hf-stage">
          <span className="sg-hf-edge" aria-hidden="true" />
          <div ref={frameRef} className="sg-hf-frame">
            {/* The still under the loop until it plays: a real image, so it
                can be sized to the screen and fetched first (a video's
                poster can be neither). The loop draws over it once its
                first frame is ready. */}
            <img
              className="sg-hf-poster"
              src={workCopy(showreel.poster, 1200)}
              srcSet={workSrcSet(showreel.poster)}
              sizes="100vw"
              alt=""
              aria-hidden="true"
              // The app router's React knows fetchPriority, and carries it
              // onto the preload it writes into the page's head.
              fetchPriority="high"
            />
            <video
              ref={videoRef}
              src={showreel.loop}
              autoPlay
              muted
              loop
              playsInline
              aria-hidden="true"
              tabIndex={-1}
            />
            {/* The HD cut; its source is set after the page has loaded. */}
            <video
              ref={hdRef}
              className="sg-hf-hd"
              data-on={hdOn ? "" : undefined}
              muted
              loop
              playsInline
              preload="none"
              aria-hidden="true"
              tabIndex={-1}
            />
            <button
              type="button"
              className="sg-hf-play"
              aria-label={`Play reel, ${showreel.runtime}, the full showreel with sound`}
              onClick={() =>
                setOpen({
                  from: frameRef.current,
                  title: `${client.businessName} — Showreel`,
                  label: showreel.year,
                  src: vimeoEmbed(showreel.vimeo),
                  poster: showreel.thumb,
                  runtime: showreel.runtime,
                })
              }
            >
              <span className="sg-hf-playchip" aria-hidden="true">
                <svg viewBox="0 0 12 12">
                  <path d="M2 1l9 5-9 5z" fill="currentColor" />
                </svg>
                Play reel <span>{showreel.runtime}</span>
              </span>
            </button>

            <div className="sg-hf-sup">
              <span className="sg-hf-chip" aria-hidden="true">
                REC <span ref={tcRef(0)}>00:00:00:00</span>
              </span>
              <span className="sg-hf-bar" aria-hidden="true" />
              <h1 id="hero-name" className="sg-hf-name">
                <span>{hero.name}</span>
              </h1>
              <p className="sg-hf-role">{hero.line2}</p>
            </div>

            <div className="sg-hf-crawl" aria-hidden="true">
              <b>Now</b>
              <div className="sg-hf-run">
                {[...PASS, ...PASS].map((w, i) => (
                  <span key={i}>{w}</span>
                ))}
              </div>
            </div>
            {/* The power-on's glare: white over the picture as the tube
                opens, fading as it settles. Only shown while it plays. */}
            <span className="sg-hf-flash" aria-hidden="true" />
          </div>

          <div className="sg-hf-slate" aria-hidden="true">
            <span>
              <i />
              <b>REC</b> <span ref={tcRef(1)}>00:00:00:00</span>
            </span>
            <span className="sg-hf-mid">
              Showreel {showreel.year} · {showreel.runtime}
            </span>
            <span>MG · Louisiana</span>
          </div>
        </div>
      </section>

      <div className="section sg-hf-copy">
        <p>{hero.intro}</p>
        <div className="sg-actions">
          <a className="sg-btn sg-btn-primary" href="#contact">
            {hero.primaryButton}
          </a>
          <a className="sg-btn sg-btn-ghost" href="#work">
            {hero.secondaryButton}
          </a>
        </div>
      </div>

      <VideoLightbox item={open} onClose={close} />
    </>
  );
}
