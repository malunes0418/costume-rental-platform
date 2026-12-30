"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import { PhotoField } from "@/components/snap/PhotoField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { resolveApiAsset } from "@/lib/assets";

type SnapDialogProps = {
  title: string;
  /** Why the photo matters at this step. */
  why: string;
  submit: string;
  /** The last photo, to compare against. */
  compare?: { label: string; url: string } | null;
  /** Some steps work without a photo, for example when a courier order proves it. */
  optional?: boolean;
  /** Still finding out what sending will do, so it can't be sent yet. */
  waiting?: boolean;
  children?: ReactNode;
  testId?: string;
  onSubmit: (photo: File | null) => Promise<void>;
  onClose: () => void;
};

export function SnapDialog({
  title,
  why,
  submit,
  compare,
  optional = false,
  waiting = false,
  children,
  testId,
  onSubmit,
  onClose
}: SnapDialogProps) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(photo);
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "The photo didn't send. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{why}</DialogDescription>
        </DialogHeader>
        {compare ? (
          <figure className="m-0 flex items-center gap-4 rounded-2xl bg-tile p-3">
            <span className="relative block h-28 w-[90px] shrink-0 overflow-hidden rounded-xl bg-white">
              <Image src={resolveApiAsset(compare.url)} alt={compare.label} fill unoptimized className="object-cover" />
            </span>
            <figcaption className="font-semibold">{compare.label}. Take yours the same way.</figcaption>
          </figure>
        ) : null}
        <PhotoField file={photo} onChange={setPhoto} prompt="Take a photo" testId={testId ?? "snap-input"} />
        {children}
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={busy || waiting || (!photo && !optional)} onClick={send} data-testid="snap-submit">
          {busy ? "Sending" : submit}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
