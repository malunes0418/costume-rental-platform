import { Op, literal, type Transaction } from "sequelize";
import { RESERVATION_STATUSES, isBlockingReservationStatus } from "../domain/reservationLifecycle";
import { Reservation } from "../models/Reservation";
import { ReservationItem } from "../models/ReservationItem";
import { eachIsoDay, isIsoDate } from "../utils/rentalDates";

export const BLOCKING_RESERVATION_STATUSES = RESERVATION_STATUSES.filter(isBlockingReservationStatus);

type BookedRange = {
  start_date: string | null;
  end_date: string | null;
  items?: Array<Pick<ReservationItem, "quantity">>;
};

/** How many copies are out on each day. Two short bookings on different days never add up. */
export function countBookedByDay(reservations: BookedRange[], from: string, to: string): Map<string, number> {
  const booked = new Map<string, number>(eachIsoDay(from, to).map((day) => [day, 0]));
  for (const reservation of reservations) {
    if (!reservation.start_date || !reservation.end_date) continue;
    const quantity = (reservation.items ?? []).reduce((sum, item) => sum + Number(item.quantity), 0);
    const start = reservation.start_date > from ? reservation.start_date : from;
    const end = reservation.end_date < to ? reservation.end_date : to;
    if (start > end) continue;
    for (const day of eachIsoDay(start, end)) {
      booked.set(day, (booked.get(day) ?? 0) + quantity);
    }
  }
  return booked;
}

export async function loadBookedByDay(costumeId: number, from: string, to: string, transaction?: Transaction) {
  const reservations = await Reservation.findAll({
    attributes: ["id", "start_date", "end_date"],
    include: [
      {
        model: ReservationItem,
        as: "items",
        attributes: ["id", "quantity"],
        where: { costume_id: costumeId }
      }
    ],
    where: {
      status: { [Op.in]: BLOCKING_RESERVATION_STATUSES },
      start_date: { [Op.lte]: to },
      end_date: { [Op.gte]: from }
    },
    transaction
  });
  return countBookedByDay(reservations as unknown as BookedRange[], from, to);
}

export function peakBooked(booked: Map<string, number>) {
  return Math.max(0, ...booked.values());
}

/**
 * SQL that is true when at least one copy is free on every day of the window.
 * It applies the same per-day rule as `countBookedByDay`, so browse and checkout agree.
 */
export function freeDuringSql(startDate: string, endDate: string): string {
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
    throw new Error("Dates must be valid");
  }
  const statuses = BLOCKING_RESERVATION_STATUSES.map((status) => `'${status}'`).join(", ");
  const days = eachIsoDay(startDate, endDate).map(
    (day) => `(SELECT COALESCE(SUM(ri.quantity), 0)
      FROM reservation_items ri
      JOIN reservations r ON r.id = ri.reservation_id
      WHERE ri.costume_id = \`Costume\`.\`id\`
        AND r.status IN (${statuses})
        AND r.start_date <= '${day}' AND r.end_date >= '${day}') < \`Costume\`.\`stock\``
  );
  return `(${days.join(" AND ")})`;
}

export function freeDuring(startDate: string, endDate: string) {
  return literal(freeDuringSql(startDate, endDate));
}
