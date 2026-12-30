import { apiFetch } from "./api";

export type CheckoutMethod = "PAYMONGO" | "RECEIPT";
export type DepositStatus = "NONE" | "HELD" | "RETURNING" | "RETURNED" | "PARTLY_KEPT" | "KEPT";
export type RefundStatus = "PENDING" | "PROCESSING" | "NEEDS_ACTION" | "SENT" | "SUCCEEDED";

export type Refund = {
  id: number;
  payment_id: number;
  reservation_id: number;
  /** BOOKING: a cancelled booking. DEPOSIT: after the return. RENTAL: a dispute decision. UNUSED: paid too late. */
  purpose: "BOOKING" | "DEPOSIT" | "RENTAL" | "UNUSED";
  amount: number;
  /** PAYMONGO goes back by itself. SHOP means the shop sends it. */
  method: "PAYMONGO" | "SHOP";
  /** NEEDS_ACTION means a person has to act: the shop on a SHOP refund, our team on a PAYMONGO one. */
  status: RefundStatus;
  reason?: "RENTER_CANCELLED" | "SHOP_DECLINED" | "ADMIN_CANCELLED" | "RETURNED_OK" | "DISPUTE_DECISION" | "PAID_TOO_LATE";
  failure_reason?: string | null;
  proof_url?: string | null;
  note?: string | null;
  sent_at?: string | null;
  settled_at?: string | null;
  created_at?: string;
};

/** The shop still has to send it, or send it again because it never arrived. */
export function waitsOnShop(refund: Refund) {
  return refund.method === "SHOP" && refund.status === "NEEDS_ACTION";
}

export function sendRefund(refundId: number, proof: File, note?: string) {
  const form = new FormData();
  form.set("proof", proof);
  if (note) form.set("note", note);
  return apiFetch<Refund>(`/api/refunds/${refundId}/sent`, { method: "POST", body: form });
}

export function confirmRefundArrived(refundId: number) {
  return apiFetch<Refund>(`/api/refunds/${refundId}/arrived`, { method: "POST" });
}

export function reportRefundMissing(refundId: number) {
  return apiFetch<Refund>(`/api/refunds/${refundId}/missing`, { method: "POST" });
}
