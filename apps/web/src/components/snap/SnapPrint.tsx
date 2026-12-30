import type { CSSProperties } from "react";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import type { Costume } from "@/lib/costumes";
import { mainPhoto } from "@/lib/photo";
import { cn } from "@/lib/utils";

type SnapPrintProps = {
  costume: Costume | null;
  /** The look before this one. It stays put until the spark has opened over it. */
  last: Costume | null;
  turn: number;
  className?: string;
};

/** The held-up print. On every snap a gold spark opens at the fingertips and the new look is behind it. */
export function SnapPrint({ costume, last, turn, className }: SnapPrintProps) {
  // Keyed by turn, so the photo on show is the same element the next one opens over.
  // With nobody to show, the frame goes back to empty.
  const looks = costume
    ? [...(turn > 0 ? [{ turn: turn - 1, look: last, under: true }] : []), { turn, look: costume, under: false }]
    : [];

  return (
    <div
      className={cn(
        "-rotate-3 rounded-[14px] bg-white",
        // Two names for one kick, so it plays again without remounting the photos.
        turn > 0 && (turn % 2 ? "animate-print-kick-odd" : "animate-print-kick-even"),
        className
      )}
    >
      <div className="relative isolate aspect-[4/5] overflow-hidden rounded-md bg-tile">
        {looks.map(({ turn: shownOn, look, under }) => (
          <div key={shownOn} aria-hidden={under || undefined} className="absolute inset-0">
            {!under && shownOn > 0 ? <span key="rim" className="spark-iris absolute inset-0 bg-gold" /> : null}
            <div key="look" className={cn("absolute inset-0", !under && shownOn > 0 && "spark-iris spark-iris-look")}>
              {look ? (
                <CostumePhoto
                  photo={mainPhoto(look)}
                  alt={`${look.name} costume`}
                  eager
                  className="h-full rounded-none"
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The new name, uncovered a word at a time. The spaces stay real so it reads and wraps as one line. */
export function NameIn({ children }: { children: string }) {
  return children.split(" ").map((word, index) => (
    <span key={index}>
      {index ? " " : ""}
      <span className="name-in" style={{ "--word": Math.min(index, 4) } as CSSProperties}>
        {word}
      </span>
    </span>
  ));
}
