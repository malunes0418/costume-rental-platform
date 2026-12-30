"use client";

import { useState, type FormEvent } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { Stage } from "@/components/snap/Stage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { adminGetSettings, adminUpdateSettings, type AdminPlatformSettings } from "@/lib/admin";
import { useTeam } from "@/lib/TeamContext";
import { useLoaded } from "@/lib/useLoaded";

function SettingsForm({ settings }: { settings: AdminPlatformSettings }) {
  const { run } = useTeam();
  const [fee, setFee] = useState(String(Math.round(settings.platform_fee_rate * 10000) / 100));
  const [deposits, setDeposits] = useState(settings.feature_flags.deposits_enabled);
  const [busy, setBusy] = useState(false);
  const percent = Number(fee);
  const feeOk = fee.trim() !== "" && percent >= 0 && percent <= 100;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!feeOk) return;
    setBusy(true);
    await run(
      () => adminUpdateSettings({ platform_fee_rate: percent / 100, feature_flags: { deposits_enabled: deposits } }),
      "Saved."
    );
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="grid max-w-[560px] gap-7">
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
        {loaded.data ? <SettingsForm settings={loaded.data} /> : null}
      </main>
    </>
  );
}
