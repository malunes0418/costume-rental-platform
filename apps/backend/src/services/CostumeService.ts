import type { Request } from "express";
import { literal, type ProjectionAlias } from "sequelize";
import type { CostumeListQuery } from "../dto";
import { Costume } from "../models/Costume";
import { CostumeImage } from "../models/CostumeImage";
import { Review } from "../models/Review";
import { VendorProfile } from "../models/VendorProfile";
import { getPagination } from "../utils/pagination";
import { depositDue, effectiveCheckoutMethod } from "./checkoutTerms";
import { FulfillmentService } from "./FulfillmentService";
import { buildCostumeListWhere } from "./costumeListWhere";
import { freeDuring } from "./costumeAvailability";
import { parseIsoDate, rentalWindowForWearDate } from "../utils/rentalDates";

export const SHOP_NAME = {
  association: "owner",
  attributes: ["id", "name"],
  include: [{ model: VendorProfile, attributes: ["business_name", "checkout_method"] }]
};

export class CostumeService {
  private fulfillmentService = new FulfillmentService();

  private costumeListQueryFromRequestQuery(q: Request["query"]): CostumeListQuery {
    const { q: search, category, size, gender, theme, ownerId, sort, page, pageSize, priceMin, priceMax, wearDate, includeBooked } =
      q;
    const str = (v: unknown) => (typeof v === "string" ? v : undefined);
    const num = (v: unknown) => (v !== undefined && v !== "" && v !== null ? Number(v) : undefined);
    const finite = (v: unknown) => {
      const n = num(v);
      return n !== undefined && Number.isFinite(n) ? n : undefined;
    };
    return {
      q: str(search),
      category: str(category),
      size: str(size),
      gender: str(gender),
      theme: str(theme),
      ownerId: num(ownerId),
      sort: str(sort),
      page: num(page),
      pageSize: num(pageSize),
      priceMin: finite(priceMin),
      priceMax: finite(priceMax),
      wearDate: wearDate ? parseIsoDate(wearDate, "Wear date") : undefined,
      includeBooked: includeBooked === "1" || includeBooked === "true"
    };
  }

  async browseMetaFromRequestQuery(q: Request["query"]) {
    const query = this.costumeListQueryFromRequestQuery(q);
    return this.browseMeta({ q: query.q, category: query.category, ownerId: query.ownerId, wearDate: query.wearDate });
  }

  async browseMeta(query: Pick<CostumeListQuery, "q" | "category" | "ownerId" | "wearDate">) {
    const rows = await Costume.findAll({
      where: buildCostumeListWhere(query),
      attributes: ["size", "gender", "theme", "pricing_mode", "package_price", "base_price_per_day"],
      raw: true
    });
    const sizes = new Set<string>();
    const genders = new Set<string>();
    const themes = new Set<string>();
    const prices: number[] = [];
    for (const row of rows as unknown as Array<Record<string, unknown>>) {
      if (typeof row.size === "string" && row.size.trim()) sizes.add(row.size);
      if (typeof row.gender === "string" && row.gender.trim()) genders.add(row.gender);
      if (typeof row.theme === "string" && row.theme.trim()) themes.add(row.theme);
      const amount =
        row.pricing_mode === "PACKAGE" ? Number(row.package_price) : Number(row.base_price_per_day);
      if (Number.isFinite(amount)) prices.push(amount);
    }
    const priceMin = prices.length ? Math.floor(Math.min(...prices)) : 0;
    const priceMax = prices.length ? Math.ceil(Math.max(...prices)) : 10000;
    return {
      sizes: [...sizes].sort(),
      genders: [...genders].sort(),
      themes: [...themes].sort(),
      priceMin,
      priceMax: Math.max(priceMax, priceMin)
    };
  }

  async listFromRequestQuery(query: Request["query"]) {
    return this.list(this.costumeListQueryFromRequestQuery(query));
  }

  async list(query: CostumeListQuery) {
    const where = buildCostumeListWhere(query);
    const { offset, limit, page, pageSize } = getPagination(query.page, query.pageSize);
    const order: any[] = [];
    let attributes: { include: ProjectionAlias[] } | undefined;
    if (query.wearDate && query.includeBooked) {
      const { startDate, endDate } = rentalWindowForWearDate(query.wearDate);
      const isFree = freeDuring(startDate, endDate);
      attributes = { include: [[isFree, "is_free"]] };
      order.push([isFree, "DESC"]);
    }
    if (query.sort === "price_asc") {
      order.push([literal("CASE WHEN pricing_mode = 'PACKAGE' THEN package_price ELSE base_price_per_day END"), "ASC"]);
    } else if (query.sort === "price_desc") {
      order.push([literal("CASE WHEN pricing_mode = 'PACKAGE' THEN package_price ELSE base_price_per_day END"), "DESC"]);
    }
    else order.push(["created_at", "DESC"]);
    const { rows, count } = await Costume.findAndCountAll({
      where,
      attributes,
      include: [{ model: CostumeImage }, SHOP_NAME],
      distinct: true,
      offset,
      limit,
      order
    });
    return { data: rows, page, pageSize, total: count };
  }

  /** Picks one costume at random that matches the filters, avoiding the ones just shown when it can. */
  async snapFromRequestQuery(q: Request["query"], random: () => number = Math.random) {
    const query = { ...this.costumeListQueryFromRequestQuery(q), includeBooked: false };
    const seen = new Set(
      (typeof q.exclude === "string" ? q.exclude.split(",") : []).map(Number).filter(Number.isInteger)
    );
    const rows = await Costume.findAll({ where: buildCostumeListWhere(query), attributes: ["id"], raw: true });
    const ids = rows.map((row) => Number(row.id));
    const unseen = ids.filter((id) => !seen.has(id));
    const pool = unseen.length ? unseen : ids;
    if (!pool.length) return { costume: null, total: 0 };
    const costume = await Costume.findByPk(pool[Math.floor(random() * pool.length)], {
      include: [{ model: CostumeImage }, SHOP_NAME]
    });
    return { costume, total: ids.length };
  }

  async getByIdFromParams(params: Request["params"]) {
    return this.getById(Number(params.id));
  }

  async getById(id: number) {
    const costume = await Costume.findOne({
      where: { id, is_active: true, status: "ACTIVE" },
      include: [
        CostumeImage,
        SHOP_NAME,
        { association: "fulfillmentOverride" }
      ]
    });
    if (!costume) {
      throw new Error("Costume not found");
    }
    const reviews = await Review.findAll({ where: { costume_id: id } });
    const ratingCount = reviews.length;
    const ratingSum = reviews.reduce((s, r) => s + r.rating, 0);
    const avgRating = ratingCount > 0 ? ratingSum / ratingCount : null;
    const effective_fulfillment = await this.fulfillmentService.getEffectiveCostumeFulfillment(costume);
    const shop = (costume as Costume & { owner?: { VendorProfile?: VendorProfile } }).owner;
    return {
      costume,
      ratingCount,
      avgRating,
      effective_fulfillment,
      checkout_method: effectiveCheckoutMethod(shop?.VendorProfile?.checkout_method),
      deposit_due: await depositDue([{ Costume: costume }])
    };
  }
}
