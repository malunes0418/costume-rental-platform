"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SnapSlots } from "@/components/shop/listing/SnapSlots";
import { Choices } from "@/components/snap/Choices";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { MoneyRows, PayPanel } from "@/components/snap/PayPanel";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { categoryLabel, OTHER_CATEGORY, PLATFORM_CATEGORIES } from "@/lib/categories";
import {
  keepsLine,
  normalRental,
  toListingDraft,
  toListingPayload,
  whatsMissing,
  type ListingDraft
} from "@/lib/listingDraft";
import { formatPeso } from "@/lib/money";
import { photoLook } from "@/lib/photo";
import type { PricingMode } from "@/lib/pricing";
import { useShop } from "@/lib/ShopContext";
import { keptWork } from "@/lib/unsaved";
import { cn } from "@/lib/utils";
import { createVendorCostume, publishVendorCostume, updateVendorCostume, type VendorCostume } from "@/lib/vendor";

const KINDS = PLATFORM_CATEGORIES.map((value) => ({ value: value as string, label: categoryLabel(value) }));
const PRICING: { value: PricingMode; label: string }[] = [
  { value: "PER_DAY", label: "By the day" },
  { value: "PACKAGE", label: "One price for a few days" }
];
const HEAT = [
  { value: "yes", label: "Runs hot" },
  { value: "no", label: "Stays cool" },
  { value: "", label: "Not sure" }
] as const;

type SetDraft = (change: Partial<ListingDraft>) => void;
type TextKey = Exclude<keyof ListingDraft, "photos" | "pricing" | "runsHot">;

/** Where the costume lands on the front page, and why a bigger photo is worth it. */
function SpotPreview({ draft }: { draft: ListingDraft }) {
  const front = draft.photos.find((photo) => photo.slot === "FRONT") ?? draft.photos[0];
  const big = Boolean(front && photoLook(front).big);
  return (
    <div className="hidden rounded-3xl bg-coral p-5 lg:block">
      <h2 className="m-0 text-[27px]">Bigger snap, bigger spot</h2>
      <div aria-hidden="true" className="mt-3.5 grid grid-cols-4 gap-1.5 rounded-xl bg-white p-2">
        <CostumePhoto photo={front} alt="" className={cn("rounded-md", big && "col-span-2 row-span-2")} />
        {Array.from({ length: big ? 4 : 7 }, (_, index) => (
          <span key={index} className="aspect-[4/5] rounded-md bg-tile" />
        ))}
      </div>
      <p className="m-0 mt-3.5 font-medium">
        {!front
          ? "This is how the front page is laid out. Yours goes here."
          : big
            ? "This one can get a double spot on the front page."
            : "This one goes in a normal spot. An upright photo at least 1,000 pixels wide can get a double one."}
      </p>
    </div>
  );
}

export function ListingForm({ costume }: { costume?: VendorCostume }) {
  const router = useRouter();
  const { profile, refresh } = useShop();
  const { user } = useAuth();
  const keptAs = `listing:${user?.id}:${costume?.id ?? "new"}`;
  const [draft, setDraft] = useState(() => keptWork.get<ListingDraft>(keptAs) ?? toListingDraft(costume));
  const [dirty, setDirty] = useState(() => Boolean(keptWork.get(keptAs)));
  /** They left with this half done and came back. */
  const [resumed, setResumed] = useState(dirty);
  const [uploads, setUploads] = useState(0);
  const [busy, setBusy] = useState<"save" | "list" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set: SetDraft = (change) => {
    setDirty(true);
    setError(null);
    setDraft((now) => ({ ...now, ...change }));
  };
  const listed = costume?.status === "ACTIVE";
  const canList = profile.canPublish && (!costume || costume.status === "DRAFT");
  const rental = normalRental(draft);
  const deposit = Number(draft.deposit) || 0;
  const waiting = busy !== null || uploads > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (dirty) keptWork.keep(keptAs, draft);
  }, [dirty, draft, keptAs]);

  /** Nothing left to lose: it's saved, or they don't want it. */
  function letGo() {
    keptWork.drop(keptAs);
    setDirty(false);
    setResumed(false);
  }

  async function save(list: boolean) {
    const missing = whatsMissing(draft, list || listed);
    if (missing) {
      setError(missing);
      return;
    }
    setBusy(list ? "list" : "save");
    setError(null);
    let saved: VendorCostume | undefined = costume;
    try {
      const payload = toListingPayload(draft);
      saved = costume ? await updateVendorCostume(costume.id, payload) : await createVendorCostume(payload);
      if (list) await publishVendorCostume(saved.id);
      await refresh();
      letGo();
      toast(list ? `${draft.name.trim()} is on the rack.` : "Saved.");
      if (list || !costume) router.push("/vendor/inventory");
      else setBusy(null);
    } catch (failure: unknown) {
      const message = failure instanceof Error ? failure.message : "That didn't save. Try again.";
      setBusy(null);
      if (saved && !costume) {
        // It exists now, so carry on from the saved copy instead of making a second one.
        toast.error(`It's saved, but not on the rack yet. ${message}`);
        letGo();
        await refresh();
        router.replace(`/vendor/inventory/${saved.id}`);
        return;
      }
      setError(message);
    }
  }

  const text = (key: TextKey, label: string, options: { hint?: string; placeholder?: string; testId?: string; max?: number } = {}) => (
    <Field label={label} htmlFor={`listing-${key}`} hint={options.hint}>
      <Input
        id={`listing-${key}`}
        value={draft[key]}
        maxLength={options.max ?? 120}
        placeholder={options.placeholder}
        data-testid={options.testId}
        onChange={(event) => set({ [key]: event.target.value })}
      />
    </Field>
  );
  const amount = (key: TextKey, label: string, options: { hint?: string; min?: number; whole?: boolean } = {}) => (
    <Field label={label} htmlFor={`listing-${key}`} hint={options.hint}>
      <Input
        id={`listing-${key}`}
        type="number"
        inputMode={options.whole ? "numeric" : "decimal"}
        min={options.min ?? 0}
        step={options.whole ? 1 : "0.01"}
        value={draft[key]}
        onChange={(event) => set({ [key]: event.target.value })}
      />
    </Field>
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save(canList);
      }}
      className="shell shell-narrow grid grid-cols-1 gap-10 pb-32 pt-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start lg:gap-14 lg:pb-16"
    >
      <div className="grid min-w-0 grid-cols-1 gap-11">
        {resumed ? (
          <div role="status" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-3xl bg-cream px-5 py-3 sm:px-6">
            <p className="m-0">You hadn&apos;t saved this, so we kept it for you.</p>
            <button
              type="button"
              className="text-link border-0 bg-transparent p-0"
              onClick={() => {
                letGo();
                setError(null);
                setDraft(toListingDraft(costume));
              }}
            >
              {costume ? "Go back to the saved one" : "Start again"}
            </button>
          </div>
        ) : null}
        <SnapSlots
          photos={draft.photos}
          onUploads={(change) => setUploads((count) => count + change)}
          onChange={(update) => {
            setDirty(true);
            setError(null);
            setDraft((now) => ({ ...now, photos: update(now.photos) }));
          }}
        />

        <section className="grid gap-5">
          <h2 className="m-0 text-[32px]">What is it?</h2>
          {text("name", "Name", { placeholder: "Deadpool", testId: "costume-name" })}
          <Choices label="Kind" options={KINDS} value={draft.category} onChange={(category) => set({ category })} />
          {draft.category === OTHER_CATEGORY
            ? text("categoryLabel", "What would you call it?", { placeholder: "Mascot", max: 100 })
            : null}
          <div className="grid gap-5 sm:grid-cols-2">
            {text("theme", "From", { hint: "The show, game or film", placeholder: "Marvel" })}
            {text("gender", "Cut for", { hint: "Leave it empty if anyone can wear it", placeholder: "Women" })}
          </div>
          <Field label="Tell renters about it" htmlFor="listing-description">
            <Textarea id="listing-description" rows={5} value={draft.description} onChange={(event) => set({ description: event.target.value })} />
          </Field>
          <Field label="What's in the box?" htmlFor="listing-box" hint="One thing on each line. Renters check it when it arrives.">
            <Textarea
              id="listing-box"
              rows={4}
              value={draft.box}
              placeholder={"Suit\nMask\nTwo katanas"}
              onChange={(event) => set({ box: event.target.value })}
            />
          </Field>
          <Field label="Any marks or repairs?" htmlFor="listing-condition" hint="Saying so now saves an argument later.">
            <Textarea
              id="listing-condition"
              rows={2}
              value={draft.condition}
              maxLength={500}
              placeholder="Small scuff on the left boot"
              onChange={(event) => set({ condition: event.target.value })}
            />
          </Field>
        </section>

        <section className="grid gap-5">
          <div>
            <h2 className="m-0 text-[32px]">Will it fit?</h2>
            <p className="m-0 mt-1.5">Fill in what you know. We leave out anything you skip.</p>
          </div>
          {text("size", "Size", { placeholder: "M, or adjustable", max: 60 })}
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {amount("heightMin", "From, cm", { hint: "Shortest wearer", whole: true })}
            {amount("heightMax", "To, cm", { hint: "Tallest wearer", whole: true })}
            {amount("chest", "Chest, cm", { hint: "At most", whole: true })}
            {amount("waist", "Waist, cm", { hint: "At most", whole: true })}
          </div>
          <Choices label="Is it hot inside?" options={HEAT} value={draft.runsHot} onChange={(runsHot) => set({ runsHot })} />
        </section>

        <section className="grid gap-5">
          <h2 className="m-0 text-[32px]">What does it cost?</h2>
          <Choices label="Price it" options={PRICING} value={draft.pricing} onChange={(pricing) => set({ pricing })} />
          {draft.pricing === "PER_DAY" ? (
            <div className="sm:max-w-[320px]">
              {amount("perDay", "Pesos a day", { hint: "A booking is 3 days: it arrives, it's worn, it goes back." })}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {amount("packagePrice", "Price, in pesos")}
              {amount("packageDays", "Days it covers", { min: 1, whole: true })}
              {amount("extraDay", "Each extra day costs")}
              {amount("unusedDay", "Off for each day not used")}
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            {amount("deposit", "Deposit, in pesos", { hint: "Goes back to the renter when it returns fine." })}
            {amount("stock", "How many do you have?", { min: 1, whole: true, hint: "Two can be booked on the same day." })}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:sticky lg:top-5">
        <SpotPreview draft={draft} />
        <PayPanel title={rental ? `${formatPeso(rental)} for 3 days` : "What you'll make"}>
          {rental ? (
            <>
              <p className="m-0">{keepsLine(rental, profile.fee_rate)}</p>
              {deposit ? <MoneyRows rows={[{ label: "Deposit, held until it's back", amount: deposit }]} /> : null}
            </>
          ) : (
            <p className="m-0">Set a price and we&apos;ll work out your share.</p>
          )}
          {!profile.canPublish && !listed ? (
            <p className="m-0 text-on-ink">
              {profile.vendorStatus !== "APPROVED" ? (
                "You can list it as soon as your shop is approved."
              ) : (
                <>
                  Before you list it,{" "}
                  <Link href="/vendor/settings" className="font-bold text-white">
                    tell us where your money goes
                  </Link>
                  .
                </>
              )}
            </p>
          ) : null}
          <div className="grid gap-2.5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:bg-ink max-lg:px-4 max-lg:pb-[max(12px,env(safe-area-inset-bottom))] max-lg:pt-3">
            {error ? (
              <p role="alert" className="m-0 font-bold text-[#ffb3a8]">
                {error}
              </p>
            ) : null}
            <div className="grid gap-2.5 max-lg:grid-flow-col max-lg:auto-cols-fr">
              <Button type="submit" size="lg" className="max-lg:order-2 max-lg:min-h-[52px] max-lg:px-4" disabled={waiting} data-testid="costume-create-submit">
                {busy === "list" || (busy && !canList)
                  ? "Saving"
                  : uploads
                    ? "Adding photos"
                  : canList
                    ? "List it"
                    : costume
                      ? "Save changes"
                      : "Save it"}
              </Button>
              {canList ? (
                <Button
                  type="button"
                  size="lg"
                  className="bg-ink-soft text-white hover:bg-[#4a4450] max-lg:min-h-[52px] max-lg:px-4"
                  disabled={waiting}
                  onClick={() => void save(false)}
                >
                  {busy === "save" ? "Saving" : "Save for later"}
                </Button>
              ) : null}
            </div>
          </div>
        </PayPanel>
      </div>
    </form>
  );
}
