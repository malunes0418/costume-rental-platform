import type { PaginatedResult } from "./common.dto";
import type { CostumeAttributes } from "../models/Costume";
import type { CostumeImageAttributes } from "../models/CostumeImage";

/** Query for `GET /costumes`. */
export interface CostumeListQuery {
  q?: string;
  category?: string;
  size?: string;
  gender?: string;
  theme?: string;
  ownerId?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
  priceMin?: number;
  priceMax?: number;
  /** The day the costume is worn (`YYYY-MM-DD`). Keeps only costumes free from the day before to the day after. */
  wearDate?: string;
  /** With `wearDate`, also lists costumes that are taken, after the free ones, marked `is_free: 0`. */
  includeBooked?: boolean;
}

/** Query for `GET /costumes/:id/availability`. */
export interface CostumeAvailabilityQuery {
  startDate: string;
  endDate: string;
}

/** Sequelize includes nested images under pluralized model name. */
export interface CostumeWithImages extends CostumeAttributes {
  CostumeImages?: CostumeImageAttributes[];
}

export type CostumeListResponse = PaginatedResult<CostumeWithImages>;

export interface CostumeDetailResponse {
  costume: CostumeWithImages;
  ratingCount: number;
  avgRating: number | null;
}

export interface CostumeAvailabilityResponse {
  available: boolean;
  left: number;
}

export interface CostumeBookedDaysResponse {
  from: string;
  to: string;
  days: string[];
}
