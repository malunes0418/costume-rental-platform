"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { BookingPanel, quoteFor } from "@/components/costume/BookingPanel";
import { CostumeAbout, CostumeFit } from "@/components/costume/CostumeFacts";
import { CostumeGallery } from "@/components/costume/CostumeGallery";
import { CostumeReviews } from "@/components/costume/CostumeReviews";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { CurvedHem } from "@/components/snap/art";
import { CostumeTile } from "@/components/snap/CostumeTile";
import { SaveButton } from "@/components/snap/SaveButton";
import { SparkLink } from "@/components/snap/SparkLink";
import { isWearable } from "@/components/snap/WearCalendar";
import { MAX_WEAR_DAYS } from "@/components/snap/WearPicker";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { addCostumeToCart } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/CartContext";
import { browseCategoryParam } from "@/lib/categories";
import {
  getBookedDays,
  getCostume,
  listCostumeReviews,
  listCostumes,
  type Costume,
  type CostumeDetailResponse,
  type Review
} from "@/lib/costumes";
import { useMessenger } from "@/lib/MessengerContext";
import { formatPeso } from "@/lib/money";
import { sortedPhotos } from "@/lib/photo";
import { shopName } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { addDays, isIsoDay, manilaToday, shortDay, wearDayFrom, wordyDay, type IsoDay } from "@/lib/wearDate";

/** How far ahead the calendar knows about bookings. */
const DAYS_AHEAD = 180;
const NONE: ReadonlySet<IsoDay> = new Set();

type Loaded = {
  id: number;
  detail: CostumeDetailResponse | null;
  error: string | null;
  notFound: boolean;
  taken: ReadonlySet<IsoDay>;
  /** The booked days didn't load, so `taken` is empty because we don't know. */
  takenFailed: boolean;
  reviews: Review[] | null;
  reviewsFailed: boolean;
};

const bookedDays = (id: number) => {
  const today = manilaToday();
  return getBookedDays(id, today, addDays(today, DAYS_AHEAD)).then(({ days }) => new Set(days));
};

function daysFrom(value: string | null) {
  const days = Number(value);
  return Number.isInteger(days) && days >= 1 && days <= MAX_WEAR_DAYS ? days : 1;
}

function useCostumePage(id: number) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);

  const refreshTaken = useCallback(async () => {
    const taken = await bookedDays(id).catch(() => null);
    // Without an answer, whatever the calendar said before still stands.
    if (taken) setLoaded((prev) => (prev?.id === id ? { ...prev, taken, takenFailed: false } : prev));
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getCostume(id),
      bookedDays(id).catch(() => null),
      listCostumeReviews(id).catch(() => null)
    ])
      .then(([detail, taken, reviews]) => {
        if (cancelled) return;
        setLoaded({
          id,
          detail,
          error: null,
          notFound: false,
          taken: taken ?? NONE,
          takenFailed: taken === null,
          reviews,
          reviewsFailed: reviews === null
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const notFound = error instanceof ApiError && /not found/i.test(error.message);
        setLoaded({
          id,
          detail: null,
          error: error instanceof ApiError ? error.message : "Check your connection and try again.",
          notFound,
          taken: NONE,
          takenFailed: false,
          reviews: null,
          reviewsFailed: false
        });
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  return {
    page: loaded?.id === id ? loaded : null,
    refreshTaken,
    retry: () => {
      setLoaded(null);
      setAttempt((count) => count + 1);
    }
  };
}

function useOthers(costume: Costume | undefined, wear: IsoDay) {
  const [others, setOthers] = useState<Costume[]>([]);
  const id = costume?.id;
  const category = browseCategoryParam(costume?.category) ?? undefined;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    listCostumes({ category, wearDate: wear, pageSize: 7 })
      .then((result) => {
        if (!cancelled) setOthers(result.data.filter((other) => other.id !== id).slice(0, 6));
      })
      .catch(() => {
        // Extra suggestions; the page stands without them.
      });
    return () => {
      cancelled = true;
    };
  }, [id, category, wear]);

  return others;
}

export default function CostumePage() {
  const id = Number(useParams<{ id: string }>().id);
  const router = useRouter();
  const params = useSearchParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { openThread } = useMessenger();
  const { triggerRefresh } = useCart();
  const { page, refreshTaken, retry } = useCostumePage(id);

  const [picked, setPicked] = useState<IsoDay | null>(null);
  const [wearDays, setWearDays] = useState(() => daysFrom(params.get("days")));
  /** Null leaves the calendar to open itself when there is a day to sort out. */
  const [calendar, setCalendar] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<{ wear: IsoDay; wearDays: number } | null>(null);
  /** Only until the button has opened, so coming back to the same day doesn't play it again. */
  const [justAdded, setJustAdded] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const messageHandled = useRef(false);

  const taken = page?.taken ?? NONE;
  const asked = params.get("wear");
  const wear = useMemo(() => {
    if (picked) return picked;
    const start = wearDayFrom(asked);
    if (isIsoDay(asked) && asked === start) return start;
    // Nobody chose a day yet, so open on the first one that works.
    for (let day = start, tries = 0; tries < DAYS_AHEAD; tries++, day = addDays(day, 1)) {
      if (isWearable(day, taken)) return day;
    }
    return start;
  }, [picked, asked, taken]);

  const costume = page?.detail?.costume;
  const others = useOthers(costume, wear);
  const ownerId = Number(costume?.owner_id);
  const isOwn = Boolean(user && ownerId === Number(user.id));
  const shop = shopName(costume);
  const here = `/costumes/${id}?wear=${wear}${wearDays > 1 ? `&days=${wearDays}` : ""}`;
  const inCart = added?.wear === wear && added.wearDays === wearDays;

  useEffect(() => {
    if (!isAuthLoading && user?.role === "ADMIN") router.replace("/admin/inventory");
  }, [user, isAuthLoading, router]);

  const messageShop = useCallback(async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`${here}&message=1`)}`);
      return;
    }
    try {
      await openThread({ as: "renter", vendor_user_id: ownerId, costume_id: id }, shop);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "The chat didn't open. Try again.");
    }
  }, [here, id, openThread, ownerId, router, shop, user]);

  // Coming back from the log in page after tapping "Ask the shop".
  useEffect(() => {
    if (messageHandled.current || !params.get("message") || isAuthLoading || !costume || !user || isOwn) return;
    messageHandled.current = true;
    void messageShop().finally(() => router.replace(here, { scroll: false }));
  }, [params, isAuthLoading, costume, user, isOwn, messageShop, router, here]);

  function pick(day: IsoDay) {
    setPicked(day);
    setCalendar(null);
    setBookingError(null);
    setJustAdded(false);
    if (!isWearable(day, taken, wearDays)) setWearDays(1);
  }

  function changeDays(days: number) {
    setWearDays(days);
    setBookingError(null);
    setJustAdded(false);
  }

  async function add() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(here)}`);
      return;
    }
    setBusy(true);
    setBookingError(null);
    // Stay on the day they tried, even if it turns out to be taken.
    setPicked(wear);
    try {
      await addCostumeToCart(id, wear, wearDays > 1 ? addDays(wear, wearDays - 1) : undefined);
      setAdded({ wear, wearDays });
      setJustAdded(true);
      triggerRefresh();
      toast(`${costume?.name} is in your cart for ${shortDay(wear)}.`, {
        action: { label: "Go to cart", onClick: () => router.push("/cart") }
      });
    } catch (error: unknown) {
      setBookingError(error instanceof ApiError ? error.message : "That didn't go through. Try again.");
      void refreshTaken();
    } finally {
      setBusy(false);
    }
  }

  if (user?.role === "ADMIN") {
    return (
      <p role="status" className="shell font-display py-16 text-3xl">
        Opening the team page
      </p>
    );
  }

  if (!page) {
    return (
      <div aria-busy="true">
        <div className="bg-coral pb-[66px] pt-4">
          <div className="shell shell-narrow">
            <span className="block h-[clamp(48px,7.6vw,96px)] w-2/3 animate-pulse rounded-3xl bg-coral-hover" />
            <span className="mt-4 block h-6 w-64 animate-pulse rounded-full bg-coral-hover" />
          </div>
        </div>
        <CurvedHem tone="coral" />
        <div className="shell shell-narrow relative -mt-28 flex gap-11 pb-16">
          <Skeleton className="h-[560px] flex-1 rounded-2xl" />
          <Skeleton className="hidden h-[640px] w-[420px] rounded-3xl bg-ink-soft lg:block" />
        </div>
      </div>
    );
  }

  if (!page.detail || !costume) {
    return (
      <main className="shell shell-narrow py-10">
        {page.notFound ? (
          <div className="grid justify-items-start gap-5">
            <h1 className="m-0 text-5xl">This costume has left the rack.</h1>
            <p className="m-0">The shop may have taken it down.</p>
            <Link href="/" className={buttonVariants()}>
              Find another
            </Link>
          </div>
        ) : (
          <LoadFailure message={page.error ?? ""} onRetry={retry} />
        )}
      </main>
    );
  }

  const quote = quoteFor(page.detail, wearDays);
  const free = isWearable(wear, taken, wearDays);
  const chosen = picked !== null || (isIsoDay(asked) && asked === wear);
  const picking = calendar ?? !(chosen && free && !page.takenFailed);
  const long = costume.name.length > 18;
  const barButton = cn(buttonVariants(), "min-h-[52px] shrink-0 px-5");

  return (
    <>
      {isOwn ? null : (
        <section
          aria-label="Book it"
          className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 bg-ink px-4 py-3 text-white lg:hidden"
        >
          <a href="#book" onClick={() => setCalendar(true)} className="min-w-0 flex-1 no-underline">
            <strong className="font-display block text-[22px] font-normal leading-tight">{formatPeso(quote.rental)}</strong>
            <span className="block truncate text-sm underline underline-offset-[3px]">
              {quote.days} days, wear it {shortDay(wear)}
            </span>
          </a>
          {inCart ? (
            <SparkLink
              href="/cart"
              before="Snap it up"
              fresh={justAdded}
              onOpened={() => setJustAdded(false)}
              className="shrink-0"
              linkClassName={barButton}
            >
              Go pay
            </SparkLink>
          ) : free ? (
            <Button className={barButton} disabled={busy} onClick={add}>
              Snap it up
            </Button>
          ) : (
            <a href="#book" onClick={() => setCalendar(true)} className={barButton}>
              Pick a day
            </a>
          )}
          {bookingError ? (
            <p role="alert" className="m-0 w-full rounded-xl bg-white px-4 py-2.5 font-semibold leading-snug text-danger">
              {bookingError}
            </p>
          ) : null}
        </section>
      )}
      <section aria-labelledby="costume-title" className="bg-coral">
        <div className="shell shell-narrow pb-[66px] pt-4">
          <h1
            id="costume-title"
            data-testid="costume-name"
            className={cn("m-0 break-words", long ? "text-[clamp(40px,6vw,76px)]" : "text-[clamp(48px,7.6vw,98px)]", "leading-[.92]")}
          >
            {costume.name}
          </h1>
          <p className="m-0 mt-3.5 text-[19px] font-medium">
            {costume.size ? `Size ${costume.size}, from ` : "From "}
            <Link href={`/vendors/${ownerId}`} className="font-bold">
              {shop}
            </Link>
          </p>
        </div>
      </section>
      <CurvedHem tone="coral" />

      <main className="shell shell-narrow pb-16">
        <div className="relative -mt-[100px] flex flex-col gap-8 lg:-mt-28 lg:flex-row lg:items-start lg:gap-11">
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-10">
            <CostumeGallery
              photos={sortedPhotos(costume)}
              name={costume.name}
              askForMore={
                isOwn ? null : (
                  <button type="button" onClick={messageShop} className="text-link border-0 bg-transparent p-0">
                    Ask the shop for more
                  </button>
                )
              }
              fit={<CostumeFit costume={costume} />}
              about={<CostumeAbout costume={costume} />}
            />
            {isOwn ? null : (
              <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
                <Button
                  variant="secondary"
                  className="max-w-full wrap-anywhere"
                  data-testid="message-vendor"
                  onClick={messageShop}
                >
                  Ask {shop}
                </Button>
                <SaveButton costumeId={id} name={costume.name} labelled />
              </div>
            )}
            <div className="max-lg:hidden">
              <CostumeReviews
                reviews={page.reviews}
                failed={page.reviewsFailed}
                avgRating={page.detail.avgRating}
                ratingCount={page.detail.ratingCount}
              />
            </div>
          </div>
          <div className="w-full lg:w-[min(38%,440px)] lg:shrink-0 lg:self-stretch">
            <BookingPanel
              detail={page.detail}
              wear={wear}
              wearDays={wearDays}
              takenDays={taken}
              picking={picking}
              onPicking={setCalendar}
              onPick={pick}
              onWearDays={changeDays}
              onRetryTaken={page.takenFailed ? refreshTaken : undefined}
              inCart={inCart}
              justAdded={justAdded}
              onOpened={() => setJustAdded(false)}
              busy={busy}
              onAdd={add}
              isOwn={isOwn}
              error={bookingError}
            />
          </div>
          <div className="lg:hidden">
            <CostumeReviews
              reviews={page.reviews}
              failed={page.reviewsFailed}
              avgRating={page.detail.avgRating}
              ratingCount={page.detail.ratingCount}
            />
          </div>
        </div>
        {others.length ? (
          <section className="pt-[52px]">
            <h2 className="m-0 mb-5 text-[34px]">Or be someone else on {wordyDay(wear)}</h2>
            <div className="rack">
              {others.map((other, index) => (
                <CostumeTile
                  key={other.id}
                  costume={other}
                  wearDate={wear}
                  // Six fill two or three columns, five fill the wide row.
                  className={index === 5 ? "min-[1100px]:hidden" : undefined}
                />
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}
