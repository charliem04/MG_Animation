import Link from "next/link";
import { client } from "@/client.config";
import { auxRoutes, nav } from "@/lib/routes";
import { NavMenuButton } from "./NavMenuButton";
import { NavScrollState } from "./NavScrollState";

/**
 * Top bar ("Tuner"): the name as the wordmark with a steady orange
 * tally light, the light a camera shows when it is rolling (or the
 * logo, once client.logoPath is set), the in-page anchors and a Call
 * button that dials Matt's phone. Clear over the hero, a blurred bar
 * once you scroll.
 *
 * NavScrollState runs the scroll-driven parts: the thin orange
 * progress bar along the bottom edge, the link for the section on
 * screen, and the orange needle that slides under the link you point
 * at and settles on that section.
 *
 * On phones it's one slim row (name, Call now, Menu) and the anchors
 * fold into a panel the Menu button opens (NavMenuButton).
 */
export function SiteNav() {
  return (
    <header className="sg-navbar">
      <div className="section sg-nav">
        <Link href="/" className="sg-nav-mark">
          {/* No logo yet: logoPath is empty in client.config.ts, so the
              name is the wordmark. Setting it swaps in the image. */}
          {client.logoPath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="sg-nav-logo" src={client.logoPath} alt={client.businessName} />
          ) : (
            <>
              <span className="sg-nav-tally" aria-hidden="true" />
              {client.businessName}
            </>
          )}
        </Link>
        <div className="sg-nav-right">
          <nav id="site-menu" className="sg-nav-menu" aria-label="Sections">
            <ul className="sg-nav-links">
              {nav
                .filter((n) => n.live)
                .map((n) => (
                  <li key={n.href}>
                    <Link href={n.href}>{n.label}</Link>
                  </li>
                ))}
            </ul>
          </nav>
          <a
            href={`tel:${client.phoneHref}`}
            className="sg-nav-call"
            aria-label={`Call ${client.phone}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Call<span className="sg-nav-num"> {client.phone}</span>
          </a>
          <NavMenuButton controls="site-menu" />
        </div>
      </div>
      <NavScrollState />
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="section">
      <div className="sg-foot sg-label">
        <span>
          © {year} {client.legalName} ·{" "}
          <span style={{ whiteSpace: "nowrap" }}>
            Website by{" "}
            <a href="https://digitalhaptics.dev/" target="_blank" rel="noopener">
              Digital Haptics
            </a>
          </span>
        </span>
        <span>{client.copy.utilityBar}</span>
        <span style={{ display: "flex", gap: "var(--space-4)" }}>
          {auxRoutes
            .filter((r) => r.live)
            .map((r) => (
              <Link key={r.href} href={r.href}>
                {r.label}
              </Link>
            ))}
        </span>
      </div>
    </footer>
  );
}

/** The two channel filters the card hover split reads. Once per page. */
export function SplitFilters() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <filter id="sg-only-r">
        <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
      </filter>
      <filter id="sg-only-b">
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" />
      </filter>
    </svg>
  );
}
