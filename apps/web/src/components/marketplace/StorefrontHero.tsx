"use client";

import { useEffect, useState } from "react";
import { resolveApiAsset } from "@/lib/assets";
import { listCostumes, type Costume } from "@/lib/costumes";

function primaryImage(costume: Costume) {
  const imgs = costume.CostumeImages || [];
  return imgs.find((image) => image.is_primary)?.image_url || imgs[0]?.image_url || "";
}

export function StorefrontHero() {
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    listCostumes({ pageSize: 8 })
      .then((result) => {
        if (cancelled) return;
        setPhotos(result.data.map(primaryImage).filter(Boolean).slice(0, 3));
      })
      .catch(() => {
        if (!cancelled) setPhotos([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="store-hero">
      <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 py-10 md:grid-cols-[minmax(0,1fr)_minmax(16rem,28rem)] md:px-6 md:py-14">
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-[oklch(0.28_0.06_155)] md:text-5xl">
            Rent a costume
            <br />
            for the night.
          </h1>
          <p className="mt-4 max-w-[42ch] text-base leading-7 text-[oklch(0.32_0.03_155)]">
            Pick a size, check the dates, and book with the shop that owns the costume.
          </p>
          <a
            href="#catalog"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-[oklch(0.32_0.07_155)] px-6 text-sm font-medium text-[oklch(0.98_0.01_155)] hover:bg-[oklch(0.27_0.07_155)]"
          >
            Shop costumes
          </a>
        </div>

        <div className="relative mx-auto hidden h-[20rem] w-full max-w-lg md:block" aria-hidden="true">
          {photos[1] ? (
            <img
              src={resolveApiAsset(photos[1])}
              alt=""
              className="absolute left-2 top-10 h-48 w-36 rounded-2xl object-cover object-top shadow-sm"
            />
          ) : null}
          {photos[0] ? (
            <img
              src={resolveApiAsset(photos[0])}
              alt=""
              className="absolute left-1/2 top-0 h-60 w-44 -translate-x-1/2 rounded-2xl object-cover object-top shadow-md"
            />
          ) : null}
          {photos[2] ? (
            <img
              src={resolveApiAsset(photos[2])}
              alt=""
              className="absolute bottom-2 right-0 h-48 w-36 rounded-2xl object-cover object-top shadow-sm"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
