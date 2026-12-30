import type { Payment, ReservationWithItems } from "./account";
import { apiFetch } from "./api";
import type { CostumeImage } from "./costumes";
import type { Dispute, DisputeSide, DisputeStatus } from "./disputes";
import type { PricingMode } from "./pricing";
import type { Refund } from "./refunds";
import type { ReservationStatus } from "./reservationStatus";
import type { Earning, ListingStatus, ShopPayout, VendorPaymentMethod, VendorStatus } from "./vendor";

type Person = { id: number; name?: string | null; email?: string | null };

type ShopPerson = Person & { VendorProfile?: { business_name?: string | null } | null };

export type Paged<T> = { data: T[]; page: number; pageSize: number; total: number };

export type AdminOverview = {
  queues: {
    pendingVendors: number;
    flaggedCostumes: number;
    openReports: number;
    openDisputes: number;
    pendingPayouts: number;
    /** Shops with money ready that isn't in a payout yet. */
    shopsToPay: number;
    refundsToCheck: number;
  };
  week: { rentalsRunning: number; newBookings: number; newCostumes: number };
};

export type AdminUser = Person & { role: string; vendor_status?: VendorStatus; avatar_url?: string | null; created_at?: string };

export type AdminReservation = Omit<ReservationWithItems, "disputes"> & {
  User?: Person;
  shop: Person | null;
  payments: Payment[];
  disputes?: { id: number; subject: string; status: DisputeStatus; created_at?: string }[];
};

export type AdminCostume = {
  id: number;
  name: string;
  description?: string | null;
  category?: string | null;
  category_label?: string | null;
  size?: string | null;
  gender?: string | null;
  theme?: string | null;
  stock: number;
  pricing_mode: PricingMode;
  base_price_per_day?: number | null;
  package_price?: number | null;
  package_included_days?: number | null;
  package_unused_day_discount?: number | null;
  package_extra_day_charge?: number | null;
  deposit_amount?: number | string | null;
  status: ListingStatus;
  is_active?: boolean;
  created_at?: string;
  CostumeImages?: CostumeImage[];
  vendor?: { user_id: number; name?: string; email?: string; business_name?: string } | null;
};

export type AdminShop = {
  id: number;
  user_id: number;
  business_name?: string | null;
  bio?: string | null;
  id_document_url?: string | null;
  review_note?: string | null;
  reviewed_at?: string | null;
  status: VendorStatus;
  created_at?: string;
  User?: { name?: string | null; email?: string | null };
};

export type ReportTarget = "COSTUME" | "USER" | "REVIEW" | "OTHER";

export type AdminReport = {
  id: number;
  target_type: ReportTarget;
  target_id: number;
  reason: string;
  details?: string | null;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  created_at?: string;
  reporter?: Person | null;
  target?: { id: number; name?: string | null; status?: ListingStatus } | null;
};

export type AdminAuditEntry = {
  id: number;
  action: string;
  entity_type: string;
  entity_id: number;
  before_json?: Record<string, unknown> | null;
  after_json?: Record<string, unknown> | null;
  reason?: string | null;
  created_at?: string;
  actor?: Person | null;
};

/** One line in the disputes list. The full story is a Dispute. */
export type AdminDisputeRow = {
  id: number;
  reservation_id: number;
  subject: string;
  status: DisputeStatus;
  created_at?: string;
  decided_at: string | null;
  opened_by: DisputeSide;
  renter: string | null;
  shop: string | null;
  costume: { id: number; name: string; CostumeImages: CostumeImage[] } | null;
  deposit_amount: number;
};

export type DisputeDecision = {
  deposit_to_shop: number;
  rental_refund: number;
  note: string;
  /** Closes the booking even though the costume isn't back. */
  end_booking?: boolean;
};

export type AdminRefund = Refund & {
  costume_name: string | null;
  renter: Person | null;
  shop: Person | null;
  paymongo_payment_id: string | null;
};

export type AdminShopBalance = {
  vendor_id: number;
  name?: string | null;
  email?: string | null;
  business_name?: string | null;
  available_balance: number;
  held_balance: number;
  pending_payout_balance: number;
  paid_total: number;
};

export type AdminPayout = ShopPayout & {
  vendor_id: number;
  payment_method_snapshot?: Partial<VendorPaymentMethod> | null;
  failure_reason?: string | null;
  notes?: string | null;
  vendor?: ShopPerson | null;
};

export type AdminShopMoney = {
  vendor: ShopPerson;
  balances: Pick<AdminShopBalance, "available_balance" | "held_balance" | "pending_payout_balance" | "paid_total">;
  entries: (Omit<Earning, "costume"> & { reservation?: { id: number; end_date: string | null } | null })[];
  payouts: AdminPayout[];
  payment_methods: VendorPaymentMethod[];
};

export type AdminPlatformSettings = {
  platform_fee_rate: number;
  feature_flags: { deposits_enabled: boolean };
};

type PageQuery = { q?: string; page?: number; pageSize?: number };

function qs(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const send = (method: "POST" | "PATCH", body: unknown = {}): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body)
});

export const adminGetOverview = () => apiFetch<AdminOverview>("/api/admin/overview");

// Rentals
export const adminListReservations = () => apiFetch<AdminReservation[]>("/api/admin/reservations");
export const adminGetReservation = (id: number) => apiFetch<AdminReservation>(`/api/admin/reservations/${id}`);
export const adminMoveReservation = (id: number, status: ReservationStatus) =>
  apiFetch(`/api/admin/reservations/${id}/status`, send("PATCH", { status }));

// Costumes and reports
export const adminListCostumes = (query: PageQuery & { status?: ListingStatus | ""; sort?: string }) =>
  apiFetch<Paged<AdminCostume>>(`/api/admin/inventory${qs(query)}`);
export const adminSetCostumeStatus = (id: number, status: ListingStatus, reason?: string) =>
  apiFetch(`/api/admin/costumes/${id}/status`, send("PATCH", { status, reason }));
export const adminSetCostumeStatuses = (ids: number[], status: ListingStatus, reason?: string) =>
  apiFetch<{ updated: number }>("/api/admin/inventory/bulk-status", send("POST", { ids, status, reason }));
export const adminListReports = (query: PageQuery) =>
  apiFetch<Paged<AdminReport>>(`/api/admin/moderation/queue${qs({ tab: "reports", status: "OPEN", ...query })}`);
export const adminCreateReport = (input: { target_type: ReportTarget; target_id: number; reason: string; details?: string }) =>
  apiFetch<AdminReport>("/api/admin/moderation/reports", send("POST", input));
export const adminCloseReport = (
  id: number,
  input: { status: "RESOLVED" | "DISMISSED"; resolution_note?: string; costume_status?: ListingStatus }
) => apiFetch(`/api/admin/moderation/reports/${id}/resolve`, send("PATCH", input));

// Shops
export const adminListWaitingShops = () => apiFetch<AdminShop[]>("/api/admin/vendors/pending");
export const adminListShops = () => apiFetch<AdminShop[]>("/api/admin/vendors");
export const adminApproveShop = (userId: number) => apiFetch(`/api/admin/vendors/${userId}/approve`, send("POST"));
export const adminTurnDownShop = (userId: number, note: string) =>
  apiFetch(`/api/admin/vendors/${userId}/reject`, send("POST", { review_note: note }));

// Users
export const adminListUsers = () => apiFetch<AdminUser[]>("/api/admin/users");
export const adminSetRole = (userId: number, role: "USER" | "ADMIN") =>
  apiFetch(`/api/admin/users/${userId}/role`, send("PATCH", { role }));

// Disputes
export const adminListDisputes = (query: PageQuery & { status?: DisputeStatus | "ALL" }) =>
  apiFetch<Paged<AdminDisputeRow>>(`/api/admin/disputes${qs(query)}`);
export const adminGetDispute = (id: number) => apiFetch<Dispute>(`/api/admin/disputes/${id}`);
export const adminOpenDispute = (reservationId: number, subject: string) =>
  apiFetch<Dispute>("/api/admin/disputes", send("POST", { reservation_id: reservationId, subject }));
export const adminSetDisputeStatus = (id: number, status: DisputeStatus) =>
  apiFetch<Dispute>(`/api/admin/disputes/${id}/status`, send("PATCH", { status }));
export const adminReplyToDispute = (id: number, body: string, internal: boolean) =>
  apiFetch<Dispute>(`/api/admin/disputes/${id}/messages`, send("POST", { body, internal }));
export const adminDecideDispute = (id: number, decision: DisputeDecision) =>
  apiFetch<Dispute>(`/api/admin/disputes/${id}/decision`, send("POST", decision));

// Refunds
export const adminListRefunds = (view: "attention" | "all") =>
  apiFetch<AdminRefund[]>(`/api/admin/refunds${qs({ view })}`);
export const adminRetryRefund = (id: number) => apiFetch<Refund>(`/api/admin/refunds/${id}/retry`, send("POST"));
export const adminSettleRefund = (id: number, note: string) =>
  apiFetch<Refund>(`/api/admin/refunds/${id}/settle`, send("POST", { note }));

// Payouts
export const adminListBalances = (query: PageQuery & { owed?: boolean }) =>
  apiFetch<Paged<AdminShopBalance>>(`/api/admin/payouts/balances${qs(query)}`);
export const adminListPayouts = (query: PageQuery & { status?: AdminPayout["status"] }) =>
  apiFetch<Paged<AdminPayout>>(`/api/admin/payouts${qs(query)}`);
export const adminGetShopMoney = (vendorId: number) =>
  apiFetch<AdminShopMoney>(`/api/admin/payouts/vendors/${vendorId}`);
export const adminCreatePayout = (input: { vendor_id: number; payment_method_id?: number; notes?: string }) =>
  apiFetch<AdminPayout>("/api/admin/payouts", send("POST", input));
export const adminMarkPayoutPaid = (id: number, notes?: string) =>
  apiFetch<AdminPayout>(`/api/admin/payouts/${id}/paid`, send("POST", { notes }));
export const adminMarkPayoutFailed = (id: number, reason: string) =>
  apiFetch<AdminPayout>(`/api/admin/payouts/${id}/failed`, send("POST", { failure_reason: reason }));
export const adminHoldEarning = (id: number, hold: boolean) =>
  apiFetch(`/api/admin/payouts/entries/${id}/${hold ? "hold" : "release"}`, send("POST"));

// Audit and settings
export const adminListAudit = (query: PageQuery) => apiFetch<Paged<AdminAuditEntry>>(`/api/admin/audit${qs(query)}`);
export const adminGetSettings = () => apiFetch<AdminPlatformSettings>("/api/admin/settings");
export const adminUpdateSettings = (input: Partial<AdminPlatformSettings>) =>
  apiFetch<AdminPlatformSettings>("/api/admin/settings", send("PATCH", input));
