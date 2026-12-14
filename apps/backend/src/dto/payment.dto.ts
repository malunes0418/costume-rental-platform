import type { PaymentAttributes } from "../models/Payment";

/** Multipart fields for `POST /payments/proof` (often arrive as strings). */
export interface UploadPaymentProofRequest {
  reservationIds?: string | string[] | number[];
  reservationAdjustmentId?: string | number;
  amount?: number | string;
}

export interface ReviewPaymentRequest {
  paymentId: number;
  status: "APPROVED" | "REJECTED";
  notes?: string;
}

export type UploadPaymentProofResponse = PaymentAttributes;

export type MyPaymentsResponse = PaymentAttributes[];

export interface ReviewPaymentResponse {
  payment: PaymentAttributes;
  reservations: import("../models/Reservation").ReservationAttributes[];
}

export interface CreateMayaCheckoutRequest {
  reservationIds?: number[] | string;
  reservationAdjustmentId?: number | string;
}

export interface CreateMayaCheckoutResponse {
  checkoutUrl: string;
  reference: string;
  paymentId: number;
  resumed: boolean;
}

export interface SyncMayaCheckoutRequest {
  reference?: string;
}

export interface SyncMayaCheckoutResponse {
  status: "PAID" | "FAILED" | "PENDING";
  payment: PaymentAttributes;
}
