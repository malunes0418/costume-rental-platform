"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CostumeCard, CostumeCardSkeleton } from "@/components/CostumeCard";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { BROWSE_ALL_HREF } from "@/lib/browseView";
import {
  listCostumeBrowseMeta,
  listCostumes,
  listLineUp,
  type Costume,
  type LineUpCostume,
} from "@/lib/costumes";
import { CategoryBlocks } from "./CategoryBlocks";
import { CostumeFinder } from "./CostumeFinder";
import { LineUpHero } from "./LineUpHero";
import { RentalSteps } from "./RentalSteps";

const NEWEST_COUNT = 8;

type Newest = { costumes: Costume[]; total: number };

export function HomeLanding({ savedIds }: { savedIds: Set<number> }) {
  const [lineUp, setLineUp] = useState<LineUpCostume[] | null>(null);
  const [sizes, setSizes] = useState<string[]>([]);
  const [newest, setNewest] = useState<Newest | null>(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // Without these two the page still works: a plain headline and "Any size".
    listLineUp()
      .then((costumes) => !cancelled && setLineUp(costumes))
      .catch(() => !cancelled && setLineUp([]));
    listCostumeBrowseMeta({})
      .then((meta) => !cancelled && setSizes(meta.sizes))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    listCostumes({ pageSize: NEWEST_COUNT })
      .then((result) => !cancelled && setNewest({ costumes: result.data, total: result.total }))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <main className="flex flex-1 flex-col">
      <LineUpHero costumes={lineUp} />
      <div className="-mt-px bg-brand-gold px-4 pb-8 pt-2 md:px-6">
        <CostumeFinder sizes={sizes} />
      </div>

      <section className="home-section">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 className="home-heading">New on SnapCos</h2>
          <Link
            href={BROWSE_ALL_HREF}
            className="py-2 font-bold text-primary underline-offset-4 hover:underline"
          >
            {newest && newest.total > NEWEST_COUNT ? `See all ${newest.total} costumes` : "See all costumes"}
          </Link>
        </div>
        {failed ? (
          <LoadFailure
            title="The costumes did not load"
            message="Check your connection and try again."
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        ) : (
          <div className="costume-grid costume-grid--home mt-14" aria-busy={newest === null}>
            {newest
              ? newest.costumes.map((costume) => (
                  <CostumeCard key={costume.id} costume={costume} savedIds={savedIds} />
                ))
              : Array.from({ length: NEWEST_COUNT }, (_, index) => <CostumeCardSkeleton key={index} />)}
          </div>
        )}
      </section>

      <CategoryBlocks costumes={lineUp ?? []} />
      <RentalSteps />
    </main>
  );
}
