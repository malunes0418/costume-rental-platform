import { apiFetch } from "./api";
import type { CheckoutMethod } from "./refunds";
import type { EffectiveCostumeFulfillment, CostumeFulfillmentOverride } from "./fulfillment";
import type { PricingMode } from "./pricing";

export type PhotoSlot = "FRONT" | "BACK" | "CLOSE_UP" | "EVERYTHING";

export type CostumeImage = {
  id: number;
  costume_id: number;
  image_url: string;
  is_primary: boolean;
  width?: number | null;
  height?: number | null;
  slot?: PhotoSlot | null;
};

/** What the shop told us about the costume. Anything missing is left off the page, never guessed. */
export type CostumeFacts = {
  height_min_cm?: number | null;
  height_max_cm?: number | null;
  chest_max_cm?: number | null;
  waist_max_cm?: number | null;
  runs_hot?: boolean | number | null;
  box_contents?: string[] | null;
  condition_note?: string | null;
};

export type Costume = {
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
  owner_id?: number | null;
  status?: "DRAFT" | "ACTIVE" | "HIDDEN" | "FLAGGED";
  owner?: {
    id: number;
    name?: string | null;
    VendorProfile?: {
      business_name?: string | null;
      checkout_method?: CheckoutMethod;
    } | null;
  };
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  CostumeImages?: CostumeImage[];
  fulfillmentOverride?: CostumeFulfillmentOverride | null;
  deposit_amount?: number | string | null;
  /** Only on lists asked for with a wear date and booked costumes included. */
  is_free?: boolean | number;
} & CostumeFacts;

export type PaginatedResult<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type CostumeListQuery = Partial<{
  q: string;
  category: string;
  size: string;
  gender: string;
  theme: string;
  ownerId: number;
  sort: "price_asc" | "price_desc";
  page: number;
  pageSize: number;
  priceMin: number;
  priceMax: number;
  /** The day it is worn, as YYYY-MM-DD. */
  wearDate: string;
  includeBooked: boolean;
}>;

export type CostumeBrowseMeta = {
  sizes: string[];
  genders: string[];
  themes: string[];
  priceMin: number;
  priceMax: number;
};

export type CostumeDetailResponse = {
  costume: Costume;
  ratingCount: number;
  avgRating: number | null;
  effective_fulfillment: EffectiveCostumeFulfillment;
  /** How this shop takes payment, after falling back when PayMongo is off. */
  checkout_method: CheckoutMethod;
  /** Zero while deposits are switched off. */
  deposit_due: number;
};

export type Review = {
  id: number;
  costume_id: number;
  user_id: number;
  rating: number;
  comment?: string | null;
  created_at?: string;
  User?: { id: number; name?: string | null; avatar_url?: string | null };
};

function toQueryString(q: Record<string, unknown>) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    usp.set(k, String(v));
  }
  const s = usp.toString();
  return s ? `?${s}` : "";
}

export function listCostumes(query: CostumeListQuery) {
  return apiFetch<PaginatedResult<Costume>>(`/api/costumes${toQueryString(query)}`);
}

export function listCostumeBrowseMeta(
  query: Pick<CostumeListQuery, "q" | "category" | "ownerId" | "wearDate">
) {
  return apiFetch<CostumeBrowseMeta>(`/api/costumes/meta${toQueryString(query)}`);
}

export function getCostume(id: number) {
  return apiFetch<CostumeDetailResponse>(`/api/costumes/${id}`);
}

export function getAvailability(id: number, startDate: string, endDate: string) {
  return apiFetch<{ available: boolean; left: number }>(
    `/api/costumes/${id}/availability${toQueryString({ startDate, endDate })}`
  );
}

/** One random costume that is free and matches the filters, avoiding the ones just shown. */
export function snapCostume(
  query: Pick<CostumeListQuery, "q" | "category" | "size" | "wearDate">,
  exclude: readonly number[] = []
) {
  return apiFetch<{ costume: Costume | null; total: number }>(
    `/api/costumes/snap${toQueryString({ ...query, exclude: exclude.join(",") })}`
  );
}

/** Days on which every copy is already taken. */
export function getBookedDays(id: number, from: string, to: string) {
  return apiFetch<{ from: string; to: string; days: string[] }>(
    `/api/costumes/${id}/booked-days${toQueryString({ from, to })}`
  );
}

export function listCostumeReviews(costumeId: number) {
  return apiFetch<Review[]>(`/api/reviews/costumes/${costumeId}`);
}


export function myReviews() {
  return apiFetch<Review[]>("/api/reviews/my");
}

/** One review per costume: sending another replaces it. */
export function saveReview(costumeId: number, rating: number, comment: string) {
  return apiFetch<Review>("/api/reviews", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ costumeId, rating, comment })
  });
}
