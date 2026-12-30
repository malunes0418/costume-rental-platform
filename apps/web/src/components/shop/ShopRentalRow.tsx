import Link from "next/link";

import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { StatusPill } from "@/components/snap/StatusPill";
import { costumeOf } from "@/lib/bookingStatus";
import { mainPhoto } from "@/lib/photo";
import { shopLabel, shopNews, shortName } from "@/lib/shopDesk";
import type { ShopReservation } from "@/lib/vendor";
import { tripFromRange, wordyDay } from "@/lib/wearDate";

/** One booking in a list. The whole row opens it. */
export function ShopRentalRow({ reservation }: { reservation: ShopReservation }) {
  const costume = costumeOf(reservation);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const label = shopLabel(reservation);

  return (
    <article className="relative grid grid-cols-[92px_minmax(0,1fr)] gap-4 border-b border-line pb-5">
      <CostumePhoto photo={mainPhoto(costume)} alt="" className="self-start" />
      <div className="min-w-0">
        <StatusPill tone={label.tone}>{label.label}</StatusPill>
        <h3 className="m-0 mt-2 break-words text-[23px] leading-[1.05]">
          <Link
            href={`/vendor/reservations/${reservation.id}`}
            className="no-underline after:absolute after:inset-0 hover:underline"
          >
            {costume?.name ?? "Costume"}
          </Link>
        </h3>
        <p className="m-0 mt-1.5 font-semibold">
          {shortName(reservation.User?.name)}
          {trip ? `, ${wordyDay(trip.wear)}` : ""}
        </p>
        <p className="m-0">{shopNews(reservation)}</p>
      </div>
    </article>
  );
}
