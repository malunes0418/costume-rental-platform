"use client";

import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { MessageAvatar } from "@/components/chat/MessageAvatar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateProfile, uploadAvatar } from "@/lib/account";
import { useAuth, type AuthUser } from "@/lib/auth";

export function YouPanel({ user }: { user: AuthUser }) {
  const { refreshUser } = useAuth();
  const photo = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name ?? "");
  const [busy, setBusy] = useState<"photo" | "name" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function changePhoto(file: File | undefined) {
    if (!file) return;
    setBusy("photo");
    try {
      await uploadAvatar(file);
      await refreshUser();
      toast("New photo saved.");
    } catch (failure: unknown) {
      toast.error(failure instanceof Error ? failure.message : "That photo didn't upload. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy("name");
    setError(null);
    try {
      await updateProfile({ name: name.trim() });
      await refreshUser();
      toast("Saved.");
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const changed = name.trim() !== (user.name ?? "").trim();

  return (
    <div className="grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
      <div className="flex items-center gap-4 md:flex-col">
        <MessageAvatar name={user.name || "You"} avatarUrl={user.avatar_url} size="xl" />
        <input
          ref={photo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choose a photo of you"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            void changePhoto(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button variant="secondary" disabled={busy !== null} onClick={() => photo.current?.click()}>
          {busy === "photo" ? "Uploading" : user.avatar_url ? "Change photo" : "Add a photo"}
        </Button>
      </div>
      <form onSubmit={save} className="grid content-start gap-5">
        <Field
          label="Your name"
          htmlFor="your-name"
          hint="Shops see this when you message or rent."
          error={error}
        >
          <Input
            id="your-name"
            value={name}
            required
            maxLength={120}
            autoComplete="name"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field label="Email" htmlFor="your-email" hint="You log in with this. It can't be changed here.">
          <Input id="your-email" type="email" value={user.email} readOnly className="text-muted-foreground" />
        </Field>
        <Button type="submit" className="justify-self-start" disabled={!changed || !name.trim() || busy !== null}>
          {busy === "name" ? "Saving" : "Save name"}
        </Button>
      </form>
    </div>
  );
}
