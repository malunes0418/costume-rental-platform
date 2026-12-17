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

export interface CreatePayMongoCheckoutRequest {
  reservationIds?: number[] | string;
  reservationAdjustmentId?: number | string;
}

export interface CreatePayMongoCheckoutResponse {
  checkoutUrl: string;
  reference: string;
  paymentId: number;
  resumed: boolean;
}

export interface SyncPayMongoCheckoutRequest {
  reference?: string;
}

export interface SyncPayMongoCheckoutResponse {
  status: "PAID" | "FAILED" | "PENDING";
  payment: PaymentAttributes;
}
