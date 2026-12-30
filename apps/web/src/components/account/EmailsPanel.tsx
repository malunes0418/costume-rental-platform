"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Checkbox } from "@/components/ui/checkbox";
import { getNotificationPreferences, updateNotificationPreferences, type NotificationPreferences } from "@/lib/account";

/** Only the emails SnapCos sends today. */
const EMAILS = [
  { key: "reservations_email", label: "Your rentals", about: "When a shop says yes or no, ships, or gets a costume back." },
  { key: "payments_email", label: "Money", about: "Payments, refunds and deposits." }
] as const;

export function EmailsPanel({ email }: { email: string }) {
  const [choices, setChoices] = useState<NotificationPreferences | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getNotificationPreferences()
      .then((next) => {
        if (!cancelled) setChoices(next);
      })
      .catch(() => {
        if (!cancelled) setChoices("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (choices === "failed") {
    return (
      <LoadFailure
        message="Check your connection and try again."
        onRetry={() => {
          setChoices(null);
          setAttempt((count) => count + 1);
        }}
      />
    );
  }
  if (!choices) return <div aria-busy="true" className="h-40 animate-pulse rounded-3xl bg-tile" />;

  async function toggle(key: (typeof EMAILS)[number]["key"], on: boolean, before: NotificationPreferences) {
    setChoices({ ...before, [key]: on });
    try {
      setChoices(await updateNotificationPreferences({ [key]: on }));
    } catch {
      setChoices(before);
      toast.error("That didn't save. Try again.");
    }
  }

  return (
    <fieldset className="m-0 max-w-[36rem] border-0 p-0">
      <legend className="mb-2 p-0">Pick what we email to {email}. You always see it all on SnapCos.</legend>
      {EMAILS.map(({ key, label, about }) => (
        <label key={key} className="flex cursor-pointer items-start gap-4 border-b border-line py-4">
          <Checkbox
            checked={choices[key]}
            onCheckedChange={(on) => void toggle(key, on === true, choices)}
            className="mt-0.5"
          />
          <span>
            <strong className="block">{label}</strong>
            {about}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
