import { Op } from "sequelize";
import { Payment } from "../models/Payment";
import type { Reservation } from "../models/Reservation";

/** Payments list their bookings in a JSON column, so match them up here. Newest first. */
export async function paymentsForReservations(reservations: Pick<Reservation, "id" | "user_id">[]) {
  const userIds = [...new Set(reservations.map((reservation) => Number(reservation.user_id)).filter(Boolean))];
  const payments = userIds.length
    ? await Payment.findAll({
        where: { user_id: { [Op.in]: userIds } },
        include: [{ association: "reservationAdjustment", required: false }],
        order: [["created_at", "DESC"]]
      })
    : [];

  return (reservationId: number) =>
    payments
      .filter(
        (payment) =>
          Array.isArray(payment.reservation_ids) &&
          payment.reservation_ids.some((id) => Number(id) === Number(reservationId))
      )
      .map((payment) => ({
        ...payment.toJSON(),
        proof_url: payment.proof_url ? `/api/payments/${payment.id}/proof` : null
      }));
}
