"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Choices } from "@/components/snap/Choices";
import { PhotoField } from "@/components/snap/PhotoField";
import { StatusPill } from "@/components/snap/StatusPill";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { resolveApiAsset } from "@/lib/assets";
import type { CheckoutMethod } from "@/lib/refunds";
import { useShop } from "@/lib/ShopContext";
import { sayPageIsStale } from "@/lib/stalePage";
import { cn } from "@/lib/utils";
import {
  createPaymentMethod,
  deletePaymentMethod,
  listMyPaymentMethods,
  PAYMENT_METHOD_TYPE_LABELS,
  setCheckoutMethod,
  updatePaymentMethod,
  type VendorPaymentMethod,
  type VendorPaymentMethodPayload,
  type VendorPaymentMethodType
} from "@/lib/vendor";

const WAYS: { value: CheckoutMethod; title: string; points: string[] }[] = [
  {
    value: "PAYMONGO",
    title: "Through SnapCos",
    points: [
      "Renters pay with GCash, Maya or a card through PayMongo.",
      "SnapCos holds the deposit and sends refunds for you.",
      "We send you your share after each rental."
    ]
  },
  {
    value: "RECEIPT",
    title: "Straight to me",
    points: [
      "Renters send money to your own account and upload a receipt.",
      "You check it arrived before you say yes.",
      "You hold the deposit, and you send it back yourself."
    ]
  }
];

/** Who takes the renter's money: SnapCos through PayMongo, or the shop itself. */
function WaysToGetPaid() {
  const { profile, refresh } = useShop();
  const chosen = profile.paymongo_available ? profile.profile?.checkout_method ?? "PAYMONGO" : "RECEIPT";
  const [busy, setBusy] = useState<CheckoutMethod | null>(null);

  async function choose(method: CheckoutMethod) {
    setBusy(method);
    try {
      await setCheckoutMethod(method);
      await refresh();
      toast("Saved. New bookings use this. Ones already made don't change.");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <h2 id="ways" className="m-0 text-[32px]">
        How do you want to get paid?
      </h2>
      <div role="radiogroup" aria-labelledby="ways" className="mt-4 grid gap-4 md:grid-cols-2">
        {WAYS.map((way) => {
          const on = chosen === way.value;
          const off = way.value === "PAYMONGO" && !profile.paymongo_available;
          return (
            <button
              key={way.value}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={off || busy !== null}
              onClick={() => (on ? undefined : choose(way.value))}
              className={cn(
                "grid content-start gap-3 rounded-3xl border-0 p-6 text-left transition-colors",
                on ? "bg-ink text-white" : "bg-tile hover:enabled:bg-tile-hover",
                off && "opacity-60"
              )}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="font-display text-[26px] leading-tight">{way.title}</span>
                {on ? <StatusPill tone="wait" className="shrink-0">Your choice</StatusPill> : null}
              </span>
              <span className="grid gap-1.5">
                {way.points.map((point) => (
                  <span key={point}>{point}</span>
                ))}
              </span>
              {off ? <strong>SnapCos hasn&apos;t switched PayMongo on yet.</strong> : null}
              {on ? null : off ? null : (
                <span className="mt-1 font-bold underline underline-offset-[3px]">
                  {busy === way.value ? "Saving" : "Choose this"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

const TYPES = (Object.keys(PAYMENT_METHOD_TYPE_LABELS) as VendorPaymentMethodType[]).map((value) => ({
  value,
  label: PAYMENT_METHOD_TYPE_LABELS[value]
}));

function toDraft(account: VendorPaymentMethod | null): VendorPaymentMethodPayload {
  return {
    method_type: account?.method_type ?? "GCASH",
    label: account?.label ?? PAYMENT_METHOD_TYPE_LABELS.GCASH,
    account_name: account?.account_name ?? "",
    account_number: account?.account_number ?? "",
    bank_name: account?.bank_name ?? "",
    instructions: account?.instructions ?? "",
    is_active: account?.is_active !== false,
    sort_order: account?.sort_order,
    qr_image: null
  };
}

type AccountDialogProps = { account: VendorPaymentMethod | null; onClose: () => void; onSaved: () => Promise<void> };

function AccountDialog({ account, onClose, onSaved }: AccountDialogProps) {
  const [draft, setDraft] = useState(() => toDraft(account));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (change: Partial<VendorPaymentMethodPayload>) => setDraft((now) => ({ ...now, ...change }));
  const bank = draft.method_type === "BANK";
  const ready =
    draft.label.trim() && draft.account_name.trim() && draft.account_number.trim() && (!bank || draft.bank_name?.trim());

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await (account ? updatePaymentMethod(account.id, draft) : createPaymentMethod(draft));
      await onSaved();
      toast("Saved.");
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{account ? "Change this account" : "Add an account"}</DialogTitle>
          <DialogDescription>Check the number twice. This is where the money goes.</DialogDescription>
        </DialogHeader>
        <Choices
          label="What kind?"
          options={TYPES}
          value={draft.method_type}
          onChange={(method_type) =>
            set({
              method_type,
              label:
                draft.label === PAYMENT_METHOD_TYPE_LABELS[draft.method_type]
                  ? PAYMENT_METHOD_TYPE_LABELS[method_type]
                  : draft.label
            })
          }
        />
        {bank ? (
          <Field label="Which bank?" htmlFor="account-bank">
            <Input id="account-bank" value={draft.bank_name ?? ""} placeholder="BDO" onChange={(event) => set({ bank_name: event.target.value })} />
          </Field>
        ) : null}
        <Field label="Name on the account" htmlFor="account-name">
          <Input id="account-name" value={draft.account_name} onChange={(event) => set({ account_name: event.target.value })} />
        </Field>
        <Field label={bank ? "Account number" : "Number"} htmlFor="account-number">
          <Input
            id="account-number"
            value={draft.account_number}
            inputMode="numeric"
            placeholder={bank ? undefined : "0917 123 4567"}
            onChange={(event) => set({ account_number: event.target.value })}
          />
        </Field>
        <Field label="What renters see" htmlFor="account-label">
          <Input id="account-label" value={draft.label} onChange={(event) => set({ label: event.target.value })} />
        </Field>
        <Field label="Anything they should know?" htmlFor="account-notes">
          <Textarea
            id="account-notes"
            rows={2}
            value={draft.instructions ?? ""}
            placeholder="Put your booking number in the message"
            onChange={(event) => set({ instructions: event.target.value })}
          />
        </Field>
        <PhotoField
          file={draft.qr_image ?? null}
          onChange={(qr_image) => set({ qr_image })}
          prompt={account?.qr_image_url ? "Change the QR code" : "Add your QR code"}
          hint="If you have one. It makes paying quicker."
        />
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={busy || !ready} onClick={save}>
          {busy ? "Saving" : "Save"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function Accounts() {
  const { profile, refresh } = useShop();
  const [accounts, setAccounts] = useState<VendorPaymentMethod[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<VendorPaymentMethod | "new" | null>(null);
  const direct = !profile.paymongo_available || profile.profile?.checkout_method === "RECEIPT";

  async function load() {
    setFailed(false);
    try {
      setAccounts(await listMyPaymentMethods());
    } catch {
      // Keep the accounts that are on the page. An empty list would read as "none added".
      if (accounts) sayPageIsStale(() => void load());
      else setFailed(true);
    }
  }

  useEffect(() => {
    let cancelled = false;
    listMyPaymentMethods()
      .then((list) => {
        if (!cancelled) setAccounts(list);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function change(work: Promise<unknown>, done: string) {
    try {
      await work;
      await Promise.all([load(), refresh()]);
      toast(done);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "That didn't save. Try again.");
    }
  }

  return (
    <section>
      <h2 className="m-0 text-[32px]">{direct ? "Where renters send money" : "Where we send your money"}</h2>
      <p className="m-0 mt-1.5 max-w-[42em]">
        {direct
          ? "Renters see these when they pay you."
          : "Only the SnapCos team sees this. We use it to pay you your share."}
      </p>
      {failed ? (
        <LoadFailure className="mt-4" message="We couldn't load your accounts." onRetry={() => void load()} />
      ) : !accounts ? (
        <div aria-busy="true" className="mt-4 h-28 animate-pulse rounded-3xl bg-tile" />
      ) : (
        <>
          <ul className="m-0 mt-4 grid list-none gap-3 p-0 md:grid-cols-2">
            {accounts.map((account) => {
              const on = account.is_active !== false;
              return (
                <li key={account.id} className="flex gap-4 rounded-3xl bg-tile p-5">
                  <div className="min-w-0 flex-1">
                    <h3 className="m-0 flex flex-wrap items-center gap-2 text-[23px]">
                      {account.label}
                      {on ? null : <StatusPill className="bg-white">Turned off</StatusPill>}
                    </h3>
                    <p className="m-0 mt-1.5 break-words">
                      {account.bank_name ? `${account.bank_name}, ` : ""}
                      {account.account_number}
                      <span className="block">{account.account_name}</span>
                      {account.instructions ? <span className="block text-muted-foreground">{account.instructions}</span> : null}
                    </p>
                    <div className="flex flex-wrap gap-x-5">
                      <button type="button" className="text-link border-0 bg-transparent p-0" onClick={() => setEditing(account)}>
                        Change
                      </button>
                      <button
                        type="button"
                        className="text-link border-0 bg-transparent p-0"
                        onClick={() =>
                          change(updatePaymentMethod(account.id, { ...toDraft(account), is_active: !on }), on ? "Turned off." : "Turned on.")
                        }
                      >
                        {on ? "Turn off" : "Turn on"}
                      </button>
                      <ConfirmButton
                        title={`Remove ${account.label}?`}
                        description="Receipts already sent to it aren't affected."
                        confirmLabel="Remove it"
                        className="text-link border-0 bg-transparent p-0"
                        onConfirm={() => void change(deletePaymentMethod(account.id), "Removed.")}
                      >
                        Remove
                      </ConfirmButton>
                    </div>
                  </div>
                  {account.qr_image_url ? (
                    <Image
                      src={resolveApiAsset(account.qr_image_url)}
                      alt={`${account.label} QR code`}
                      width={92}
                      height={92}
                      unoptimized
                      className="size-[92px] shrink-0 rounded-xl bg-white object-contain p-1"
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
          <Button variant={accounts.length ? "secondary" : "default"} size={accounts.length ? "default" : "lg"} className="mt-4" onClick={() => setEditing("new")}>
            {accounts.length ? "Add another account" : "Add an account"}
          </Button>
        </>
      )}
      {editing ? (
        <AccountDialog
          account={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await Promise.all([load(), refresh()]);
          }}
        />
      ) : null}
    </section>
  );
}

export function PaidPanel() {
  return (
    <div className="grid grid-cols-1 gap-11">
      <WaysToGetPaid />
      <Accounts />
    </div>
  );
}
