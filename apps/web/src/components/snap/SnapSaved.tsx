"use client";

import { toast, type ExternalToast } from "sonner";

import { SnapHand } from "@/components/snap/art";

/** The photo they just took, held up by the hand. */
function SavedPrint({ url }: { url: string }) {
  return (
    <span aria-hidden="true" className="relative block h-14 w-[66px] shrink-0">
      <span className="absolute left-0.5 top-1 block w-[38px] -rotate-6 rounded-md bg-white p-0.5">
        <span
          className="block aspect-[4/5] rounded-[4px] bg-tile bg-cover bg-center"
          style={{ backgroundImage: `url("${url}")` }}
        />
      </span>
      <SnapHand className="absolute left-[34px] top-2 h-12 origin-[15%_100%] animate-hand-snap [animation-delay:.25s] [animation-fill-mode:both]" />
    </span>
  );
}

/** Says a handover photo is in, and shows it. Some steps go through without one. */
export function snapSaved(photo: File | null, message: string, options?: ExternalToast) {
  if (!photo) {
    toast(message, options);
    return;
  }
  const url = URL.createObjectURL(photo);
  const letGo = () => URL.revokeObjectURL(url);
  toast(
    <span className="flex items-center gap-3">
      <SavedPrint url={url} />
      {message}
    </span>,
    { ...options, onDismiss: letGo, onAutoClose: letGo }
  );
}
