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
 * The picture: the small muted loop shipped with the site paints at
 * once, and the full reel streams in HD from Vimeo's silent background
 * player on top of it. The HD layer only shows once it is playing past
 * the reel's opening title card (loopOffset), and each time it loops
 * it jumps back to that point, hidden for the moment the jump takes,
 * so the loop underneath covers it.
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
import { showreel, ticker, vimeoBackground, vimeoEmbed } from "@/content/work";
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
  const hdRef = useRef<HTMLIFrameElement>(null);
  // The HD stream's clock: its last reported time and when that came.
  const hdTime = useRef<{ s: number; at: number } | null>(null);
  const [hdOn, setHdOn] = useState(false);
  // The HD stream's address, set once the page has loaded (see below).
  const [hdSrc, setHdSrc] = useState<string | null>(null);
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
      const hd = hdTime.current;
      const t = hd ? hd.s + (performance.now() - hd.at) / 1000 : (videoRef.current?.currentTime ?? 0) + showreel.loopOffset;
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

  // The HD stream waits for the page's own load to finish, then for the
  // browser to be idle, so Vimeo's player (about 320 KB of script, then
  // the video itself) never competes with the hero's first paint, the
  // fonts or the app starting up. On a decent connection that is about
  // a second in, much as before; the local loop covers it meanwhile.
  useEffect(() => {
    let idle = 0;
    let timer = 0;
    const go = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      const start = () => setHdSrc(vimeoBackground(showreel.vimeo));
      if (w.requestIdleCallback) idle = w.requestIdleCallback(start, { timeout: 1500 });
      else timer = window.setTimeout(start, 300);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      const w = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idle) w.cancelIdleCallback?.(idle);
      clearTimeout(timer);
    };
  }, []);

  // The HD stream: talk to Vimeo's player over postMessage (no SDK).
  useEffect(() => {
    const frame = hdRef.current;
    if (!frame) return;
    const send = (method: string, value?: unknown) =>
      frame.contentWindow?.postMessage(JSON.stringify(value === undefined ? { method } : { method, value }), "https://player.vimeo.com");
    let seeking = false;
    // "ready" can fire before this listener exists, so subscribe on mount
    // and again when the frame finishes loading as well.
    const subscribe = () => send("addEventListener", "timeupdate");
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== "https://player.vimeo.com" || e.source !== frame.contentWindow) return;
      let msg: { event?: string; data?: { seconds?: number; duration?: number } };
      try {
        msg = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (msg.event === "ready") {
        subscribe();
        return;
      }
      // The player reports its clock as "playProgress" (older name) or
      // "timeupdate".
      if ((msg.event !== "playProgress" && msg.event !== "timeupdate") || typeof msg.data?.seconds !== "number") return;
      const s = msg.data.seconds;
      const end = msg.data.duration ?? Infinity;
      // At the title card (it looped), or a beat from the end (it's about
      // to): hide and skip to just past the card. Updates come about four
      // times a second, hence the margin.
      if (s < showreel.loopOffset - 0.05 || s > end - 0.4) {
        hdTime.current = null;
        setHdOn(false);
        if (!seeking) {
          seeking = true;
          send("setCurrentTime", showreel.loopOffset);
        }
        return;
      }
      seeking = false;
      hdTime.current = { s, at: performance.now() };
      setHdOn(true);
    };
    window.addEventListener("message", onMessage);
    frame.addEventListener("load", subscribe);
    subscribe();
    return () => {
      window.removeEventListener("message", onMessage);
      frame.removeEventListener("load", subscribe);
    };
  }, [hdSrc]);

  // Pause the picture while the full reel plays over it.
  useEffect(() => {
    const v = videoRef.current;
    const hd = hdRef.current?.contentWindow;
    const method = open ? "pause" : "play";
    hd?.postMessage(JSON.stringify({ method }), "https://player.vimeo.com");
    if (open) hdTime.current = null;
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
            {hdSrc && (
              <iframe
                ref={hdRef}
                className="sg-hf-hd"
                data-on={hdOn ? "" : undefined}
                src={hdSrc}
                title="Showreel"
                allow="autoplay; picture-in-picture"
                aria-hidden="true"
                tabIndex={-1}
              />
            )}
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
