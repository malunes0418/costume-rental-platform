"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PaymentMethodCard } from "@/components/cart/PaymentMethodCard";
import { PhotoField } from "@/components/snap/PhotoField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { uploadReservationAdjustmentPayment, type ReservationWithItems } from "@/lib/account";
import { costumeOf, extraToPay } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { createPayMongoCheckout } from "@/lib/paymongo";
import { shopName } from "@/lib/shop";
import { getVendorPaymentMethods, type VendorPaymentMethod } from "@/lib/vendor";

type PayExtraDialogProps = { reservation: ReservationWithItems; onClose: () => void; onPaid: () => void };

/** The extra a shop asked for, paid the same way as the booking. */
export function PayExtraDialog({ reservation, onClose, onPaid }: PayExtraDialogProps) {
  const extra = extraToPay(reservation);
  const costume = costumeOf(reservation);
  const shopId = Number(costume?.owner?.id ?? costume?.owner_id ?? 0);
  const byReceipt = reservation.checkout_method === "RECEIPT";
  const [methods, setMethods] = useState<VendorPaymentMethod[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!byReceipt || !shopId) return;
    let cancelled = false;
    getVendorPaymentMethods(shopId)
      .then((list) => {
        if (!cancelled) setMethods(list);
      })
      .catch(() => {
        // The receipt can still be sent.
      });
    return () => {
      cancelled = true;
    };
  }, [byReceipt, shopId]);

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
            {methods.map((method) => (
              <PaymentMethodCard key={method.id} method={method} />
            ))}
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
