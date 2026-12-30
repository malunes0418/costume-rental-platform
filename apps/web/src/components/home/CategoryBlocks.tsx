import Link from "next/link";
import { resolveApiAsset } from "@/lib/assets";
import type { LineUpCostume } from "@/lib/costumes";
import { cn } from "@/lib/utils";
import { HERO_FIGURES } from "./LineUpHero";

const BLOCKS = [
  { value: "Superheroes", label: "Superheroes", className: "bg-brand-field-ink text-brand-cream" },
  { value: "Anime & Gaming", label: "Anime and games", className: "bg-brand-gold text-accent-foreground" },
  { value: "Horror & Halloween", label: "Halloween", className: "bg-brand-coral text-brand-cream" },
  { value: "Movies & TV", label: "Movies and TV", className: "bg-brand-gold text-accent-foreground" },
  { value: "Historical & Fantasy", label: "History and fantasy", className: "bg-brand-field-ink text-brand-cream" },
  { value: "Sci-Fi", label: "Sci-fi", className: "bg-brand-coral text-brand-cream" },
  { value: "Theatrical", label: "Stage", className: "bg-card text-foreground" },
  { value: "Other", label: "Everything else", className: "bg-brand-gold text-accent-foreground" },
] as const;

const categoryHref = (value: string) => `/?category=${encodeURIComponent(value)}`;

/** Wide-screen rows by number of blocks, so a row never ends with a gap or one stretched block. */
const ROWS: Record<number, number[]> = { 1: [1], 2: [2], 3: [3], 4: [4], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [4, 4] };
const SPANS: Record<number, string> = {
  1: "lg:col-span-12",
  2: "lg:col-span-6",
  3: "lg:col-span-4",
  4: "lg:col-span-3",
};

export function blockSpans(count: number): string[] {
  return (ROWS[count] ?? []).flatMap((size) => Array.from({ length: size }, () => SPANS[size]));
}

/** One figure per category, preferring costumes the hero is not already showing. */
export function pickCategoryFigures(costumes: LineUpCostume[], heroCount: number): Map<string, LineUpCostume> {
  const picked = new Map<string, LineUpCostume>();
  for (const costume of [...costumes.slice(heroCount), ...costumes.slice(0, heroCount)]) {
    if (costume.category && !picked.has(costume.category)) picked.set(costume.category, costume);
  }
  return picked;
}

export function CategoryBlocks({ costumes }: { costumes: LineUpCostume[] }) {
  const figures = pickCategoryFigures(costumes, HERO_FIGURES);
  // A colour block with nobody in it looks broken, so those categories become plain links.
  const empty = BLOCKS.filter((block) => !figures.has(block.value));
  const shown = BLOCKS.filter((block) => figures.has(block.value));
  const spans = blockSpans(shown.length);

  return (
    <section className="bg-brand-coral-soft">
      <div className="home-section">
        <h2 className="home-heading">Pick a world</h2>
        <ul className="mt-8 grid grid-cols-2 gap-3 empty:hidden sm:gap-4 lg:grid-cols-12">
          {shown.map((block, index) => {
            const figure = figures.get(block.value);
            if (!figure) return null;
            return (
              <li
                key={block.value}
                className={cn(
                  "overflow-hidden rounded-2xl",
                  // Two across on phones: an odd count starts with one full-width block.
                  shown.length % 2 === 1 && index === 0 && "col-span-2",
                  spans[index],
                  block.className
                )}
              >
                <Link href={categoryHref(block.value)} className="group relative block h-48 rounded-2xl sm:h-72">
                  <span className="relative z-10 block max-w-[10ch] p-4 font-display text-xl font-bold leading-[1.05] sm:p-5 sm:text-3xl">
                    {block.label}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveApiAsset(figure.cutout_url)}
                    alt=""
                    loading="lazy"
                    className="absolute right-[2%] top-[44%] h-[125%] w-auto max-w-none transition-transform duration-300 ease-out group-hover:-translate-y-2 motion-reduce:transition-none sm:top-[18%] sm:h-[150%]"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
        {empty.length > 0 ? (
          <ul className="mt-6 flex flex-wrap gap-x-7">
            {empty.map((block) => (
              <li key={block.value}>
                <Link
                  href={categoryHref(block.value)}
                  className="inline-block py-2 text-lg font-bold underline-offset-4 hover:underline"
                >
                  {block.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
