"use client";

import { useEffect, useState } from "react";

import { PaymentMethodCard } from "@/components/cart/PaymentMethodCard";
import { PhotoField } from "@/components/snap/PhotoField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { sendReceipt } from "@/lib/account";
import { formatPeso } from "@/lib/money";
import { getVendorPaymentMethods, type VendorPaymentMethod } from "@/lib/vendor";

type ReceiptDialogProps = {
  shopId: number;
  shop: string;
  reservationIds: number[];
  amount: number;
  deposit: number;
  onClose: () => void;
  onSent: () => Promise<void>;
};

/** Paying a shop on its own account. The dates are already held by the time this opens. */
export function ReceiptDialog({ shopId, shop, reservationIds, amount, deposit, onClose, onSent }: ReceiptDialogProps) {
  const [methods, setMethods] = useState<VendorPaymentMethod[] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getVendorPaymentMethods(shopId)
      .then((list) => {
        if (!cancelled) setMethods(list);
      })
      .catch(() => {
        if (!cancelled) setMethods([]);
      });
    return () => {
      cancelled = true;
    };
  }, [shopId]);

  async function send() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await sendReceipt(reservationIds, amount, file);
      await onSent();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "The receipt didn't send. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Send {shop} {formatPeso(amount)}
          </DialogTitle>
          <DialogDescription>
            Your dates are held. Pay the shop directly, then show us the receipt.
            {deposit > 0 ? ` That includes a ${formatPeso(deposit)} deposit the shop sends back after the return.` : ""}
          </DialogDescription>
        </DialogHeader>
        {methods === null ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : methods.length ? (
          methods.map((method) => <PaymentMethodCard key={method.id} method={method} />)
        ) : (
          <p className="m-0 rounded-2xl bg-cream px-5 py-4">
            This shop hasn&apos;t added an account to pay into yet. Message them before you send any money.
          </p>
        )}
        <PhotoField
          file={file}
          onChange={setFile}
          prompt="Add your receipt"
          accept="image/*,application/pdf"
          testId="payment-proof-input"
        />
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={!file || busy} onClick={send} data-testid="payment-proof-submit">
          {busy ? "Sending" : "I've paid. Send the receipt"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
