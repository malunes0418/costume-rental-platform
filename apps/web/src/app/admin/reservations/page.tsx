"use client";

import { useState } from "react";

import { Pager, TeamList } from "@/components/admin/TeamList";
import { TeamRow } from "@/components/admin/TeamRow";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { Input } from "@/components/ui/input";
import { adminListReservations, type AdminReservation } from "@/lib/admin";
import { amountPaid, costumeOf } from "@/lib/bookingStatus";
import { formatPeso } from "@/lib/money";
import { mainPhoto } from "@/lib/photo";
import { rentalGroup, teamLabel, type RentalGroup } from "@/lib/teamDesk";
import { useLoaded } from "@/lib/useLoaded";
import { tripFromRange, wordyDay } from "@/lib/wearDate";

type View = "all" | RentalGroup;
const PAGE = 20;

function RentalRow({ reservation }: { reservation: AdminReservation }) {
  const costume = costumeOf(reservation);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  return (
    <TeamRow
      picture={
        <span className="block w-[84px]">
          <CostumePhoto photo={mainPhoto(costume)} alt="" />
        </span>
      }
      title={costume?.name ?? "Costume"}
      href={`/admin/reservations/${reservation.id}`}
      label={teamLabel(reservation)}
    >
      <p className="m-0">
        {reservation.User?.name ?? "Someone"}, from {reservation.shop?.name ?? "a shop"}
      </p>
      <p className="m-0 text-muted-foreground">
        {trip ? `${wordyDay(trip.wear)}, ` : ""}
        {formatPeso(amountPaid(reservation))}. Booking {reservation.id}
      </p>
    </TeamRow>
  );
}

export default function TeamRentalsPage() {
  const list = useLoaded("rentals", adminListReservations);
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const rentals = list.data ?? [];
  const term = search.trim().toLowerCase();
  const count = (group: RentalGroup) => rentals.filter((row) => rentalGroup(row.status) === group).length;
  const found = rentals.filter(
    (row) =>
      (view === "all" || rentalGroup(row.status) === view) &&
      (!term ||
        String(row.id) === term ||
        [costumeOf(row)?.name, row.User?.name, row.User?.email, row.shop?.name].some((text) =>
          text?.toLowerCase().includes(term)
        ))
  );

  return (
    <>
      <Stage tone="ink" title="Rentals" />
      <main className="shell shell-narrow pb-16 pt-4">
        <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_288px] lg:items-center">
          <Tabs
            heading
            label="Rentals"
            value={view}
            onChange={(next) => {
              setView(next);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All", count: rentals.length },
              { value: "waiting", label: "Not confirmed", count: count("waiting") },
              { value: "running", label: "Running", count: count("running") },
              { value: "finished", label: "Finished", count: count("finished") },
              { value: "stopped", label: "Cancelled", count: count("stopped") }
            ]}
          />
          <Input
            type="search"
            aria-label="Find a rental"
            placeholder="Costume, person or number"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <TeamList
          list={list}
          rows={found.slice((page - 1) * PAGE, page * PAGE)}
          empty={term ? "No rental like that." : "No rentals here."}
        >
          {(reservation) => <RentalRow key={reservation.id} reservation={reservation} />}
        </TeamList>
        <Pager page={page} pageSize={PAGE} total={found.length} onPage={setPage} />
      </main>
    </>
  );
}
