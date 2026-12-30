"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { ShopCheckout, type PaidShop } from "@/components/cart/ShopCheckout";
import { LoadFailure } from "@/components/feedback/LoadFailure";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { SnapHand } from "@/components/snap/art";
import { EmptyState } from "@/components/snap/EmptyState";
import { Stage } from "@/components/snap/Stage";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { countWord } from "@/lib/cart";
import { formatPeso } from "@/lib/money";
import { glideTo } from "@/lib/motion";
import { useCartPage } from "@/lib/useCartPage";

/** From the fingertips out to the far corner of the card. */
const CARD_SPARK = {
  "--spark-x": "calc(100% - 66px)",
  "--spark-y": "calc(100% - 158px)",
  "--spark-to": "clamp(1200px, 210vw, 2300px)",
  "--spark-trail": "0ms"
} as CSSProperties;

/** The receipt is in. The whole card is the spark, opening off the hand as it snaps. */
function PaidCard({ paid }: { paid: PaidShop }) {
  const card = useRef<HTMLDivElement>(null);
  const [inSight, setInSight] = useState(false);

  // The pay button can be a long way down, and this lands above it.
  useEffect(() => {
    let gone = false;
    const top = card.current?.getBoundingClientRect().top ?? 0;
    void glideTo(top < 0 ? window.scrollY + top - 20 : window.scrollY).then(() => {
      if (!gone) setInSight(true);
    });
    return () => {
      gone = true;
    };
  }, []);

  return (
    <div
      ref={card}
      role="status"
      data-testid="checkout-success"
      style={{ ...CARD_SPARK, animationPlayState: inSight ? "running" : "paused" }}
      className="spark-iris spark-iris-look relative overflow-hidden rounded-3xl bg-gold px-6 pb-7 pt-6"
    >
      <strong className="font-display block text-[34px] font-normal leading-none">Paid {formatPeso(paid.amount)}</strong>
      <p className="m-0 mt-2.5 max-w-[24em] pr-[92px]">
        {paid.shop} is checking your receipt and dates. It ships once they say yes.
      </p>
      <Link href="/reservations" className="text-link mt-1">
        See this rental
      </Link>
      <SnapHand
        style={{ animationPlayState: inSight ? "running" : "paused" }}
        className="absolute -bottom-14 right-3 h-[204px] origin-[15%_100%] animate-hand-snap [--wind-shift:-30px] [--wind:7deg]"
      />
    </div>
  );
}

export default function CartPage() {
  const { user, isLoading } = useAuth();
  const { page, refresh, retry } = useCartPage(user?.id);
  const [paid, setPaid] = useState<PaidShop[]>([]);

  if (!user && !isLoading) return <LoginFirst title="Log in to see your cart" next="/cart" />;

  const shops = page?.shops ?? [];
  const looks = shops.reduce((sum, shop) => sum + shop.items.length, 0);
  const title = !page
    ? "Your cart"
    : looks
      ? `${countWord(looks, "look", "looks")}, ${countWord(shops.length, "shop", "shops").toLowerCase()}`
      : paid.length
        ? "Paid. Nice."
        : "Nothing in here yet";
  const lead = !page
    ? undefined
    : looks
      ? shops.length > 1
        ? "You pay each shop on its own."
        : "The shop says yes before anything ships. If they can't, you get your money back."
      : paid.length
        ? "We'll message you when the shop says yes."
        : undefined;

  return (
    <>
      <Stage title={title} lead={lead} live />
      <main className="shell shell-narrow flex flex-1 flex-col gap-12 pt-5 max-lg:pb-0 lg:pb-16">
        {paid.map((shop, index) => (
          <PaidCard key={index} paid={shop} />
        ))}
        {!page ? (
          <div aria-busy="true" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px]">
            <Skeleton className="h-64 rounded-3xl" />
            <Skeleton className="h-64 rounded-3xl bg-ink-soft" />
          </div>
        ) : page.error ? (
          <LoadFailure message={page.error} onRetry={retry} />
        ) : looks === 0 ? (
          <EmptyState
            className="mb-10"
            title={paid.length ? "Who's next?" : "Who do you want to be?"}
            action={
              <Link href="/" className={buttonVariants()}>
                Find a costume
              </Link>
            }
          >
            Pick a day and see who&apos;s free.
          </EmptyState>
        ) : (
          shops.map((cart) => (
            <ShopCheckout
              key={cart.shopId}
              cart={cart}
              addresses={page.addresses}
              only={shops.length === 1}
              onChanged={refresh}
              onPaid={(shop) => setPaid((list) => [...list, shop])}
            />
          ))
        )}
      </main>
    </>
  );
}
