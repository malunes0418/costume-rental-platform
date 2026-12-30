"use client";

import Link from "next/link";
import { useRef } from "react";

import { BookedDaysNotice } from "@/components/snap/BookedDaysNotice";
import { DateTrio } from "@/components/snap/DateTrio";
import { MoneyRows } from "@/components/snap/PayPanel";
import { SparkLink } from "@/components/snap/SparkLink";
import { WearCalendar, isWearable } from "@/components/snap/WearCalendar";
import { WearDays } from "@/components/snap/WearPicker";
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
  /** The calendar is open. Shut, the panel shows the three dates and what they cost. */
  picking: boolean;
  onPicking: (open: boolean) => void;
  onPick: (day: IsoDay) => void;
  onWearDays: (days: number) => void;
  /** Set when the booked days didn't load, so the calendar can't be trusted yet. */
  onRetryTaken?: () => Promise<unknown>;
  /** These exact days are already in the cart. */
  inCart: boolean;
  /** They went in a moment ago, so the button opens into the way to pay. */
  justAdded: boolean;
  onOpened: () => void;
  busy: boolean;
  onAdd: () => void;
  isOwn: boolean;
  error: string | null;
};

export function BookingPanel({
  detail,
  wear,
  wearDays,
  takenDays,
  picking,
  onPicking,
  onPick,
  onWearDays,
  onRetryTaken,
  inCart,
  justAdded,
  onOpened,
  busy,
  onAdd,
  isOwn,
  error
}: BookingPanelProps) {
  const quote = quoteFor(detail, wearDays);
  const free = isWearable(wear, takenDays, wearDays);
  const toggle = useRef<HTMLButtonElement>(null);

  function pick(day: IsoDay) {
    onPick(day);
    // The calendar shuts on the answer, so the keyboard needs somewhere to stand.
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <aside
      id="book"
      aria-label="Rent this costume"
      className="grid w-full min-w-0 max-w-[460px] scroll-mt-24 grid-cols-1 gap-4 rounded-3xl bg-ink px-5 py-6 text-white max-lg:mx-auto max-lg:max-w-none sm:px-6 md:max-lg:grid-cols-2 md:max-lg:gap-x-10 lg:sticky lg:top-5"
    >
      <div className="grid min-w-0 grid-cols-1 content-start gap-3">
        <p className="m-0 flex items-baseline gap-2">
          <span className="font-display text-[38px] leading-none">{formatPeso(quote.rental)}</span> for {quote.days} days
        </p>
        <div className="flex items-start justify-between gap-4">
          <h2 className="m-0 min-w-0 self-center text-[21px]">When are you {detail.costume.name}?</h2>
          <button
            ref={toggle}
            type="button"
            aria-expanded={picking}
            aria-label={picking ? "Close the calendar" : "Change the day"}
            onClick={() => onPicking(!picking)}
            className="text-link shrink-0"
          >
            {picking ? "Close" : "Change"}
          </button>
        </div>
        {picking ? (
          <div>
            {onRetryTaken ? <BookedDaysNotice checked="when you add it" onRetry={onRetryTaken} onInk /> : null}
            <WearCalendar value={wear} length={wearDays} onPick={pick} takenDays={takenDays} onInk />
          </div>
        ) : (
          <>
            <DateTrio trip={tripFor(wear, wearDays)} wording="short" onInk />
            <WearDays wear={wear} wearDays={wearDays} takenDays={takenDays} onWearDays={onWearDays} onInk />
          </>
        )}
      </div>
      <div className="grid min-w-0 grid-cols-1 content-end gap-4">
        <MoneyRows
          className="lg:text-[15px]"
          // While the calendar is open the total is enough, and the button stays in reach.
          rows={
            picking
              ? []
              : [
                  { label: quote.rentalLabel, amount: quote.rental },
                  {
                    label: "Courier, there and back",
                    amount: quote.courier,
                    instead: "Worked out from your address"
                  },
                  ...(quote.deposit ? [{ label: "Deposit, back after you return it", amount: quote.deposit }] : [])
                ]
          }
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
          <SparkLink
            href="/cart"
            before={`Snap it up for ${shortDay(wear)}`}
            fresh={justAdded}
            onOpened={onOpened}
            linkClassName={buttonVariants({ size: "lg" })}
          >
            It&apos;s in your cart. Go pay
          </SparkLink>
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
      </div>
    </aside>
  );
}
