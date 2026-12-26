"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { resolveApiAsset } from "@/lib/assets";
import { listCostumes, type Costume } from "@/lib/costumes";
import { categoryFilters } from "./constants";

const CARD_TONES = [
  "oklch(0.48 0.06 155)",
  "oklch(0.52 0.13 55)",
  "oklch(0.42 0.12 25)",
  "oklch(0.46 0.10 165)",
  "oklch(0.50 0.10 350)",
  "oklch(0.50 0.12 85)",
  "oklch(0.46 0.08 250)",
  "oklch(0.44 0.06 40)",
];

function primaryImage(costume: Costume) {
  const imgs = costume.CostumeImages || [];
  return imgs.find((image) => image.is_primary)?.image_url || imgs[0]?.image_url || "";
}

export function CategoryCards() {
  const [images, setImages] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      categoryFilters
        .filter((category) => category.value)
        .map((category) =>
          listCostumes({ category: category.value, pageSize: 1 }).then((result) => {
            const costume = result.data[0];
            return [category.value, costume ? primaryImage(costume) : ""] as const;
          })
        )
    )
      .then((entries) => {
        if (cancelled) return;
        const next: Record<string, string> = {};
        for (const [key, image] of entries) {
          if (image) next[key] = image;
        }
        setImages(next);
      })
      .catch(() => {
        if (!cancelled) setImages({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = categoryFilters.filter((category) => category.value && images[category.value]);

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-10 md:px-6">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">Shop Our Top Categories</h2>
      <div className="mt-5 flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible">
        {cards.map((category, index) => {
          const image = images[category.value];
          return (
            <Link
              key={category.value}
              href={`/?category=${encodeURIComponent(category.value)}#catalog`}
              className="relative h-52 w-32 shrink-0 overflow-hidden rounded-2xl md:aspect-[3/4] md:h-auto md:w-auto"
              style={{ background: CARD_TONES[index % CARD_TONES.length] }}
            >
              <span className="absolute inset-x-0 top-0 z-10 flex h-11 items-center justify-center px-2 text-center text-sm font-medium text-white">
                {category.label}
              </span>
              {image ? (
                <img
                  src={resolveApiAsset(image)}
                  alt=""
                  className="absolute inset-x-0 bottom-0 top-11 h-[calc(100%-2.75rem)] w-full object-cover object-top"
                />
              ) : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
