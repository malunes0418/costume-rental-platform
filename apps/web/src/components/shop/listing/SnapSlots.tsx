"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import { Sparkle } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import type { PhotoSlot } from "@/lib/costumes";
import { MAX_PHOTOS, PHOTO_SLOTS, snapAdvice, type DraftPhoto } from "@/lib/listingDraft";
import { photoLight } from "@/lib/photoLight";
import { cn } from "@/lib/utils";
import { uploadListingPhoto } from "@/lib/vendor";

type SnapSlotsProps = {
  photos: DraftPhoto[];
  onChange: (update: (photos: DraftPhoto[]) => DraftPhoto[]) => void;
  /** Called with 1 when an upload starts and -1 when it ends, so nothing is saved without its photo. */
  onUploads: (change: 1 | -1) => void;
};

const EXTRA = "EXTRA";

/** Front, back, close-up and everything, then as many more as a shop likes. */
export function SnapSlots({ photos, onChange, onUploads }: SnapSlotsProps) {
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const [adding, setAdding] = useState<string[]>([]);
  const front = photos.find((photo) => photo.slot === "FRONT");
  const advice = front ? snapAdvice(front) : null;
  const extras = photos.filter((photo) => !photo.slot);

  async function add(files: File[], slot: PhotoSlot | null) {
    const key = slot ?? EXTRA;
    const room = MAX_PHOTOS - photos.length;
    const picked = slot ? files.slice(0, 1) : files.slice(0, room);
    if (!picked.length) return;
    if (picked.length < files.length && !slot) toast(`A costume can have ${MAX_PHOTOS} photos, so we added the first ${picked.length}.`);
    setAdding((list) => [...list, key]);
    onUploads(1);
    try {
      for (const file of picked) {
        const [stored, light] = await Promise.all([uploadListingPhoto(file), photoLight(file)]);
        const photo: DraftPhoto = { ...stored, slot, light };
        onChange((list) => [...(slot ? list.filter((row) => row.slot !== slot) : list), photo]);
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That photo didn't upload. Try again.");
    } finally {
      setAdding((list) => list.filter((row) => row !== key));
      onUploads(-1);
    }
  }

  const picker = (key: string, slot: PhotoSlot | null, label: string) => (
    <input
      ref={(node) => {
        inputs.current[key] = node;
      }}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple={!slot}
      tabIndex={-1}
      aria-label={label}
      data-testid={slot === "FRONT" ? "costume-image-input" : undefined}
      className="sr-only"
      onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        void add(files, slot);
      }}
    />
  );

  const remove = (photo: DraftPhoto) => onChange((list) => list.filter((row) => row !== photo));

  return (
    <div className="grid grid-cols-1 gap-5">
      <h2 className="sr-only">Photos</h2>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-3.5 gap-y-6 p-0 sm:grid-cols-4">
        {PHOTO_SLOTS.map(({ slot, title, hint }) => {
          const photo = photos.find((row) => row.slot === slot);
          const busy = adding.includes(slot);
          return (
            <li key={slot} className="min-w-0">
              {picker(slot, slot, `${title} photo`)}
              {photo && !busy ? (
                <CostumePhoto photo={photo} alt={`${title} of the costume`} />
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => inputs.current[slot]?.click()}
                  className={cn(
                    "grid aspect-[4/5] w-full place-content-center justify-items-center gap-2.5 rounded-xl border-0 bg-cream p-3 font-bold hover:enabled:bg-[#ffe6b5]",
                    busy && "animate-pulse"
                  )}
                >
                  <Sparkle className="size-9 text-gold" />
                  {busy ? "Adding" : "Add a snap"}
                </button>
              )}
              <h3 className="m-0 pt-2.5 text-[21px]">{title}</h3>
              {photo && !busy ? (
                <span className="flex flex-wrap gap-x-4">
                  <button type="button" className="text-link border-0 bg-transparent p-0" onClick={() => inputs.current[slot]?.click()}>
                    Snap again
                  </button>
                  <button
                    type="button"
                    className="text-link border-0 bg-transparent p-0"
                    aria-label={`Remove the ${title.toLowerCase()} photo`}
                    onClick={() => remove(photo)}
                  >
                    Remove
                  </button>
                </span>
              ) : (
                <p className="m-0 text-muted-foreground">{hint}</p>
              )}
            </li>
          );
        })}
      </ul>

      {advice ? (
        <div role="status" className="rounded-3xl bg-tile px-5 py-5 sm:px-6">
          <h3 className="m-0 text-[23px]">{advice.title}</h3>
          <dl className="m-0 mt-3 grid gap-1.5">
            {advice.rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3">
                <dt className="font-bold">{row.label}</dt>
                <dd className="m-0">{row.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <div>
        {picker(EXTRA, null, "More photos")}
        {extras.length ? (
          <ul className="m-0 mb-3 flex list-none flex-wrap gap-3 p-0">
            {extras.map((photo, index) => (
              <li key={photo.image_url} className="w-[92px]">
                <CostumePhoto photo={photo} alt={`Extra photo ${index + 1}`} />
                <button
                  type="button"
                  className="text-link border-0 bg-transparent p-0"
                  aria-label={`Remove extra photo ${index + 1}`}
                  onClick={() => remove(photo)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {photos.length < MAX_PHOTOS ? (
          <button
            type="button"
            disabled={adding.includes(EXTRA)}
            onClick={() => inputs.current[EXTRA]?.click()}
            className="text-link border-0 bg-transparent p-0"
          >
            {adding.includes(EXTRA) ? "Adding" : "Add more photos"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
