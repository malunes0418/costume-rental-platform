"use client";

import { useEffect, useState } from "react";

import { DateTrio } from "@/components/snap/DateTrio";
import { isWearable } from "@/components/snap/WearCalendar";
import { WearPicker } from "@/components/snap/WearPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ReservationWithItems } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { changeCartItem } from "@/lib/cartEdit";
import { getBookedDays } from "@/lib/costumes";
import {
  addDays,
  daysBetween,
  firstWearDay,
  manilaToday,
  shortDay,
  suggestedWearDay,
  tripFor,
  tripFromRange,
  type IsoDay
} from "@/lib/wearDate";

type DatesDialogProps = {
  reservation: ReservationWithItems;
  onClose: () => void;
  onSaved: () => Promise<void>;
};

export function DatesDialog({ reservation, onClose, onSaved }: DatesDialogProps) {
  const item = reservation.items?.[0];
  const costumeId = item?.costume_id;
  const current = tripFromRange(reservation.start_date, reservation.end_date);
  const stillAhead = current && current.wear >= firstWearDay();
  const [wear, setWear] = useState<IsoDay>(stillAhead ? current.wear : suggestedWearDay());
  const [wearDays, setWearDays] = useState(stillAhead ? daysBetween(current.wear, current.wearUntil) + 1 : 1);
  const [taken, setTaken] = useState<ReadonlySet<IsoDay>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!costumeId) return;
    let cancelled = false;
    const today = manilaToday();
    getBookedDays(costumeId, today, addDays(today, 180))
      .then(({ days }) => {
        if (!cancelled) setTaken(new Set(days));
      })
      .catch(() => {
        // The save checks the days again, so the calendar can open without them.
      });
    return () => {
      cancelled = true;
    };
  }, [costumeId]);

  const trip = tripFor(wear, wearDays);
  const free = isWearable(wear, taken, wearDays);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await changeCartItem(reservation, { startDate: trip.arrives, endDate: trip.sendBack });
      await onSaved();
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof ApiError || failure instanceof Error ? failure.message : "That didn't save.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-[430px]">
        <DialogHeader>
          <DialogTitle>When are you {item?.Costume?.name ?? "wearing it"}?</DialogTitle>
          <DialogDescription className="sr-only">Pick the day you wear it.</DialogDescription>
        </DialogHeader>
        <WearPicker
          wear={wear}
          wearDays={wearDays}
          takenDays={taken}
          onPick={(day) => {
            setWear(day);
            if (!isWearable(day, taken, wearDays)) setWearDays(1);
          }}
          onWearDays={setWearDays}
        />
        <DateTrio trip={trip} wording="short" />
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={!free || busy} onClick={save}>
          {free ? `Wear it ${shortDay(wear)}` : `Booked on ${shortDay(wear)}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
