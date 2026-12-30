"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";

/** Starts a dispute from either side. */
export function ProblemDialog({
  title,
  onSubmit,
  onClose
}: {
  title: string;
  onSubmit: (message: string) => Promise<void>;
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(message.trim());
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't send. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            SnapCos compares the photos and hears both sides. The deposit stays put until we decide.
          </DialogDescription>
        </DialogHeader>
        <Field label="What happened?" htmlFor="problem">
          <Textarea
            id="problem"
            autoFocus
            value={message}
            maxLength={2000}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="What's wrong, and when you noticed"
          />
        </Field>
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={busy || !message.trim()} onClick={send}>
          {busy ? "Sending" : "Tell SnapCos"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
