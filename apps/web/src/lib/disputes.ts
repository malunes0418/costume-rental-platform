import { apiFetch } from "./api";
import type { CostumeImage } from "./costumes";
import type { CheckoutMethod, DepositStatus } from "./refunds";
import type { ReservationStatus } from "./reservationStatus";

export type DisputeSide = "RENTER" | "SHOP" | "SNAPCOS";
export type DisputeStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";

export type DisputeSummary = { id: number; status: DisputeStatus; opened_by?: DisputeSide; created_at?: string };

export type DisputePhoto = {
  type: "outbound_dispatch" | "renter_received" | "return_initiated" | "vendor_return";
  by: "RENTER" | "SHOP";
  url: string | null;
  at: string | null;
};

export type DisputeMessage = {
  id: number;
  side: DisputeSide;
  author_name: string | null;
  body: string;
  created_at: string;
  is_internal?: boolean;
};

export type Dispute = {
  id: number;
  reservation_id: number;
  subject: string;
  status: DisputeStatus;
  opened_by: DisputeSide;
  resolution_note: string | null;
  deposit_to_shop: number | null;
  rental_refund: number | null;
  decided_at: string | null;
  created_at?: string;
  renter: { id: number | null; name: string | null };
  shop: { id: number | null; name: string | null };
  costume: { id: number; name: string; images?: CostumeImage[] } | null;
  booking: {
    id: number;
    status: ReservationStatus;
    start_date: string | null;
    end_date: string | null;
    total_price: number;
    deposit_amount: number;
    deposit_status: DepositStatus;
    checkout_method: CheckoutMethod;
  };
  photos: DisputePhoto[];
  messages: DisputeMessage[];
};

export function isOpenDispute(dispute: { status: DisputeStatus }) {
  return dispute.status === "OPEN" || dispute.status === "IN_REVIEW";
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
});

export function listDisputes(reservationId: number) {
  return apiFetch<Dispute[]>(`/api/reservations/${reservationId}/disputes`);
}

export function openDispute(reservationId: number, message: string) {
  return apiFetch<Dispute>(`/api/reservations/${reservationId}/disputes`, json({ message }));
}

export function replyToDispute(reservationId: number, disputeId: number, message: string) {
  return apiFetch<Dispute>(
    `/api/reservations/${reservationId}/disputes/${disputeId}/messages`,
    json({ message })
  );
}
