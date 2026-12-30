"use client";

import { useState } from "react";
import { toast } from "sonner";

import { CartItem } from "@/components/cart/CartItem";
import { ReceiptDialog } from "@/components/cart/ReceiptDialog";
import { MoneyRows, PayPanel } from "@/components/snap/PayPanel";
import { Button } from "@/components/ui/button";
import { checkoutReservation } from "@/lib/account";
import { countWord, missingFrom, rentalDays, shopBill, type ShopCart } from "@/lib/cart";
import { changeCartItem } from "@/lib/cartEdit";
import type { SavedLocation } from "@/lib/fulfillment";
import { formatPeso } from "@/lib/money";
import { createPayMongoCheckout } from "@/lib/paymongo";
import { useBackFromCheckout } from "@/lib/useBackFromCheckout";
import { cn } from "@/lib/utils";

export type PaidShop = { shop: string; amount: number };

type ShopCheckoutProps = {
  cart: ShopCart;
  addresses: SavedLocation[];
  /** With one shop, the total stays in reach at the bottom of a phone. */
  only: boolean;
  onChanged: () => Promise<void>;
  onPaid: (paid: PaidShop) => void;
};

export function ShopCheckout({ cart, addresses, only, onChanged, onPaid }: ShopCheckoutProps) {
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<{ ids: number[]; amount: number; deposit: number } | null>(null);
  const bill = shopBill(cart.items);
  const byReceipt = bill.ready.some((item) => item.checkout_method === "RECEIPT");
  const days = bill.ready.length === 1 ? rentalDays(bill.ready[0]) : 0;

  useBackFromCheckout(() => {
    setBusy(false);
    void onChanged();
  });

  async function setAddress(addressId: number) {
    const reachable = cart.items.filter((item) => item.status === "CART" && !missingFrom(item).includes("dates"));
    try {
      for (const item of reachable) await changeCartItem(item, { savedLocationId: addressId });
    } finally {
      // One may have changed before another failed.
      await onChanged();
    }
  }

  async function pay() {
    setBusy(true);
    const ids = bill.ready.map((item) => item.id);
    try {
      // The dates are held before any money moves.
      for (const item of bill.ready) {
        if (item.status === "CART") await checkoutReservation(item.id);
      }
      if (byReceipt) {
        setPaying({ ids, amount: bill.total, deposit: bill.deposit });
        await onChanged();
        setBusy(false);
        return;
      }
      const session = await createPayMongoCheckout({ reservationIds: ids });
      window.location.assign(session.checkoutUrl);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Paying didn't start. Try again.");
      setBusy(false);
      await onChanged();
    }
  }

  return (
    <section
      aria-label={cart.shop}
      className={cn(
        "grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-x-11",
        // The pay panel rests on the bottom of the phone, even under a short cart.
        only && "max-lg:flex-1 max-lg:grid-rows-[1fr_auto]"
      )}
    >
      <div className="grid min-w-0 grid-cols-1 content-start gap-10">
        {cart.items.map((item) => (
          <CartItem
            key={item.id}
            reservation={item}
            shopId={cart.shopId}
            shop={cart.shop}
            addresses={addresses}
            onAddress={setAddress}
            onChanged={onChanged}
          />
        ))}
      </div>
      <PayPanel
        aria-label={`Pay ${cart.shop}`}
        className={cn(
          "lg:sticky lg:top-5",
          only &&
            "max-lg:sticky max-lg:bottom-0 max-lg:z-20 max-lg:-mx-4 max-lg:rounded-b-none max-lg:pb-[max(20px,env(safe-area-inset-bottom))]"
        )}
      >
        {bill.ready.length ? (
          <>
            <MoneyRows
              rows={[
                { label: days ? `${days} days` : countWord(bill.ready.length, "look", "looks"), amount: bill.rental },
                { label: "Courier, there and back", amount: bill.courier },
                ...(bill.deposit ? [{ label: "Deposit, back after the return", amount: bill.deposit }] : [])
              ]}
            />
            <p className="m-0 flex items-baseline justify-between gap-4">
              <strong>Total</strong>
              <span className="font-display text-[32px] leading-none">{formatPeso(bill.total)}</span>
            </p>
            <Button
              size="lg"
              className="h-auto w-full whitespace-normal py-3"
              data-testid="cart-checkout"
              disabled={busy}
              onClick={pay}
            >
              {busy ? "Holding your dates" : `Pay ${cart.shop}`}
            </Button>
            <p className="m-0 text-center text-[15px] text-on-ink">
              {byReceipt
                ? "You pay this shop's own account and send the receipt."
                : "GCash, Maya, GrabPay, QR Ph or card, on PayMongo's secure page."}
            </p>
            {bill.waiting.length ? (
              <p className="m-0 text-center text-[15px] text-on-ink">
                {countWord(bill.waiting.length, "look isn't", "looks aren't")} ready yet, so it&apos;s not in this total.
              </p>
            ) : null}
          </>
        ) : (
          <p className="m-0">
            {missingFrom(cart.items[0]).includes("dates")
              ? "Pick a day and you'll see the total here."
              : "Say where it goes and you'll see the total here."}
          </p>
        )}
      </PayPanel>
      {paying ? (
        <ReceiptDialog
          shopId={cart.shopId}
          shop={cart.shop}
          reservationIds={paying.ids}
          amount={paying.amount}
          deposit={paying.deposit}
          onClose={() => setPaying(null)}
          onSent={async () => {
            onPaid({ shop: cart.shop, amount: paying.amount });
            setPaying(null);
            await onChanged();
          }}
        />
      ) : null}
    </section>
  );
}
