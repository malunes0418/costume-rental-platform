"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ShopAccounts } from "@/components/cart/ShopAccounts";
import { PhotoField } from "@/components/snap/PhotoField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { uploadReservationAdjustmentPayment, type ReservationWithItems } from "@/lib/account";
import { costumeOf, extraToPay } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { createPayMongoCheckout } from "@/lib/paymongo";
import { shopName } from "@/lib/shop";
import { useBackFromCheckout } from "@/lib/useBackFromCheckout";

type PayExtraDialogProps = { reservation: ReservationWithItems; onClose: () => void; onPaid: () => void };

/** The extra a shop asked for, paid the same way as the booking. */
export function PayExtraDialog({ reservation, onClose, onPaid }: PayExtraDialogProps) {
  const extra = extraToPay(reservation);
  const costume = costumeOf(reservation);
  const shopId = Number(costume?.owner?.id ?? costume?.owner_id ?? 0);
  const byReceipt = reservation.checkout_method === "RECEIPT";
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useBackFromCheckout(() => setBusy(false));

  if (!extra) return null;

  async function pay() {
    if (!extra) return;
    setBusy(true);
    setError(null);
    try {
      if (byReceipt) {
        await uploadReservationAdjustmentPayment(extra.id, file!);
        toast("Receipt sent.");
        onPaid();
        onClose();
        return;
      }
      window.location.assign((await createPayMongoCheckout({ reservationAdjustmentId: extra.id })).checkoutUrl);
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "Paying didn't start. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Send {shopName(costume)} {formatPeso(Number(extra.amount))} more
          </DialogTitle>
          <DialogDescription>
            {extra.note?.trim() || "Your address is outside where this shop usually delivers."}{" "}
            If you&apos;d rather not, cancel the rental and you get everything back.
          </DialogDescription>
        </DialogHeader>
        {byReceipt ? (
          <>
            <ShopAccounts shopId={shopId} shop={shopName(costume)} />
            <PhotoField file={file} onChange={setFile} prompt="Add your receipt" accept="image/*,application/pdf" />
          </>
        ) : null}
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={busy || (byReceipt && !file)} onClick={pay}>
          {busy ? "One second" : byReceipt ? "I've paid. Send the receipt" : `Pay ${formatPeso(Number(extra.amount))}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
