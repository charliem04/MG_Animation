"use client";

/**
 * Hero, "Letterbox": a title card. The name runs the full width of the
 * column, the showreel plays below it in a broadcast monitor's bezel,
 * and what Matt does sits under the picture in orange, flush right,
 * with the sentence and the two buttons to its left.
 *
 *  · The name is set to exactly the column's width (fit, below), capped
 *    by the screen's height so it never crowds the reel.
 *  · On desktop the reel takes the height the screen has left, so it
 *    grows on a big monitor.
 *  · The reel is a muted loop with a CRT treatment (scanlines, a dark
 *    vignette, a band that rolls down the tube) and a running timecode.
 *    Clicking anywhere on it opens the full reel with sound.
 *  · Both title lines slide in, then glitch (an orange/blue twitch) as
 *    they settle and again every 3 to 5 seconds. Off under reduced
 *    motion and while the tab is hidden.
 *  · Orange camera-framing corners sit out in the margin round it all.
 *
 * The words come from content/hero.json, edited in Pages CMS.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { client } from "@/client.config";
import { showreel, vimeoEmbed } from "@/content/work";
import { hero } from "@/content/hero";
import { VideoLightbox, type LightboxItem } from "./VideoLightbox";

const pad = (n: number) => String(n).padStart(2, "0");

export function ReelHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const roleRef = useRef<HTMLParagraphElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState<LightboxItem | null>(null);
  const close = useCallback(() => setOpen(null), []);

  // Timecode follows the loop's currentTime, written straight to the
  // node so it never re-renders the hero 60 times a second.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const t = (videoRef.current?.currentTime ?? 0) + showreel.loopOffset;
      if (tcRef.current) {
        tcRef.current.textContent = `00:${pad(Math.floor(t / 60))}:${pad(Math.floor(t) % 60)}:${pad(Math.floor((t % 1) * 24))}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Fit: the name runs exactly the column's width (CSS caps it by the
  // screen's height). The name's and the copy row's heights go to CSS
  // so the reel takes only what is left of the first screen.
  useEffect(() => {
    const section = sectionRef.current;
    const name = nameRef.current;
    const role = roleRef.current;
    if (!section || !name || !role) return;
    let frame = 0;
    const fit = () => {
      frame = 0;
      name.style.setProperty("--fit", "100px");
      name.style.setProperty("--cap", "100000px");
      name.style.width = "max-content";
      const w = name.offsetWidth;
      name.style.width = "";
      name.style.removeProperty("--cap");
      const avail = section.querySelector<HTMLElement>(".sg-lb-shot")?.clientWidth ?? 0;
      if (w && avail) name.style.setProperty("--fit", `${((100 * avail) / w).toFixed(2)}px`);
      section.style.setProperty("--h1", `${name.getBoundingClientRect().height.toFixed(1)}px`);
      section.style.setProperty("--h2", `${role.getBoundingClientRect().height.toFixed(1)}px`);
      const below = section.querySelector<HTMLElement>(".sg-lb-below");
      if (below) section.style.setProperty("--hb", `${below.offsetHeight}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };
    fit();
    document.fonts?.ready.then(schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  // The glitch: as the titles settle, then every 3 to 5 seconds, the
  // role a beat after the name.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const titles: HTMLElement[] = [];
    if (nameRef.current) titles.push(nameRef.current);
    if (roleRef.current) titles.push(roleRef.current);
    const timers: number[] = [];
    const end = (e: AnimationEvent) => {
      if (e.animationName === "sg-lb-glitch") (e.currentTarget as HTMLElement).classList.remove("is-glitch");
    };
    titles.forEach((t) => t.addEventListener("animationend", end));
    const glitch = () => {
      if (document.hidden) return;
      titles.forEach((t, i) =>
        timers.push(
          window.setTimeout(() => {
            t.classList.remove("is-glitch");
            void t.offsetWidth;
            t.classList.add("is-glitch");
          }, i * 150),
        ),
      );
    };
    let next = 0;
    const loop = () => {
      glitch();
      next = window.setTimeout(loop, 3000 + Math.random() * 2000);
    };
    next = window.setTimeout(loop, 780);
    return () => {
      clearTimeout(next);
      timers.forEach(clearTimeout);
      titles.forEach((t) => t.removeEventListener("animationend", end));
    };
  }, []);

  // Pause the loop while the full reel plays over it.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (open) v.pause();
    else v.play().catch(() => {});
  }, [open]);

  return (
    <section ref={sectionRef} id="reel" className="section sg-lb" aria-labelledby="hero-name">
      <div className="sg-lb-shot">
        <span className="sg-lb-frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>

        <h1 ref={nameRef} id="hero-name" className="sg-lb-title sg-lb-name">
          <span className="sg-lb-in">{hero.name}</span>
        </h1>

        <button
          type="button"
          className="sg-lb-reel"
          aria-label={`Play the full showreel with sound, ${showreel.runtime}`}
          onClick={(e) =>
            setOpen({
              from: e.currentTarget,
              title: `${client.businessName} — Showreel`,
              label: showreel.year,
              src: vimeoEmbed(showreel.vimeo),
              poster: showreel.poster,
              runtime: showreel.runtime,
            })
          }
        >
          <video
            ref={videoRef}
            src={showreel.loop}
            poster={showreel.poster}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            tabIndex={-1}
          />
          <span className="sg-lb-crt" aria-hidden="true">
            <i />
          </span>
          <span className="sg-lb-tag sg-lb-tc" aria-hidden="true">
            <span className="sg-lb-tally" />
            <span ref={tcRef}>00:00:00:00</span>
          </span>
          <span className="sg-lb-tag sg-lb-chip" aria-hidden="true">
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 1l9 5-9 5z" fill="currentColor" />
            </svg>
            Play reel <span>{showreel.runtime}</span>
          </span>
        </button>

        <div className="sg-lb-below">
          <div className="sg-lb-copy">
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
          <p ref={roleRef} className="sg-lb-title sg-lb-role">
            <span className="sg-lb-in">{hero.line2}</span>
          </p>
        </div>
      </div>

      <VideoLightbox item={open} onClose={close} />
    </section>
  );
}
