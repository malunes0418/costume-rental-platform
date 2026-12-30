"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { BookedDaysNotice } from "@/components/snap/BookedDaysNotice";
import { DateTrio } from "@/components/snap/DateTrio";
import { MoneyRows } from "@/components/snap/PayPanel";
import { isWearable } from "@/components/snap/WearCalendar";
import { WearPicker } from "@/components/snap/WearPicker";
import { Button, buttonVariants } from "@/components/ui/button";
import type { CostumeDetailResponse } from "@/lib/costumes";
import { fulfillmentFeesForBookingMethods, resolveDeliveryBookingMethods } from "@/lib/fulfillment";
import { formatPeso } from "@/lib/money";
import { calculateCostumePrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { shortDay, tripFor, type IsoDay } from "@/lib/wearDate";

export type Quote = {
  days: number;
  rental: number;
  rentalLabel: string;
  /** Null when the courier's price depends on the address. */
  courier: number | null;
  deposit: number;
  total: number;
};

export function quoteFor(detail: CostumeDetailResponse, wearDays: number): Quote {
  const days = wearDays + 2;
  const { costume, effective_fulfillment: delivery } = detail;
  const rental = calculateCostumePrice(costume, days).subtotal;
  const quoted = delivery.vendor_settings_configured && delivery.delivery_provider !== "LALAMOVE";
  const courier = quoted
    ? fulfillmentFeesForBookingMethods(delivery, resolveDeliveryBookingMethods(delivery))
    : null;
  const deposit = Number(detail.deposit_due) || 0;
  return {
    days,
    rental,
    rentalLabel:
      costume.pricing_mode === "PACKAGE"
        ? `${days} days`
        : `${days} days at ${formatPeso(Number(costume.base_price_per_day) || 0)}`,
    courier,
    deposit,
    total: rental + (courier ?? 0) + deposit
  };
}

type BookingPanelProps = {
  detail: CostumeDetailResponse;
  wear: IsoDay;
  wearDays: number;
  takenDays: ReadonlySet<IsoDay>;
  onPick: (day: IsoDay) => void;
  onWearDays: (days: number) => void;
  /** Set when the booked days didn't load, so the calendar can't be trusted yet. */
  onRetryTaken?: () => Promise<unknown>;
  /** These exact days are already in the cart. */
  inCart: boolean;
  busy: boolean;
  onAdd: () => void;
  isOwn: boolean;
  error: string | null;
  footer?: ReactNode;
};

export function BookingPanel({
  detail,
  wear,
  wearDays,
  takenDays,
  onPick,
  onWearDays,
  onRetryTaken,
  inCart,
  busy,
  onAdd,
  isOwn,
  error,
  footer
}: BookingPanelProps) {
  const quote = quoteFor(detail, wearDays);
  const free = isWearable(wear, takenDays, wearDays);

  return (
    <aside
      id="book"
      aria-label="Rent this costume"
      className="grid w-full min-w-0 grid-cols-1 max-w-[460px] scroll-mt-20 gap-4 rounded-3xl bg-ink px-5 pb-6 pt-6 text-white max-lg:mx-auto max-lg:max-w-none sm:px-6 lg:sticky lg:top-5"
    >
      <p className="m-0 flex items-baseline gap-2">
        <span className="font-display text-[38px] leading-none">{formatPeso(quote.rental)}</span> for {quote.days} days
      </p>
      <div>
        <h2 className="m-0 mb-1 text-[21px]">When are you {detail.costume.name}?</h2>
        {onRetryTaken ? <BookedDaysNotice checked="when you add it" onRetry={onRetryTaken} onInk /> : null}
        <WearPicker
          wear={wear}
          wearDays={wearDays}
          takenDays={takenDays}
          onPick={onPick}
          onWearDays={onWearDays}
          onInk
        />
      </div>
      <DateTrio trip={tripFor(wear, wearDays)} wording="short" onInk />
      <MoneyRows
        rows={[
          { label: quote.rentalLabel, amount: quote.rental },
          {
            label: "Courier, there and back",
            amount: quote.courier,
            instead: "Worked out from your address"
          },
          ...(quote.deposit ? [{ label: "Deposit, back after you return it", amount: quote.deposit }] : [])
        ]}
        total={quote.total}
        totalLabel={quote.courier === null ? "Total before courier" : "Total"}
      />
      {isOwn ? (
        <Link
          href={`/vendor/inventory/${detail.costume.id}`}
          className={cn(buttonVariants({ size: "lg" }), "w-full")}
        >
          This one&apos;s yours. Edit it
        </Link>
      ) : inCart ? (
        <Link href="/cart" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
          It&apos;s in your cart. Go pay
        </Link>
      ) : (
        <Button data-testid="reserve-cta" size="lg" className="w-full" disabled={!free || busy} onClick={onAdd}>
          {free ? `Snap it up for ${shortDay(wear)}` : `Booked on ${shortDay(wear)}`}
        </Button>
      )}
      {error ? (
        // A phone says it in the bar at the top, which is always in view.
        <p role="alert" className="m-0 rounded-xl bg-white px-4 py-3 font-semibold text-danger max-lg:hidden">
          {error}
        </p>
      ) : null}
      <p className="m-0 text-center text-[15px] text-on-ink">
        The shop confirms before anything ships.
        {detail.checkout_method === "RECEIPT" ? " You pay this shop directly." : ""}
      </p>
      {footer}
    </aside>
  );
}
