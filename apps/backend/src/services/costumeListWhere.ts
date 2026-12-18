import { Op, literal, where as sqlWhere, type WhereOptions } from "sequelize";
import type { CostumeListQuery } from "../dto";
import {
  KNOWN_BROWSE_CATEGORIES,
  OTHER_CATEGORY
} from "../constants/costumeCategories";

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildCostumeListWhere(query: CostumeListQuery): WhereOptions {
  const where: WhereOptions = { is_active: true, status: "ACTIVE" };
  const andParts: WhereOptions[] = [];

  const q = query.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    andParts.push({
      [Op.or]: [
        { name: { [Op.like]: pattern } },
        { theme: { [Op.like]: pattern } },
        { category: { [Op.like]: pattern } }
      ]
    });
  }

  if (query.category === OTHER_CATEGORY) {
    andParts.push({
      [Op.or]: [
        { category: OTHER_CATEGORY },
        { category: { [Op.notIn]: [...KNOWN_BROWSE_CATEGORIES] } },
        { category: { [Op.is]: null } }
      ]
    });
  } else if (query.category) {
    Object.assign(where, { category: query.category });
  }

  if (query.size) Object.assign(where, { size: query.size });
  if (query.gender) Object.assign(where, { gender: query.gender });
  if (query.theme) Object.assign(where, { theme: query.theme });
  if (query.ownerId !== undefined) Object.assign(where, { owner_id: query.ownerId });

  const priceExpr = literal(
    "CASE WHEN pricing_mode = 'PACKAGE' THEN COALESCE(package_price, 0) ELSE COALESCE(base_price_per_day, 0) END"
  );
  if (query.priceMin !== undefined && Number.isFinite(query.priceMin)) {
    andParts.push(sqlWhere(priceExpr, { [Op.gte]: query.priceMin }));
  }
  if (query.priceMax !== undefined && Number.isFinite(query.priceMax)) {
    andParts.push(sqlWhere(priceExpr, { [Op.lte]: query.priceMax }));
  }

  if (andParts.length === 1) {
    Object.assign(where, andParts[0]);
  } else if (andParts.length > 1) {
    Object.assign(where, { [Op.and]: andParts });
  }

  return where;
}
