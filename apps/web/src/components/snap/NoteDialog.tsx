"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";

type NoteDialogProps = {
  title: string;
  description: ReactNode;
  label: string;
  placeholder?: string;
  submit: string;
  destructive?: boolean;
  optional?: boolean;
  onSubmit: (text: string) => Promise<void>;
  onClose: () => void;
};

/** One question in a pop-up. Whatever goes wrong while sending is said here. */
export function NoteDialog({
  title,
  description,
  label,
  placeholder,
  submit,
  destructive = false,
  optional = false,
  onSubmit,
  onClose
}: NoteDialogProps) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(text.trim());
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
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Field label={label} htmlFor="note">
          <Textarea
            id="note"
            autoFocus
            value={text}
            maxLength={2000}
            placeholder={placeholder}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button
          size="lg"
          variant={destructive ? "destructive" : "default"}
          disabled={busy || (!optional && !text.trim())}
          onClick={send}
        >
          {busy ? "Sending" : submit}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
