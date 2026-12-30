import { resolveApiAsset } from "@/lib/assets";
import type { LineUpCostume } from "@/lib/costumes";
import { cn } from "@/lib/utils";

/** Slightly different heights, so the row reads as people and not as a fence. */
const HEIGHTS = ["94%", "88%", "97%", "91%", "100%", "90%", "95%"];
export const HERO_FIGURES = HEIGHTS.length;
/** Fewer than this looks like a mistake, so the hero drops to the headline alone. */
const MIN_FIGURES = 4;

export function LineUpHero({ costumes }: { costumes: LineUpCostume[] | null }) {
  const figures = costumes?.slice(0, HERO_FIGURES) ?? [];
  const showStage = costumes === null || figures.length >= MIN_FIGURES;

  return (
    <section className="line-up-hero bg-brand-coral text-brand-cream">
      <h1
        className={cn(
          "px-4 pt-8 text-center text-[clamp(2.75rem,9.6vw,9.5rem)] font-extrabold leading-[0.95] tracking-[-0.035em]",
          !showStage && "pb-12"
        )}
      >
        Snap into character
      </h1>
      {showStage ? (
        <div className="line-up-stage" aria-hidden="true">
          {figures.map((costume, index) => (
            // Decorative: every costume here is also a card with a link further down or in results.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={costume.id}
              src={resolveApiAsset(costume.cutout_url)}
              alt=""
              className="line-up-figure"
              style={{ height: HEIGHTS[index], animationDelay: `${index * 60}ms` }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
