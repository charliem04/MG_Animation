/**
 * ════════════════════════════════════════════════════════════════════
 *  THE WORK — every editable slot on the Signal one-pager.
 *
 *  The content itself lives in content/work.json, which Matt edits in
 *  Pages CMS (app.pagescms.org; the editor is defined in /.pages.yml at
 *  the repo root). Each save there is a commit, and Cloudflare rebuilds
 *  the site from it. This file only types that JSON, checks it, and
 *  turns Vimeo links into player URLs.
 *
 *  ── WHERE THE VIDEOS LIVE ───────────────────────────────────────────
 *  On Matt's Vimeo account. Each `vimeo` field takes the video's link
 *  exactly as Vimeo's Share button gives it:
 *    https://vimeo.com/123456789               (public)
 *    https://vimeo.com/123456789/abc123def4    (unlisted: keep the hash)
 *  Left empty, the card opens its still with a "coming soon" note.
 *  In Vimeo, set each video's embed privacy to allow this domain.
 *  Only the 12-second hero loop ships with the site, in public/work/.
 *
 *  ── IF THE BUILD FAILS HERE ─────────────────────────────────────────
 *  checkWork() below stops the build and names the entry when a save
 *  in the CMS leaves something the page can't show (no title, a bad
 *  runtime, a link that isn't Vimeo). Cloudflare then keeps the last
 *  good version live, so a typo never takes the site down.
 * ════════════════════════════════════════════════════════════════════
 */
import data from "./work.json";

export type Format = "4K" | "HD";

export type Project = {
  title: string;
  /** Type label under the title: "Logo sting", "Docu-style"… */
  label: string;
  /** 16:9 still from the piece itself, under public/work/. */
  thumb: string;
  /** Vimeo link (see above). */
  vimeo: string;
  /** Real runtime, m:ss. */
  runtime: string;
  /** When the video went on the site, YYYY-MM-DD. Search engines read it. */
  added: string;
  format: Format;
};

export type Category = {
  id: string;
  title: string;
  blurb: string;
  projects: Project[];
};

const VIMEO_LINK = /(?:vimeo\.com\/(?:video\/)?)?(\d{6,})(?:\/([a-f0-9]{6,}))?(?:\?h=([a-f0-9]+))?/i;

/**
 * Player URL for a Vimeo link, or "" if the link is empty or not one
 * we recognise. dnt=1 tells Vimeo not to track the viewer.
 */
export function vimeoEmbed(link: string, autoplay = true): string {
  const m = link.trim().match(VIMEO_LINK);
  if (!m) return "";
  const hash = m[2] || m[3];
  const q = new URLSearchParams({ autoplay: autoplay ? "1" : "0", dnt: "1", title: "0", byline: "0", portrait: "0", color: "ff4d1f" });
  if (hash) q.set("h", hash);
  return `https://player.vimeo.com/video/${m[1]}?${q}`;
}

function checkWork(d: typeof data) {
  const problems: string[] = [];
  const runtime = /^\d{1,2}:[0-5]\d$/;
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const dateOk = (v: string | undefined) => !!v && date.test(v) && !Number.isNaN(Date.parse(v));
  const vimeoOk = (v: string) => v === "" || (/vimeo\.com/i.test(v) && VIMEO_LINK.test(v));

  if (!runtime.test(d.showreel.runtime)) problems.push(`Showreel: runtime "${d.showreel.runtime}" should look like 0:59`);
  if (!dateOk(d.showreel.added)) problems.push(`Showreel: "Date added" is missing or not a date`);
  if (!vimeoOk(d.showreel.vimeo)) problems.push(`Showreel: "${d.showreel.vimeo}" is not a Vimeo link`);

  for (const c of d.categories) {
    if (!c.title.trim()) problems.push(`A section has no title`);
    for (const p of c.projects) {
      const where = `${c.title} → ${p.title || "(untitled)"}`;
      if (!p.title.trim()) problems.push(`${where}: no title`);
      if (!p.thumb) problems.push(`${where}: no thumbnail`);
      if (!runtime.test(p.runtime)) problems.push(`${where}: runtime "${p.runtime}" should look like 1:16`);
      if (!dateOk(p.added)) problems.push(`${where}: "Date added" is missing or not a date`);
      if (p.format !== "4K" && p.format !== "HD") problems.push(`${where}: format must be 4K or HD`);
      if (!vimeoOk(p.vimeo)) problems.push(`${where}: "${p.vimeo}" is not a Vimeo link`);
    }
  }
  if (problems.length) {
    throw new Error(`[work] content/work.json needs fixing:\n  - ${problems.join("\n  - ")}`);
  }
}
checkWork(data);

export const showreel = {
  ...data.showreel,
  /** Muted loop in the hero, shown until the HD cut is playing (and if
   *  it can't load). Small enough to start at once. */
  loop: "/work/reel-loop.mp4",
  /** The hero's HD cut: the reel from just past its title card to the
   *  end, silent, encoded from Matt's master. A phone gets the smaller
   *  one; its picture is never wider than the screen. Each comes in AV1
   *  (about 40% lighter, for browsers that decode it) and H.264. Hosted with the
   *  site rather than streamed from Vimeo, so the home page loads no
   *  third-party player, script or cookie. */
  hd: {
    phone: { av1: "/work/reel-hd-540-av1.mp4", h264: "/work/reel-hd-540.mp4" },
    desktop: { av1: "/work/reel-hd-1080-av1.mp4", h264: "/work/reel-hd-1080.mp4" },
  },
  /** The reel's title card (Matt, his name, "Showreel"): the thumbnail
   *  Google can show for the reel, and the still in the full-reel player
   *  while Vimeo loads. Not the hero's still: the hero starts past the
   *  card, so it keeps the text-free poster. */
  thumb: "/work/reel-thumb.jpg",
  /** The loop and the HD cut both start this many seconds into the reel,
   *  past its title card. Keeps the timecode honest. */
  loopOffset: 6,
};

export const ticker: string[] = data.ticker;

/** Section ids for anchors; derived from the title so the CMS never asks for one. */
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const categories: Category[] = data.categories.map((c) => ({
  ...c,
  id: slug(c.title),
  projects: c.projects as Project[],
}));
