import { apiFetch } from "./api";
import type { Payment } from "./account";

export type PayMongoCheckoutSession = {
  checkoutUrl: string;
  reference: string;
  paymentId: number;
  resumed: boolean;
};

export type PayMongoSyncResult = {
  status: "PAID" | "FAILED" | "PENDING";
  payment: Payment;
};

export function createPayMongoCheckout(input: {
  reservationIds?: number[];
  reservationAdjustmentId?: number;
}) {
  return apiFetch<PayMongoCheckoutSession>("/api/payments/paymongo/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export function syncPayMongoCheckout(reference: string) {
  return apiFetch<PayMongoSyncResult>("/api/payments/paymongo/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference })
  });
}
