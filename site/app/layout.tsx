import type { Metadata } from "next";
/*
 * The final system's four families, self-hosted via Fontsource so
 * font-src stays 'self' in scripts/csp.mjs. Only the weights it uses:
 *   Archivo (variable, width 62 to 125%): the name, supers, headings
 *   Inter Tight: everything you read
 *   Instrument Serif italic: roles
 *   Geist Mono: timecode and labels
 * Swap these AND the --font-* stacks in app/globals.css together;
 * scripts/fonts.mjs preloads Archivo (the hero name).
 */
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/inter-tight/latin-400.css";
import "@fontsource/inter-tight/latin-500.css";
import "@fontsource/inter-tight/latin-600.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/geist-mono/latin-400.css";
import "@fontsource/geist-mono/latin-500.css";
import "./globals.css";
import { client } from "@/client.config";
import { JsonLd } from "@/components/JsonLd";
import { CookieConsent } from "@/components/CookieConsent";
import { Analytics } from "@/components/Analytics";
import { InteractionTracking } from "@/components/InteractionTracking";
import { SmoothScroll } from "@/components/SmoothScroll";
import { PageTransition } from "@/components/PageTransition";
import { SiteNav, SiteFooter, SplitFilters } from "@/components/signal/SiteChrome";
import { SignalMotion } from "@/components/signal/SignalMotion";
import { DEPTH, FACE } from "@/components/signal/BrandMark";

// Site-level metadata. Individual pages override title/description via
// their own `metadata` export, built from lib/meta.ts.
export const metadata: Metadata = {
  metadataBase: new URL(client.siteUrl),
  title: client.metaTitle,
  description: client.metaDescription,
  alternates: { canonical: client.siteUrl },
  openGraph: {
    title: client.metaTitle,
    description: client.metaDescription,
    url: client.siteUrl,
    siteName: client.businessName,
    images: [{ url: client.ogImagePath, width: 1200, height: 630 }],
    type: "website",
  },
};

/**
 * Starts the power-on before the first frame is drawn. It runs in
 * <head>, ahead of the page, so the browser's very first paint is
 * already the black screen with the mark; started from React instead,
 * the finished page would flash up first.
 *
 * The power-on (styles in globals.css, under MOTION): Matt's extruded
 * MG mark unrolls big on black, both layers at once; an orange scan
 * line traces up it; the reel's frame opens behind it like a tube
 * warming up, and the mark flies up into the nav to become the nav
 * logo (the same white-and-orange mark). About 3.6s.
 *
 * Plays once per visit and never under reduced motion. Any wheel,
 * touch or key skips straight to the finished page. If this script
 * doesn't run, nothing is hidden: the page just shows.
 *
 * It also marks <html> with "js", which the phone menu uses to fold the
 * nav links away only when the Menu button can open them again.
 */
const POWER_ON = `(function(){var d=document.documentElement,seen=false;d.classList.add("js");try{seen=!!sessionStorage.getItem("sg-powered");sessionStorage.setItem("sg-powered","1")}catch(e){}if(seen||matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.classList.add("sg-boot");var t,ev=["wheel","touchstart","keydown","pointerdown"];function end(){clearTimeout(t);d.classList.remove("sg-boot");ev.forEach(function(e){removeEventListener(e,end,true)})}t=setTimeout(end,3800);ev.forEach(function(e){addEventListener(e,end,{capture:true,passive:true})})})();`;

/**
 * Aims the ident at the nav logo. It measures the logo just after the
 * first paint, when the layout is already done, rather than as the HTML
 * is parsed, which forced the browser to lay the page out early (about
 * 140ms on a slow phone). The ident is transparent for its first 300ms,
 * so the frame or two before the numbers land is never seen. The ident is drawn at the logo's own
 * spot and size; these say how far to push it to the middle of the
 * screen and how much to blow it up, and the animation brings it home.
 */
const AIM_IDENT = `(function(){if(!document.documentElement.classList.contains("sg-boot"))return;requestAnimationFrame(function(){setTimeout(aim,0)});function aim(){var l=document.querySelector(".sg-nav-logo"),m=document.getElementById("sg-ident");if(!l||!m)return;var r=l.getBoundingClientRect();if(!r.width)return;var W=innerWidth,H=innerHeight,b=Math.min(Math.max(150,W*.26),440),h=b*320/530,s=m.style;s.setProperty("--ix",r.left+"px");s.setProperty("--iy",r.top+"px");s.setProperty("--iw",r.width+"px");s.setProperty("--s",b/r.width);s.setProperty("--s0",b*1.1/r.width);s.setProperty("--dx",(W-b)/2-r.left+"px");s.setProperty("--dy",(H-h)/2-r.top+"px");s.setProperty("--dx0",(W-b*1.1)/2-r.left+"px");s.setProperty("--dy0",(H-h*1.1)/2-r.top+"px")}})();`;

/**
 * The chrome lives here, not on the home page — every route gets the
 * same Signal nav and footer, and a new page cannot ship without them.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: POWER_ON adds a class to <html> before
    // React loads, which React would otherwise report as a mismatch.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: POWER_ON }} />
      </head>
      <body>
        {/*
          Framer serializes an animation's starting state into the HTML,
          so every element waiting to be revealed ships as
          `style="opacity:0"` — 36 of them on the home page alone. With
          JavaScript running that is invisible for a few hundred
          milliseconds and then correct. With JavaScript off or failed,
          it is a permanently blank page on a site whose entire job is
          to be found and phoned.

          Crawlers execute JavaScript and are not the reason this is
          here. The reason is the visitor on hotel wifi whose bundle
          request times out, who currently sees nothing at all and has
          no way to know there was ever anything to see.

          This is deliberately a blunt attribute selector rather than a
          class the primitives opt into: the point is to catch every
          animated element, including any added later by someone who
          never reads this file.
        */}
        <noscript>
          {/*
            dangerouslySetInnerHTML, not a string child. <style> is a
            raw-text element: React would escape the selector's quotes
            to &quot;, and the CSS parser does not decode entities, so
            the rule silently never matches. The content is a literal
            in this file with nothing interpolated into it.

            style-src allows 'unsafe-inline' (scripts/csp.mjs:114), so
            this is not blocked when JavaScript is off.
          */}
          <style
            dangerouslySetInnerHTML={{
              __html: `[style*="opacity:0"]{opacity:1!important;transform:none!important}[data-mask-line]{transform:none!important}`,
            }}
          />
        </noscript>
        {/* Renders nothing; owns the wheel-momentum scrolling for every
            route. Mounted first so it is running before anything below
            can be scrolled to. */}
        <SmoothScroll />
        {/* Renders nothing until the first client-side navigation. */}
        <PageTransition />
        <SplitFilters />
        <div id="sg-screen">
          <SiteNav />
          <main>{children}</main>
          <SiteFooter />
        </div>
        {/* The power-on's ident (POWER_ON above). Hidden unless it plays. */}
        <div id="sg-ident" aria-hidden="true" suppressHydrationWarning>
          {/* The extruded mark, plus the scan line that traces up it,
              clipped to the mark's outline. */}
          <svg viewBox="0 0 530 320" focusable="false">
            <defs>
              <clipPath id="sg-ident-clip">
                <path d={DEPTH} />
                <path d={FACE} />
              </clipPath>
              <linearGradient id="sg-ident-scan-g" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff2ec" />
                <stop offset="0.06" stopColor="#ff8c64" />
                <stop offset="0.3" stopColor="#fd4d22" stopOpacity="0.75" />
                <stop offset="1" stopColor="#fd4d22" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="mark-depth" fill="var(--signal)" d={DEPTH} />
            <path className="mark-face" fill="#fff" d={FACE} />
            <g clipPath="url(#sg-ident-clip)">
              <rect className="sg-ident-scan" x="0" y="320" width="530" height="70" fill="url(#sg-ident-scan-g)" />
            </g>
          </svg>
        </div>
        <script dangerouslySetInnerHTML={{ __html: AIM_IDENT }} />
        <SignalMotion />
        <CookieConsent />
        <Analytics />
        <InteractionTracking />
        <JsonLd />
      </body>
    </html>
  );
}
