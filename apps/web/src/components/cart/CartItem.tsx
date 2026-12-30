"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { AddressDialog } from "@/components/cart/AddressDialog";
import { DatesDialog } from "@/components/cart/DatesDialog";
import { Choices } from "@/components/snap/Choices";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { DateTrio } from "@/components/snap/DateTrio";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { cancelReservation, removeReservation, type ReservationWithItems } from "@/lib/account";
import { shortAddress } from "@/lib/addresses";
import { missingFrom } from "@/lib/cart";
import { changeCartItem, handoffTimes, type CartChange } from "@/lib/cartEdit";
import type { SavedLocation } from "@/lib/fulfillment";
import { mainPhoto } from "@/lib/photo";
import { tripFromRange } from "@/lib/wearDate";

const TIMES = [
  { value: "MORNING", label: "Morning" },
  { value: "AFTERNOON", label: "Afternoon" },
  { value: "EVENING", label: "Evening" }
] as const;

type CartItemProps = {
  reservation: ReservationWithItems;
  shopId: number;
  shop: string;
  addresses: SavedLocation[];
  onAddress: (addressId: number) => Promise<void>;
  onChanged: () => Promise<void>;
};

export function CartItem({ reservation, shopId, shop, addresses, onAddress, onChanged }: CartItemProps) {
  const [editing, setEditing] = useState<"dates" | "address" | null>(null);
  const [busy, setBusy] = useState(false);
  const costume = reservation.items?.[0]?.Costume;
  const name = costume?.name ?? "Costume";
  const inCart = reservation.status === "CART";
  const missing = missingFrom(reservation);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const plan = reservation.fulfillment;
  const times = handoffTimes(reservation);
  const delivered = plan?.outbound_method !== "PICKUP";
  const collected = plan?.return_method !== "PICKUP";

  async function run(action: () => Promise<unknown>, done?: string) {
    setBusy(true);
    try {
      await action();
      await onChanged();
      if (done) toast(done);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const change = (next: CartChange) => run(() => changeCartItem(reservation, next));
  const link = "text-link border-0 bg-transparent p-0";

  return (
    <article className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-x-4 gap-y-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-x-8">
      <CostumePhoto photo={mainPhoto(costume)} alt={`${name} costume`} eager />
      <div className="contents sm:block sm:min-w-0">
        <div className="min-w-0">
          <h2 className="m-0 break-words text-[27px] leading-none sm:text-4xl">
            {costume ? (
              <Link href={`/costumes/${costume.id}`} className="no-underline hover:underline">
                {name}
              </Link>
            ) : (
              name
            )}
          </h2>
          <p className="m-0 mt-1.5 sm:mb-[18px]">
            {costume?.size ? `Size ${costume.size}, from ` : "From "}
            <Link href={`/vendors/${shopId}`} className="font-bold">
              {shop}
            </Link>
          </p>
        </div>
        <div className="col-span-full min-w-0">
          {trip ? (
            <DateTrio trip={trip} className="max-w-[470px]" />
          ) : (
            <Button variant="ink" onClick={() => setEditing("dates")}>
              Pick the day you wear it
            </Button>
          )}
          {plan ? (
            <>
              {inCart ? (
                <div className="mt-[18px] grid gap-2.5">
                  <Choices
                    label={delivered ? "Bring it in the" : "I'll get it in the"}
                    options={TIMES}
                    value={times.bring}
                    disabled={busy}
                    onChange={(bring) => void change({ bring })}
                  />
                  <Choices
                    label={collected ? "Take it back in the" : "I'll drop it off in the"}
                    options={TIMES}
                    value={times.collect}
                    disabled={busy}
                    onChange={(collect) => void change({ collect })}
                  />
                </div>
              ) : null}
              <p className="m-0 mt-3.5">
                {delivered ? (
                  <>
                    To <strong>{shortAddress(plan.outbound_location_snapshot) ?? "your address"}</strong>.{" "}
                  </>
                ) : (
                  <>
                    Get it from <strong>{shop}</strong>.{" "}
                  </>
                )}
                {collected
                  ? "The courier collects it there too."
                  : `Bring it back to the shop, ${shortAddress(plan.return_location_snapshot) ?? shop}.`}
              </p>
              {plan.outside_service_area ? (
                <p className="m-0 mt-2 rounded-xl bg-cream px-4 py-3">
                  That&apos;s outside where {shop} usually delivers. They may ask for a little more before they say yes.
                </p>
              ) : null}
            </>
          ) : trip ? (
            <div className="mt-[18px]">
              <Button variant="ink" onClick={() => setEditing("address")}>
                Say where it goes
              </Button>
            </div>
          ) : null}
          <div className="mt-1.5 flex flex-wrap gap-x-[22px]">
            {inCart ? (
              <>
                {plan && delivered ? (
                  <button type="button" disabled={busy} className={link} onClick={() => setEditing("address")}>
                    Change address
                  </button>
                ) : null}
                {missing.includes("dates") ? null : (
                  <button type="button" disabled={busy} className={link} onClick={() => setEditing("dates")}>
                    Change dates
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  className={link}
                  onClick={() => void run(() => removeReservation(reservation.id), `${name} is out of your cart.`)}
                >
                  Take it out
                </button>
              </>
            ) : (
              <>
                <span className="inline-flex min-h-11 items-center font-semibold">Your dates are held.</span>
                <ConfirmButton
                  disabled={busy}
                  className={link}
                  title={`Let go of ${name}?`}
                  description="Someone else can book those dates straight away."
                  confirmLabel="Let it go"
                  onConfirm={() => void run(() => cancelReservation(reservation.id), "Cancelled. The dates are free again.")}
                >
                  Cancel it
                </ConfirmButton>
              </>
            )}
          </div>
        </div>
      </div>
      {editing === "dates" ? (
        <DatesDialog reservation={reservation} onClose={() => setEditing(null)} onSaved={onChanged} />
      ) : null}
      {editing === "address" ? (
        <AddressDialog
          addresses={addresses}
          selectedId={Number(plan?.outbound_location_id ?? 0) || null}
          onPick={onAddress}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </article>
  );
}
