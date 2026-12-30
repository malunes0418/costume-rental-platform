"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Sparkle } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { ReservationWithItems } from "@/lib/account";
import { costumeOf } from "@/lib/bookingStatus";
import { saveReview } from "@/lib/costumes";
import { mainPhoto } from "@/lib/photo";
import { shopName } from "@/lib/shop";
import { tripFromRange, wordyDay } from "@/lib/wearDate";

export function RateIt({ reservation, onSaved }: { reservation: ReservationWithItems; onSaved: () => void }) {
  const costume = costumeOf(reservation);
  const trip = tripFromRange(reservation.start_date, reservation.end_date);
  const [rating, setRating] = useState(0);
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);

  if (!costume) return null;

  async function save() {
    setBusy(true);
    try {
      await saveReview(costume!.id, rating, words.trim());
      toast("Thanks. The next person will read that.");
      onSaved();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <section>
      <h2 className="m-0 pb-3.5 text-[30px] leading-[1.05]">How was being {costume.name}?</h2>
      <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5">
        <CostumePhoto photo={mainPhoto(costume)} alt={`${costume.name} costume`} className="self-start" />
        <div className="min-w-0">
          <p className="m-0 mb-2">
            {trip ? `${wordyDay(trip.wear)}, from ` : "From "}
            {shopName(costume)}. Returned and closed.
          </p>
          <div role="group" aria-label="Your rating" className="-ml-1.5 flex">
            {[1, 2, 3, 4, 5].map((step) => (
              <button
                key={step}
                type="button"
                aria-label={`${step} out of 5`}
                aria-pressed={step === rating}
                onClick={() => setRating(step)}
                className="grid size-11 place-items-center border-0 bg-transparent p-0 sm:size-12"
              >
                <Sparkle outlined className={step <= rating ? "size-9 text-gold" : "size-9 text-white"} />
              </button>
            ))}
          </div>
          {rating ? (
            <div className="mt-2 grid gap-3">
              <Textarea
                aria-label="Say something about it"
                value={words}
                maxLength={1000}
                onChange={(event) => setWords(event.target.value)}
                placeholder="How did it fit? What should the next person know?"
              />
              <Button className="justify-self-start" disabled={busy} onClick={save}>
                {busy ? "Saving" : "Post it"}
              </Button>
            </div>
          ) : (
            <p className="m-0 mt-1.5 font-bold">Tap to rate it</p>
          )}
          <Link href={`/costumes/${costume.id}`} className="text-link mt-1">
            Rent it again
          </Link>
        </div>
      </div>
    </section>
  );
}
