import { Op, Utils, literal, where as sqlWhere, type WhereOptions } from "sequelize";
import type { CostumeListQuery } from "../dto";
import {
  KNOWN_BROWSE_CATEGORIES,
  OTHER_CATEGORY
} from "../constants/costumeCategories";
import { RESERVATION_STATUSES, isBlockingReservationStatus } from "../domain/reservationLifecycle";
import { parseIsoDate } from "../utils/rentalDates";

const { Literal, Where } = Utils;

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/** Raw SQL parts lose their meaning when copied key by key, so they must stay inside Op.and. */
function isRawSql(part: WhereOptions): boolean {
  return part instanceof Literal || part instanceof Where;
}

/**
 * SQL for "enough stock is left for every day in the range".
 * Counts the same reservations as ReservationService.getAvailability, so a
 * costume shown as free here is not refused at booking.
 * Both dates pass parseIsoDate first, so nothing user-typed reaches the SQL.
 */
export function freeBetweenSql(startDate: string, endDate: string): string {
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  if (!start || !end) throw new Error("startDate and endDate must be valid dates");
  if (end < start) throw new Error("endDate must be on or after startDate");
  const statuses = RESERVATION_STATUSES.filter(isBlockingReservationStatus)
    .map((status) => `'${status}'`)
    .join(", ");
  return (
    "`Costume`.`stock` > (SELECT COALESCE(SUM(ri.quantity), 0) FROM reservation_items ri " +
    "JOIN reservations r ON r.id = ri.reservation_id " +
    "WHERE ri.costume_id = `Costume`.`id` " +
    `AND r.status IN (${statuses}) ` +
    `AND r.start_date <= '${end}' AND r.end_date >= '${start}')`
  );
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

  if (query.startDate || query.endDate) {
    andParts.push(literal(freeBetweenSql(query.startDate ?? "", query.endDate ?? "")) as unknown as WhereOptions);
  }

  if (andParts.length === 1 && !isRawSql(andParts[0])) {
    Object.assign(where, andParts[0]);
  } else if (andParts.length > 0) {
    Object.assign(where, { [Op.and]: andParts });
  }

  return where;
}
