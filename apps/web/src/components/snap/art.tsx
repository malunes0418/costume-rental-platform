import { type CSSProperties } from "react";

import { cn } from "@/lib/utils";

const HAND_PATH =
  "M9.1 426.4C4.0 419.8 -1.1 390.3 0.4 374.9C3.6 341.4 17.3 318.5 49.0 294.0C85.6 265.7 102.0 242.8 102.0 220.0C102.0 214.0 101.9 213.8 92.6 205.1C85.2 198.1 84.2 197.3 83.2 197.7C81.3 198.4 82.3 200.6 89.1 211.2C92.3 216.1 89.6 222.5 84.3 222.5C79.1 222.5 68.7 214.3 65.4 207.4C59.4 195.3 61.9 184.0 72.7 173.2C82.8 163.2 86.1 163.1 100.4 172.1C126.3 188.7 131.5 191.5 131.5 189.2C131.5 186.7 96.9 159.8 91.3 158.0C86.1 156.3 79.5 158.4 72.5 163.8C68.4 167.0 68.0 166.9 67.6 162.6C67.3 158.3 68.9 151.9 71.7 147.0C76.6 138.5 89.0 129.5 95.9 129.5C100.4 129.5 99.9 129.2 121.8 143.1C124.8 145.1 128.6 147.5 130.2 148.5C131.9 149.5 134.6 151.3 136.2 152.4C145.7 158.6 147.7 156.9 139.2 149.9C137.1 148.2 134.4 145.9 133.2 144.9C124.2 137.3 103.8 123.0 100.7 122.1C96.1 120.8 88.3 122.8 83.9 126.4C80.8 129.0 83.5 120.5 88.0 113.7C93.7 105.2 101.0 100.3 108.0 100.3C113.1 100.3 113.2 100.3 125.5 108.5C139.3 117.7 143.5 120.2 143.5 119.2C143.5 118.6 140.2 114.1 136.0 109.0C128.0 99.1 123.7 94.4 100.5 69.6C75.4 43.0 66.7 31.3 62.1 18.1C58.9 8.9 61.6 0.9 68.1 0.1C71.9 -0.3 73.1 0.7 87.6 15.6C95.1 23.3 107.4 35.6 115.0 42.9C166.8 92.9 193.6 121.8 208.5 143.5C222.7 164.3 222.2 181.9 206.4 214.2C188.5 251.2 158.8 287.6 127.8 310.7C113.3 321.5 105.7 326.3 77.2 342.1C53.5 355.3 35.1 370.9 29.2 382.7C28.5 384.1 26.9 386.8 25.8 388.8C22.5 394.1 18.7 402.4 17.0 407.8C16.1 410.5 14.9 414.3 14.3 416.2C13.7 418.2 12.9 421.0 12.5 422.5C11.6 426.2 10.3 427.8 9.1 426.4ZM206.0 126.6C199.3 118.6 189.9 108.0 177.4 94.4C174.1 90.9 171.5 87.7 171.4 87.4C170.7 79.3 178.9 57.7 187.4 45.1C201.0 25.1 223.1 14.5 231.7 24.0C235.4 28.1 234.7 32.1 228.9 39.8C210.9 63.8 205.3 88.6 209.4 126.0C210.0 131.0 209.7 131.1 206.0 126.6Z";

const SPARKLE_PATH =
  "M12 0C12.7 7.7 16.3 11.3 24 12C16.3 12.7 12.7 16.3 12 24C11.3 16.3 7.7 12.7 0 12C7.7 11.3 11.3 7.7 12 0Z";

type ArtProps = { className?: string; style?: CSSProperties };

/** The snapping hand from the SnapCos mark. Size it with a class; it fills with the text colour. */
export function SnapHand({ className, style, ...marks }: ArtProps & { "data-door-hand"?: string }) {
  return (
    <svg {...marks} viewBox="0 0 234 427" aria-hidden="true" className={cn("block shrink-0", className)} style={style}>
      <path fill="currentColor" fillRule="evenodd" d={HAND_PATH} />
    </svg>
  );
}

export function Sparkle({ className, style, outlined = false }: ArtProps & { outlined?: boolean }) {
  return (
    <svg
      viewBox="-1.5 -1.5 27 27"
      aria-hidden="true"
      className={cn("block shrink-0", className)}
      style={style}
    >
      <path
        d={SPARKLE_PATH}
        fill="currentColor"
        {...(outlined ? { stroke: "var(--ink)", strokeWidth: 1.6, strokeLinejoin: "round" as const } : null)}
      />
    </svg>
  );
}

/** The gold sparkle and the two white lines that fly off a finger snap. */
export function SnapRays({ className, style }: ArtProps) {
  return (
    <svg
      viewBox="0 0 150 110"
      aria-hidden="true"
      className={cn("block overflow-visible", className)}
      style={style}
    >
      <g transform="translate(47 4) scale(2.35)">
        <path d={SPARKLE_PATH} fill="var(--gold)" />
      </g>
      <g stroke="#fff" strokeWidth="7" strokeLinecap="round">
        <path d="M118 50L137 33" />
        <path d="M128 78L150 64" />
      </g>
    </svg>
  );
}

/** The curtain edge under every coloured header, with its gold trim. */
export function CurvedHem({ tone = "coral", className }: { tone?: "coral" | "ink"; className?: string }) {
  const fill = tone === "coral" ? "var(--coral)" : "var(--ink)";
  return (
    <svg
      viewBox="0 0 1280 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none -mt-0.5 block h-11 w-full sm:h-[72px]", className)}
    >
      <path fill="var(--gold)" d="M1280 22C1010 104 420 128 0 44V20H1280Z" />
      <path fill={fill} d="M0 0H1280V22C1000 88 430 106 0 44Z" />
    </svg>
  );
}

/** Hand-cut underline for the chosen tab. */
/** Always as wide as its word, never wider. */
export function Swoosh({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 12"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("block h-[9px] w-0 min-w-full", className)}
    >
      <path d="M0 2C28 12 70 13 100 0C72 8 30 8 0 2Z" fill="var(--coral)" stroke="var(--coral)" />
    </svg>
  );
}

/** The side curtain on the log in page. */
export function SideHem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none block", className)}
    >
      <path fill="var(--gold)" d="M0 0H22C104 210 128 580 44 1000H0Z" />
      <path fill="var(--coral)" d="M0 0H22C88 210 106 570 44 1000H0Z" />
    </svg>
  );
}
