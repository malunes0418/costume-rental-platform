import { Costume } from "../models/Costume";
import { ReservationItem } from "../models/ReservationItem";

/** The shop a booking belongs to. A booking only ever holds costumes from one shop. */
export async function shopIdForReservation(reservationId: number): Promise<number | null> {
  const item = await ReservationItem.findOne({
    where: { reservation_id: reservationId },
    include: [{ model: Costume, attributes: ["owner_id"], required: true }]
  });
  const ownerId = Number((item as (ReservationItem & { Costume?: Costume }) | null)?.Costume?.owner_id);
  return ownerId || null;
}
