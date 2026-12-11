/**
 * Matt Guidry's MG monogram, drawn inline so CSS can colour and animate
 * it. Traced from the vector logo file Matt supplied (Dec 2026); the
 * same shapes are in public/brand/*.svg for use outside the page.
 *
 *  · `flat`: the face alone, in currentColor. The nav and small sizes.
 *  · `extruded`: the face over its drop-block, the arcade-title
 *    version. Face in --mark-face (default white), block in
 *    --mark-depth (default signal orange).
 *
 * Decorative by default (aria-hidden); pass a label when the mark is
 * the only thing naming the link or heading it sits in.
 */
export const FACE =
  "M429.87 66.31 L366.67 66.46 L379.56 126.58 L425.29 126.56 L449.93 164.5 L362.24 164.33 L339.66 41.15 L410.81 40.86 L380.57 0.32 L293.72 0.32 L265 49.06 L236.28 0.32 L149.43 0.32 L119.19 40.86 L190.34 41.15 L167.76 164.33 L80.07 164.5 L104.71 126.56 L150.45 126.58 L163.34 66.46 L100.13 66.31 L0.44 197.66 L31.9 252.32 L208.33 252.32 L225.37 65.42 L243.75 105.22 L237.25 252.32 L292.75 252.32 L286.25 105.22 L304.63 65.42 L321.67 252.32 L498.1 252.32 L529.56 197.66 Z";
export const DEPTH =
  "M429.15 67.76 L398.16 67.83 L409.17 41.07 L379.85 1.76 L294.54 1.76 L265 51.9 L235.46 1.76 L150.15 1.76 L120.83 41.07 L131.84 67.83 L100.85 67.76 L2.16 197.77 L31.9 252.32 L140.38 319.68 L234.7 319.68 L239.7 264.87 L250.16 319.68 L279.84 319.68 L290.3 264.87 L295.3 319.68 L389.62 319.68 L498.1 252.32 L527.84 197.77 Z";

type Props = {
  variant?: "flat" | "extruded";
  className?: string;
  label?: string;
};

export function BrandMark({ variant = "flat", className, label }: Props) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  if (variant === "flat") {
    return (
      <svg viewBox="0 0 530 253" className={className} focusable="false" {...a11y}>
        <path fill="currentColor" d={FACE} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 530 320" className={className} focusable="false" {...a11y}>
      <path className="mark-depth" fill="var(--mark-depth, var(--signal))" d={DEPTH} />
      <path className="mark-face" fill="var(--mark-face, #fff)" d={FACE} />
    </svg>
  );
}
