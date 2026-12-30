"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { changePassword } from "@/lib/account";

const MIN_LENGTH = 8;

export function PasswordPanel() {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      await changePassword({
        current_password: String(values.get("current") ?? "") || undefined,
        new_password: String(values.get("next") ?? "")
      });
      form.reset();
      setShown(false);
      toast("Your password is changed.");
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const type = shown ? "text" : "password";
  return (
    <form onSubmit={save} className="grid max-w-[30rem] gap-5">
      <Field
        label="Password now"
        htmlFor="password-now"
        hint="Joined with Google? Leave this empty the first time."
      >
        <Input id="password-now" name="current" type={type} autoComplete="current-password" />
      </Field>
      <Field label="New password" htmlFor="password-new" hint={`At least ${MIN_LENGTH} characters.`} error={error}>
        <div className="relative">
          <Input
            id="password-new"
            name="next"
            type={type}
            required
            minLength={MIN_LENGTH}
            autoComplete="new-password"
            className="pr-24"
          />
          <button
            type="button"
            aria-label={shown ? "Hide passwords" : "Show passwords"}
            onClick={() => setShown((now) => !now)}
            className="text-link absolute inset-y-0 right-[18px] border-0 bg-transparent"
          >
            {shown ? "Hide" : "Show"}
          </button>
        </div>
      </Field>
      <Button type="submit" className="justify-self-start" disabled={busy}>
        {busy ? "Saving" : "Change password"}
      </Button>
    </form>
  );
}
