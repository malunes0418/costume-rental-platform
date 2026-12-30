import Link from "next/link";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { StatusPill } from "@/components/snap/StatusPill";
import type { Payment, ReservationWithItems } from "@/lib/account";
import { costumeOf, refundSentence, rentalStory } from "@/lib/bookingStatus";
import { mainPhoto } from "@/lib/photo";
import { shopName } from "@/lib/shop";
import { tripFromRange, wordyDay } from "@/lib/wearDate";

/** One rental in a list. The whole row opens it. */
export function RentalRow({ reservation, payments }: { reservation: ReservationWithItems; payments: Payment[] }) {
  const costume = costumeOf(reservation);
  const name = costume?.name ?? "Costume";
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const story = rentalStory(reservation, payments);
  const refund = reservation.refunds?.[0];

  return (
    <article className="relative grid grid-cols-[110px_minmax(0,1fr)] gap-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
      <CostumePhoto photo={mainPhoto(costume)} alt="" className="self-start" />
      <div className="min-w-0">
        <StatusPill tone={story.label.tone}>{story.label.label}</StatusPill>
        <h3 className="m-0 mt-2 break-words text-[23px] leading-[1.05] sm:text-[26px]">
          <Link href={`/reservations/${reservation.id}`} className="no-underline after:absolute after:inset-0 hover:underline">
            {name}
            {trip ? `, ${wordyDay(trip.wear)}` : ""}
          </Link>
        </h3>
        <p className="m-0 mt-2">{refund ? refundSentence(refund, shopName(costume), "RENTER") : story.lead}</p>
      </div>
    </article>
  );
}
