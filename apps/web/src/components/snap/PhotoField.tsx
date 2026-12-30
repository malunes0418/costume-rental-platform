"use client";

import { useEffect, useMemo, useRef } from "react";

import { SnapHand } from "@/components/snap/art";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PhotoFieldProps = {
  file: File | null;
  onChange: (file: File | null) => void;
  /** What to do, on the button. */
  prompt: string;
  hint?: string;
  accept?: string;
  /** Opens the phone's camera instead of its photos. */
  camera?: boolean;
  testId?: string;
  className?: string;
};

/** One photo or receipt, with a preview before it is sent. */
export function PhotoField({
  file,
  onChange,
  prompt,
  hint,
  accept = "image/*",
  camera = false,
  testId,
  className
}: PhotoFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file?.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <div className={cn("grid justify-items-start gap-2.5", className)}>
      <input
        ref={input}
        type="file"
        accept={accept}
        capture={camera ? "environment" : undefined}
        aria-label={prompt}
        tabIndex={-1}
        data-testid={testId}
        className="sr-only"
        onChange={(event) => {
          const next = event.target.files?.[0];
          if (next) onChange(next);
          event.target.value = "";
        }}
      />
      {file ? (
        <div className="flex w-full items-center gap-4 rounded-2xl bg-tile p-3 text-ink">
          {preview ? (
            // A local preview has no size or address the image loader could use.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Your photo" className="size-20 rounded-xl bg-white object-cover" />
          ) : null}
          <span className="min-w-0 flex-1 truncate font-semibold">{file.name}</span>
          <button type="button" onClick={() => input.current?.click()} className="text-link border-0 bg-transparent">
            Change
          </button>
        </div>
      ) : (
        <Button type="button" variant="secondary" className="w-full" onClick={() => input.current?.click()}>
          <SnapHand className="h-8" />
          {prompt}
        </Button>
      )}
      {hint ? <p className="m-0 text-[15px] opacity-80">{hint}</p> : null}
    </div>
  );
}
