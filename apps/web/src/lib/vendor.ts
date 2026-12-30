import { apiFetch } from "./api";
import type { Payment, ReservationWithItems } from "./account";
import type { Costume, CostumeImage, PhotoSlot } from "./costumes";
import type {
  CostumeFulfillmentOverride,
  CostumeFulfillmentOverrideInput,
  DeliveryOrder,
  LalamoveDispatchQuoteResponse,
  VendorFulfillmentSettings,
  VendorFulfillmentSettingsInput
} from "./fulfillment";
import type { Dispute } from "./disputes";
import type { PricingMode } from "./pricing";
import type { CheckoutMethod } from "./refunds";

export type VendorStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";
export type VendorBlockingReason =
  | "APPLICATION_REQUIRED"
  | "APPLICATION_UNDER_REVIEW"
  | "APPLICATION_REJECTED"
  | "PAYMENT_DETAILS_REQUIRED";

export type VendorProfileData = {
  id: number;
  user_id: number;
  business_name?: string | null;
  bio?: string | null;
  id_document_url?: string | null;
  checkout_method?: CheckoutMethod;
  review_note?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type VendorProfile = {
  profile: VendorProfileData | null;
  status: VendorStatus;
  vendorStatus: VendorStatus;
  /** Without PayMongo keys every shop takes receipts. */
  paymongo_available: boolean;
  /** SnapCos's share of the rental, such as 0.1. */
  fee_rate: number;
  canManageDrafts: boolean;
  canPublish: boolean;
  canAcceptReservations: boolean;
  blockingReasons: VendorBlockingReason[];
};

export type VendorApplicationPayload = {
  business_name: string;
  bio?: string;
  id_document: File;
};

export type ListingStatus = "DRAFT" | "ACTIVE" | "HIDDEN" | "FLAGGED";

/** A costume as its own shop sees it. */
export type VendorCostume = Costume & {
  status: ListingStatus;
  is_active: boolean;
  stock?: number;
  fulfillmentOverride?: CostumeFulfillmentOverride | null;
};

export type ListingPhoto = { image_url: string; slot: PhotoSlot | null };

export type VendorCostumePayload = {
  name: string;
  description?: string;
  category?: string;
  category_label?: string | null;
  size?: string;
  gender?: string;
  theme?: string;
  pricing_mode: PricingMode;
  base_price_per_day?: number | null;
  package_price?: number | null;
  package_included_days?: number | null;
  package_unused_day_discount?: number | null;
  package_extra_day_charge?: number | null;
  deposit_amount?: number;
  stock?: number;
  images: ListingPhoto[];
  fulfillment_override?: CostumeFulfillmentOverrideInput | null;
  height_min_cm?: number | null;
  height_max_cm?: number | null;
  chest_max_cm?: number | null;
  waist_max_cm?: number | null;
  runs_hot?: boolean | null;
  box_contents?: string[];
  condition_note?: string | null;
};

export type DeleteVendorCostumeResult = {
  message: string;
  deleted: boolean;
  archived: boolean;
};

/** A booking as the shop sees it: with the renter and what they paid. */
export type ShopReservation = ReservationWithItems & {
  User?: { id: number; name?: string | null; email?: string | null };
  payments?: Payment[];
};

export type VendorReservationSurchargePayload = {
  amount: number | string;
  note: string;
};

export type VendorPaymentMethodType = "GCASH" | "MAYA" | "BANK" | "OTHER";

export type VendorPaymentMethod = {
  id: number;
  user_id?: number;
  method_type: VendorPaymentMethodType;
  label: string;
  account_name: string;
  account_number: string;
  bank_name?: string | null;
  qr_image_url?: string | null;
  instructions?: string | null;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type VendorPaymentMethodInput = {
  method_type: VendorPaymentMethodType;
  label: string;
  account_name: string;
  account_number: string;
  bank_name?: string | null;
  instructions?: string | null;
  is_active?: boolean;
  sort_order?: number;
};

export type VendorPaymentMethodPayload = VendorPaymentMethodInput & {
  qr_image?: File | null;
};

export const PAYMENT_METHOD_TYPE_LABELS: Record<VendorPaymentMethodType, string> = {
  GCASH: "GCash",
  MAYA: "Maya",
  BANK: "Bank transfer",
  OTHER: "Other"
};

export function listMyPaymentMethods() {
  return apiFetch<VendorPaymentMethod[]>("/api/vendors/payment-methods");
}

export function createPaymentMethod(payload: VendorPaymentMethodPayload) {
  const formData = new FormData();
  formData.append("method_type", payload.method_type);
  formData.append("label", payload.label);
  formData.append("account_name", payload.account_name);
  formData.append("account_number", payload.account_number);
  if (payload.bank_name) formData.append("bank_name", payload.bank_name);
  if (payload.instructions) formData.append("instructions", payload.instructions);
  if (payload.is_active !== undefined) formData.append("is_active", String(payload.is_active));
  if (payload.sort_order !== undefined) formData.append("sort_order", String(payload.sort_order));
  if (payload.qr_image) formData.append("qr_image", payload.qr_image);

  return apiFetch<VendorPaymentMethod>("/api/vendors/payment-methods", {
    method: "POST",
    body: formData
  });
}

export function updatePaymentMethod(id: number, payload: VendorPaymentMethodPayload) {
  const formData = new FormData();
  formData.append("method_type", payload.method_type);
  formData.append("label", payload.label);
  formData.append("account_name", payload.account_name);
  formData.append("account_number", payload.account_number);
  if (payload.bank_name) formData.append("bank_name", payload.bank_name);
  if (payload.instructions) formData.append("instructions", payload.instructions);
  if (payload.is_active !== undefined) formData.append("is_active", String(payload.is_active));
  if (payload.sort_order !== undefined) formData.append("sort_order", String(payload.sort_order));
  if (payload.qr_image) formData.append("qr_image", payload.qr_image);

  return apiFetch<VendorPaymentMethod>(`/api/vendors/payment-methods/${id}`, {
    method: "PUT",
    body: formData
  });
}

export function deletePaymentMethod(id: number) {
  return apiFetch<{ message: string }>(`/api/vendors/payment-methods/${id}`, {
    method: "DELETE"
  });
}

export function getVendorPaymentMethods(vendorId: number) {
  return apiFetch<VendorPaymentMethod[]>(`/api/vendors/${vendorId}/payment-methods`);
}

export function applyForVendor(payload: VendorApplicationPayload) {
  const formData = new FormData();
  formData.append("business_name", payload.business_name);
  if (payload.bio) {
    formData.append("bio", payload.bio);
  }
  formData.append("id_document", payload.id_document);

  return apiFetch<VendorProfile>("/api/vendors/apply", {
    method: "POST",
    body: formData
  });
}

export function getVendorProfile() {
  return apiFetch<VendorProfile>("/api/vendors/me", {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache",
      Pragma: "no-cache"
    }
  });
}

export function listVendorCostumes() {
  return apiFetch<VendorCostume[]>("/api/vendors/costumes");
}

export function createVendorCostume(payload: VendorCostumePayload) {
  return apiFetch<VendorCostume>("/api/vendors/costumes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function updateVendorCostume(id: number, payload: Partial<VendorCostumePayload>) {
  return apiFetch<VendorCostume>(`/api/vendors/costumes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function publishVendorCostume(id: number) {
  return apiFetch<VendorCostume>(`/api/vendors/costumes/${id}/publish`, {
    method: "POST"
  });
}

export function unpublishVendorCostume(id: number) {
  return apiFetch<VendorCostume>(`/api/vendors/costumes/${id}/unpublish`, {
    method: "POST"
  });
}

export function deleteVendorCostume(id: number) {
  return apiFetch<DeleteVendorCostumeResult>(`/api/vendors/costumes/${id}`, {
    method: "DELETE"
  });
}

export function listVendorReservations() {
  return apiFetch<ShopReservation[]>("/api/vendors/reservations");
}

export function reviewVendorPayment(paymentId: number, status: "APPROVED" | "REJECTED", notes = "") {
  return apiFetch<{ payment: Payment; reservations: ShopReservation[] }>("/api/vendors/payments/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentId, status, notes })
  });
}

export function getVendorFulfillmentSettings() {
  return apiFetch<VendorFulfillmentSettings | null>("/api/vendors/fulfillment-settings");
}

export function updateVendorFulfillmentSettings(payload: VendorFulfillmentSettingsInput) {
  return apiFetch<VendorFulfillmentSettings>("/api/vendors/fulfillment-settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function approveReservation(id: number) {
  return apiFetch<ShopReservation>(`/api/vendors/reservations/${id}/approve`, {
    method: "POST"
  });
}

export function rejectReservation(id: number) {
  return apiFetch<ShopReservation>(`/api/vendors/reservations/${id}/reject`, {
    method: "POST"
  });
}

export function requestReservationSurcharge(id: number, payload: VendorReservationSurchargePayload) {
  return apiFetch<ShopReservation>(`/api/vendors/reservations/${id}/surcharge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

function withPhoto(photo: File | null, extra: Record<string, string> = {}) {
  const form = new FormData();
  if (photo) form.set("proof", photo);
  for (const [key, value] of Object.entries(extra)) form.set(key, value);
  return form;
}

/** `byHand` skips booking a Lalamove rider. */
export function dispatchReservation(id: number, photo: File | null, byHand = false) {
  return apiFetch<{ reservation: ShopReservation | null; delivery_order: unknown }>(
    `/api/vendors/reservations/${id}/dispatch`,
    { method: "POST", body: withPhoto(photo, byHand ? { by_hand: "true" } : {}) }
  );
}

/** It came back fine: finishes the rental and sends the deposit back. */
export function acceptReturn(id: number, photo: File | null) {
  return apiFetch<ShopReservation>(`/api/vendors/reservations/${id}/accept-return`, {
    method: "POST",
    body: withPhoto(photo)
  });
}

export function reportDamage(id: number, photo: File | null, message: string) {
  return apiFetch<Dispute>(`/api/vendors/reservations/${id}/report-damage`, {
    method: "POST",
    body: withPhoto(photo, { message })
  });
}

export type EarningStatus = "PENDING" | "AVAILABLE" | "HELD" | "INCLUDED_IN_PAYOUT" | "PAID" | "VOID" | "DIRECT";

/** What one finished rental earned the shop. */
export type Earning = {
  id: number;
  reservation_id: number;
  rental_amount: number;
  extras_amount: number;
  courier_amount: number;
  deposit_award: number;
  fee_rate: number;
  fee_amount: number;
  net_amount: number;
  status: EarningStatus;
  costume: { id: number; name: string; images: CostumeImage[] } | null;
  renter_name: string | null;
  returned_at: string | null;
  start_date: string | null;
  end_date: string | null;
  checkout_method: CheckoutMethod | null;
};

export type ShopPayout = {
  id: number;
  amount: number;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  paid_at: string | null;
  created_at: string;
};

export type ShopEarnings = {
  fee_rate: number;
  balances: { ready: number; on_the_way: number; held: number; paid: number; paid_directly: number; fee_owed: number };
  entries: Earning[];
  payouts: ShopPayout[];
};

export function getShopEarnings() {
  return apiFetch<ShopEarnings>("/api/vendors/earnings");
}

export function setCheckoutMethod(checkout_method: CheckoutMethod) {
  return apiFetch<VendorProfile>("/api/vendors/checkout-method", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ checkout_method })
  });
}

export function uploadListingPhoto(photo: File) {
  const form = new FormData();
  form.set("photo", photo);
  return apiFetch<{ image_url: string; width: number; height: number }>("/api/vendors/costume-images", {
    method: "POST",
    body: form
  });
}

export function waiveReservationAdjustment(reservationId: number, adjustmentId: number) {
  return apiFetch<ShopReservation>(`/api/vendors/reservations/${reservationId}/adjustments/${adjustmentId}/waive`, {
    method: "POST"
  });
}

export type Subscription = {
  id: number;
  user_id: number;
  plan_name: string;
  status: string;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
};

export function getMySubscription() {
  return apiFetch<Subscription | null>("/api/subscriptions/me");
}

export function getReservationDelivery(reservationId: number) {
  return apiFetch<{ outbound: DeliveryOrder | null; return: DeliveryOrder | null }>(
    `/api/reservations/${reservationId}/delivery`
  );
}

export function previewLalamoveDispatch(reservationId: number) {
  return apiFetch<LalamoveDispatchQuoteResponse>(
    `/api/vendors/reservations/${reservationId}/dispatch-quote`
  );
}

export type SubscriptionCheckoutSession = {
  checkoutUrl: string;
  reference: string;
  checkoutId: number;
  resumed: boolean;
};

export type SubscriptionSyncResult = {
  status: "PAID" | "FAILED" | "PENDING";
  subscription: Subscription | null;
};

export function createSubscriptionCheckout(planName: string) {
  return apiFetch<SubscriptionCheckoutSession>("/api/subscriptions/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ planName })
  });
}

export function syncSubscriptionCheckout(reference: string) {
  return apiFetch<SubscriptionSyncResult>("/api/subscriptions/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference })
  });
}
