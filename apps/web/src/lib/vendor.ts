import { apiFetch } from "./api";
import type {
  CostumeFulfillmentOverride,
  CostumeFulfillmentOverrideInput,
  DeliveryOrder,
  LalamoveDispatchQuote,
  LalamoveDispatchQuoteResponse,
  ReservationAdjustment,
  ReservationFulfillment,
  VendorFulfillmentSettings,
  VendorFulfillmentSettingsInput
} from "./fulfillment";
import type { PricingMode } from "./pricing";
import type {
  PaymentStatus,
  ReservationStatus,
  VendorReservationStatus
} from "./reservationStatus";

export { createReservationMessage, listReservationMessages, type Message } from "./reservationMessages";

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
  review_note?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type VendorProfile = {
  profile: VendorProfileData | null;
  status: VendorStatus;
  vendorStatus: VendorStatus;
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

export type VendorCostume = {
  id: number;
  name: string;
  description?: string | null;
  category?: string | null;
  category_label?: string | null;
  size?: string | null;
  gender?: string | null;
  theme?: string | null;
  pricing_mode: PricingMode;
  base_price_per_day?: number | null;
  package_price?: number | null;
  package_included_days?: number | null;
  package_unused_day_discount?: number | null;
  package_extra_day_charge?: number | null;
  deposit_amount: number;
  stock: number;
  is_active: boolean;
  owner_id?: number | null;
  status: "DRAFT" | "ACTIVE" | "HIDDEN" | "FLAGGED";
  created_at?: string;
  updated_at?: string;
  CostumeImages?: Array<{
    id: number;
    costume_id: number;
    image_url: string;
    is_primary: boolean;
  }>;
  fulfillmentOverride?: CostumeFulfillmentOverride | null;
};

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
  images: string[];
  fulfillment_override?: CostumeFulfillmentOverrideInput | null;
};

export type DeleteVendorCostumeResult = {
  message: string;
  deleted: boolean;
  archived: boolean;
};

export type ReservationPayment = {
  id: number;
  reservation_ids: number[];
  user_id: number;
  amount: number;
  status: PaymentStatus;
  payment_purpose: "INITIAL_RESERVATION" | "RESERVATION_ADJUSTMENT";
  reservation_adjustment_id?: number | null;
  reservationAdjustment?: ReservationAdjustment | null;
  proof_url?: string | null;
  notes?: string | null;
  provider?: "MANUAL" | "PAYMONGO";
  paymongo_payment_id?: string | null;
  provider_status?: string | null;
  created_at?: string;
};

export type ReservationCustomer = {
  id: number;
  name?: string | null;
  email?: string | null;
};

export type ReservationItem = {
  id: number;
  reservation_id: number;
  costume_id: number;
  quantity: number;
  price_per_day: number;
  pricing_mode: PricingMode;
  package_base_price?: number | null;
  package_included_days?: number | null;
  package_unused_day_discount?: number | null;
  package_extra_day_charge?: number | null;
  subtotal: number;
  Costume?: {
    id: number;
    name: string;
    owner_id?: number | null;
    CostumeImages?: Array<{
      id: number;
      costume_id: number;
      image_url: string;
      is_primary: boolean;
    }>;
  };
};

export type Reservation = {
  id: number;
  user_id: number;
  start_date: string;
  end_date: string;
  total_price: number;
  status: ReservationStatus;
  vendor_status: VendorReservationStatus;
  currency?: string;
  created_at: string;
  User?: ReservationCustomer;
  items?: ReservationItem[];
  payments?: ReservationPayment[];
  fulfillment?: ReservationFulfillment | null;
  adjustments?: ReservationAdjustment[];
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
  return apiFetch<Reservation[]>("/api/vendors/reservations");
}

export function reviewVendorPayment(paymentId: number, status: "APPROVED" | "REJECTED", notes = "") {
  return apiFetch<{ payment: ReservationPayment; reservations: Reservation[] }>("/api/vendors/payments/review", {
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
  return apiFetch<Reservation>(`/api/vendors/reservations/${id}/approve`, {
    method: "POST"
  });
}

export function rejectReservation(id: number) {
  return apiFetch<Reservation>(`/api/vendors/reservations/${id}/reject`, {
    method: "POST"
  });
}

export function requestReservationSurcharge(id: number, payload: VendorReservationSurchargePayload) {
  return apiFetch<Reservation>(`/api/vendors/reservations/${id}/surcharge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export function dispatchReservation(id: number, proof?: File) {
  const form = new FormData();
  if (proof) {
    form.set("proof", proof);
  }
  return apiFetch<{ reservation: Reservation | null; delivery_order: unknown }>(`/api/vendors/reservations/${id}/dispatch`, {
    method: "POST",
    body: proof ? form : undefined
  });
}

export function confirmVendorReturn(id: number, proof?: File) {
  const form = new FormData();
  if (proof) {
    form.set("proof", proof);
  }
  return apiFetch<Reservation>(`/api/vendors/reservations/${id}/confirm-return`, {
    method: "POST",
    body: proof ? form : undefined
  });
}

export function completeReservation(id: number) {
  return apiFetch<Reservation>(`/api/vendors/reservations/${id}/complete`, {
    method: "POST"
  });
}

export function waiveReservationAdjustment(reservationId: number, adjustmentId: number) {
  return apiFetch<Reservation>(`/api/vendors/reservations/${reservationId}/adjustments/${adjustmentId}/waive`, {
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
