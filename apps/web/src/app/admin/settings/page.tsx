"use client";

import { useState, type FormEvent } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Stage } from "@/components/snap/Stage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGetSettings, adminUpdateSettings, type AdminPlatformSettings } from "@/lib/admin";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";

function SettingsForm({ settings }: { settings: AdminPlatformSettings }) {
  const { run } = useTeam();
  const [savedFee, setSavedFee] = useState(Math.round(settings.platform_fee_rate * 10000) / 100);
  const [fee, setFee] = useState(String(savedFee));
  const [asking, setAsking] = useState(false);
  const [deposits, setDeposits] = useState(settings.feature_flags.deposits_enabled);
  const [busy, setBusy] = useState(false);
  const percent = Number(fee);
  const feeOk = fee.trim() !== "" && percent >= 0 && percent <= 100;

  function check(event: FormEvent) {
    event.preventDefault();
    if (!feeOk) return;
    // The fee changes what every shop earns, so it asks once more.
    if (percent !== savedFee) setAsking(true);
    else void save();
  }

  async function save() {
    setBusy(true);
    const saved = await run(
      () => adminUpdateSettings({ platform_fee_rate: percent / 100, feature_flags: { deposits_enabled: deposits } }),
      "Saved."
    );
    if (saved) setSavedFee(percent);
    setBusy(false);
  }

  return (
    <form onSubmit={check} className="grid max-w-[560px] gap-7">
      <Field
        label="What SnapCos keeps, in percent"
        htmlFor="fee"
        hint="Taken from the rental and any extra fee, never from the courier. Rentals that already finished keep their old rate."
        error={feeOk ? undefined : "A number from 0 to 100"}
      >
        <Input
          id="fee"
          inputMode="decimal"
          value={fee}
          aria-invalid={!feeOk}
          onChange={(event) => setFee(event.target.value)}
          className="max-w-[180px]"
        />
      </Field>
      <label className="flex items-start gap-3.5 rounded-3xl bg-cream px-5 py-5">
        <Checkbox checked={deposits} onCheckedChange={(value) => setDeposits(value === true)} className="mt-0.5" />
        <span>
          <strong className="block text-lg">Charge deposits at checkout</strong>
          Renters pay the deposit with their rental, and it goes back after the return. Try one real PayMongo payment and
          refund before you turn this on.
        </span>
      </label>
      <Button type="submit" size="lg" variant="ink" className="justify-self-start" disabled={busy || !feeOk}>
        {busy ? "Saving" : "Save"}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={`Keep ${percent}% instead of ${savedFee}%?`}
        description="It counts for every rental that finishes from now on, in every shop."
        confirmLabel="Change the fee"
        cancelLabel="Go back"
        onConfirm={() => void save()}
      />
    </form>
  );
}

export default function TeamSettingsPage() {
  const loaded = useLoaded("settings", adminGetSettings);
  return (
    <>
      <Stage tone="ink" title="Settings" />
      <main aria-busy={loaded.loading} className="shell shell-narrow pb-16 pt-6">
        {loaded.failed ? <LoadFailure message="Check your connection and try again." onRetry={loaded.reload} /> : null}
        {loaded.loading ? <Skeleton className="h-72 max-w-[560px] rounded-3xl" /> : null}
        {loaded.data ? <SettingsForm settings={loaded.data} /> : null}
      </main>
    </>
  );
}
