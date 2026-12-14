import { apiFetch } from "./api";
import type { Payment } from "./account";

export type MayaCheckoutSession = {
  checkoutUrl: string;
  reference: string;
  paymentId: number;
  resumed: boolean;
};

export type MayaSyncResult = {
  status: "PAID" | "FAILED" | "PENDING";
  payment: Payment;
};

export function createMayaCheckout(input: {
  reservationIds?: number[];
  reservationAdjustmentId?: number;
}) {
  return apiFetch<MayaCheckoutSession>("/api/payments/maya/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export function syncMayaCheckout(reference: string) {
  return apiFetch<MayaSyncResult>("/api/payments/maya/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference })
  });
}
