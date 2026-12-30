"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Fragment,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { HeroSnap } from "@/components/home/HeroSnap";
import { MoreFilters, countFilters, type ExtraFilters } from "@/components/home/MoreFilters";
import { SearchBar, type SearchChange } from "@/components/home/SearchBar";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { CurvedHem, SnapHand, Sparkle } from "@/components/snap/art";
import { CostumeTile, CostumeTileSkeleton } from "@/components/snap/CostumeTile";
import { EmptyState } from "@/components/snap/EmptyState";
import { Tabs } from "@/components/snap/Tabs";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { categoryFilters } from "@/lib/categories";
import type { CostumeListQuery } from "@/lib/costumes";
import { glideTo } from "@/lib/motion";
import { isBooked, layRack } from "@/lib/rack";
import { arrive, doorHand, throughSpark } from "@/lib/sparkDoor";
import { useBrowse, useBrowseMeta } from "@/lib/useBrowse";
import { useSnap } from "@/lib/useSnap";
import { cn } from "@/lib/utils";
import { wearDayFrom, wordyDay } from "@/lib/wearDate";

/** The wide "snap" tile sits here in the first batch. */
const WIDE_AFTER = 6;

/** How long the curtain in globals.css takes to lift. The first snap waits for it. */
const CURTAIN_MS = 750;
let curtainUp = false;

/** Only when the site was opened here, because that is when the screen starts out solid coral. */
function curtainLifts() {
  if (typeof window === "undefined") return true;
  if (curtainUp) return false;
  const [opened] = performance.getEntriesByType("navigation");
  return Boolean(opened) && new URL(opened.name).pathname === "/";
}

function toNumber(value: string) {
  const amount = Number(value);
  return value && Number.isFinite(amount) && amount >= 0 ? amount : undefined;
}

function SnapTile({ onSnap, href }: { onSnap: () => void; href: string }) {
  const router = useRouter();
  const inside = (
    <>
      <strong className="font-display max-w-[6em] sm:max-[1099px]:max-w-[9em] text-[32px] font-normal leading-none sm:text-[38px]">
        Can&apos;t decide? <span className="inline-block">Snap your fingers.</span>
      </strong>
      <span className="max-w-[13em] text-balance pb-6 pt-3">We&apos;ll pick one that&apos;s free that day.</span>
      <span className="mt-auto inline-flex min-h-[50px] items-center self-start rounded-full bg-coral px-7 text-lg font-bold text-ink">
        Snap
      </span>
      <Sparkle className="absolute right-[142px] top-[22px] size-[54px] text-gold" />
      <SnapHand
        {...doorHand}
        className="absolute -bottom-14 -right-0.5 h-[300px] origin-[15%_100%] text-white transition-[rotate,translate] duration-300 ease-(--ease-snap) group-hover:-translate-x-9 group-hover:rotate-[7deg] group-active:-rotate-3 group-active:duration-100 sm:h-[358px]"
      />
    </>
  );
  const look =
    "group relative flex-col items-stretch overflow-hidden rounded-xl sm:max-[1099px]:min-h-[340px] border-0 bg-ink p-7 text-left text-white no-underline";
  // Phones have no hero to snap back up to, so the tile opens the full-screen version.
  return (
    <div className="rack-wide deal grid" style={{ "--deal": WIDE_AFTER } as CSSProperties}>
      <button type="button" onClick={onSnap} className={`${look} hidden md:flex`}>
        {inside}
      </button>
      <Link
        href={href}
        onClick={(event) => throughSpark(event, "open", () => router.push(href))}
        className={`${look} flex md:hidden`}
      >
        {inside}
      </Link>
    </div>
  );
}

function Explore() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const results = useRef<HTMLDivElement>(null);
  const [lifting] = useState(curtainLifts);

  const get = (name: string) => params.get(name)?.trim() ?? "";
  const q = get("q");
  const category = get("category");
  const size = get("size");
  const booked = get("booked") === "1";
  const wear = wearDayFrom(params.get("wear"));
  const extra: ExtraFilters = {
    gender: get("gender"),
    theme: get("theme"),
    priceMin: get("priceMin"),
    priceMax: get("priceMax"),
    sort: get("sort")
  };

  const query = useMemo<CostumeListQuery>(
    () => ({
      q: q || undefined,
      category: category || undefined,
      size: size || undefined,
      gender: extra.gender || undefined,
      theme: extra.theme || undefined,
      priceMin: toNumber(extra.priceMin),
      priceMax: toNumber(extra.priceMax),
      sort: extra.sort === "price_asc" || extra.sort === "price_desc" ? extra.sort : undefined,
      wearDate: wear,
      includeBooked: booked || undefined
    }),
    [q, category, size, extra.gender, extra.theme, extra.priceMin, extra.priceMax, extra.sort, wear, booked]
  );
  const browse = useBrowse(query);
  const meta = useBrowseMeta({ q: query.q, category: query.category });
  const snap = useSnap({ category: query.category, size: query.size, wearDate: wear }, lifting ? CURTAIN_MS : 0);

  const update = useCallback(
    (changes: Record<string, string | undefined>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      const search = next.toString();
      router.replace(search ? `/?${search}` : "/", { scroll: false });
    },
    [params, router]
  );
  const search = useCallback((change: SearchChange) => update(change), [update]);

  useLayoutEffect(() => {
    curtainUp = true;
    arrive();
  }, []);

  useEffect(() => {
    if (!isAuthLoading && user?.role === "ADMIN") router.replace("/admin");
  }, [user, isAuthLoading, router]);

  if (user?.role === "ADMIN") {
    return (
      <p role="status" className="shell font-display py-16 text-3xl">
        Opening the team page
      </p>
    );
  }

  const snapHref = `/snap?${new URLSearchParams({ wear, ...(size ? { size } : {}), ...(category ? { category } : {}) })}`;
  const narrowed = Boolean(q || category || size || countFilters({ ...extra, sort: "" }));
  const day = wordyDay(wear);
  const count = browse.total;
  const free = `${count} ${count === 1 ? "costume" : "costumes"}`;
  const title = browse.isLoading
    ? `Checking who's free on ${day}`
    : browse.error && !browse.shown
      ? "Costumes"
      : booked
        ? `${free}, free or booked on ${day}`
        : `${free} ${count === 1 ? "is" : "are"} free on ${day}`;

  return (
    <>
      <HeroSnap
        costume={snap.costume}
        last={snap.last}
        wearDate={wear}
        turn={snap.turn}
        busy={snap.busy}
        winding={snap.winding}
        nobody={snap.nobody}
        failed={snap.failed}
        onSnap={snap.snap}
      />
      <section aria-label="Find a costume" className="relative z-[6] bg-coral px-4 pb-1 pt-1 md:hidden">
        <SearchBar q={q} wear={wear} size={size} sizes={meta.sizes} onChange={search} onFind={() => undefined} />
      </section>
      <div className="curtain pointer-events-none relative z-[5]">
        {lifting ? <span className="curtain-cloth absolute inset-x-0 -top-0.5 h-(--curtain-drop) origin-top bg-coral" /> : null}
        <div className={cn("relative", lifting && "curtain-hem")}>
          {/* Overlaps the cloth so no seam shows between them on the way up. */}
          {lifting ? <span className="absolute inset-x-0 bottom-[calc(100%-4px)] h-3 bg-coral" /> : null}
          <CurvedHem tone="coral" />
        </div>
      </div>

      <main className="shell shell-narrow pb-14 pt-0">
        <h1 className="sr-only">Rent a costume for the day you need it</h1>
        <div className="mx-auto hidden max-w-[1080px] md:-mt-10 md:block">
          <SearchBar
            q={q}
            wear={wear}
            size={size}
            sizes={meta.sizes}
            onChange={search}
            onFind={() => {
              const top = results.current?.getBoundingClientRect().top;
              if (top !== undefined) void glideTo(top + window.scrollY - 16);
            }}
          />
        </div>

        <Tabs
          label="Kinds of costume"
          options={categoryFilters}
          value={category}
          onChange={(value) => update({ category: value })}
          className="-mx-4 scroll-px-4 px-4 pt-3 sm:-mx-10 sm:scroll-px-10 sm:px-10 md:pt-8"
        />

        <div ref={results} className="flex scroll-mt-4 flex-wrap items-center justify-between gap-x-6 gap-y-1 pb-5 pt-4 md:pt-6">
          <h2 aria-live="polite" className="m-0 text-[clamp(26px,3.2vw,40px)] leading-[1.05]">
            {title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-6">
            <MoreFilters value={extra} meta={meta} onApply={(value) => update(value)} />
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-semibold">
              <input
                type="checkbox"
                checked={booked}
                onChange={(event) => update({ booked: event.target.checked ? "1" : undefined })}
                className="size-[22px] accent-ink"
              />
              Show booked ones too
            </label>
          </div>
        </div>

        {browse.isLoading ? (
          <div className="rack" aria-busy="true">
            {Array.from({ length: 11 }, (_, index) => (
              <CostumeTileSkeleton key={index} big={index === 0} />
            ))}
          </div>
        ) : browse.error && !browse.shown ? (
          <LoadFailure message={browse.error} onRetry={browse.retry} />
        ) : browse.total === 0 ? (
          <EmptyState
            title={q ? "Nobody by that name is free" : narrowed ? "Nothing like that is free" : "Everything is out that day"}
            action={
              <>
                {narrowed ? (
                  <Button onClick={() => router.replace(`/?wear=${wear}`, { scroll: false })}>
                    {q ? "Clear the search" : "Clear the filters"}
                  </Button>
                ) : null}
                {booked ? null : (
                  <Button variant={narrowed ? "paper" : "default"} onClick={() => update({ booked: "1" })}>
                    Show booked ones
                  </Button>
                )}
              </>
            }
          >
            {narrowed ? `Try another day, or see what else is free on ${day}.` : "Try the day before or after."}
          </EmptyState>
        ) : (
          <>
            <div className="rack">
              {browse.batches.map((batch, batchIndex) => {
                const first = batchIndex === 0;
                const wide = first && batch.length >= WIDE_AFTER;
                return layRack(batch, { wideTiles: wide ? 1 : 0, maxBig: first ? 3 : 2 }).map(
                  ({ costume, big }, index) => (
                    <Fragment key={costume.id}>
                      {wide && index === WIDE_AFTER ? (
                        <SnapTile
                          href={snapHref}
                          onSnap={() => {
                            // Get there first, or the snap lands where nobody can see it.
                            void glideTo(0).then(snap.snap);
                          }}
                        />
                      ) : null}
                      <CostumeTile
                        costume={costume}
                        wearDate={wear}
                        big={big}
                        booked={isBooked(costume)}
                        eager={first && index < 4}
                        deal={index}
                      />
                    </Fragment>
                  )
                );
              })}
            </div>
            {browse.error ? (
              <p role="alert" className="mt-8">
                {browse.error}{" "}
                <button type="button" onClick={browse.retry} className="text-link border-0 bg-transparent p-0">
                  Try again
                </button>
              </p>
            ) : browse.shown < browse.total ? (
              <div className="mt-9 flex justify-center">
                <Button variant="ink" size="lg" disabled={browse.isLoadingMore} onClick={browse.showMore}>
                  {browse.isLoadingMore ? "Fetching more" : "Show more"}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-coral" />}>
      <Explore />
    </Suspense>
  );
}
