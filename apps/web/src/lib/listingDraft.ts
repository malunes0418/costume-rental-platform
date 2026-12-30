import { OTHER_CATEGORY } from "./categories";
import type { PhotoSlot } from "./costumes";
import { formatPeso } from "./money";
import { photoLook, sortedPhotos, type PhotoShape } from "./photo";
import { calculateCostumePrice, type PricingMode } from "./pricing";
import type { VendorCostume, VendorCostumePayload } from "./vendor";

export const PHOTO_SLOTS: { slot: PhotoSlot; title: string; hint: string }[] = [
  { slot: "FRONT", title: "Front", hint: "The whole costume" },
  { slot: "BACK", title: "Back", hint: "The whole costume" },
  { slot: "CLOSE_UP", title: "Close-up", hint: "Fabric or detail" },
  { slot: "EVERYTHING", title: "Everything", hint: "All pieces laid out" }
];

export const MAX_PHOTOS = 15;

export type DraftPhoto = PhotoShape & {
  image_url: string;
  slot: PhotoSlot | null;
  /** From 0 (black) to 1 (white). Only known for photos picked just now. */
  light?: number | null;
};

/** Everything as typed, so half a number never gets in the way. */
export type ListingDraft = {
  name: string;
  description: string;
  category: string;
  categoryLabel: string;
  size: string;
  gender: string;
  theme: string;
  heightMin: string;
  heightMax: string;
  chest: string;
  waist: string;
  runsHot: "" | "yes" | "no";
  box: string;
  condition: string;
  pricing: PricingMode;
  perDay: string;
  packagePrice: string;
  packageDays: string;
  unusedDay: string;
  extraDay: string;
  deposit: string;
  stock: string;
  photos: DraftPhoto[];
};

const text = (value: number | string | null | undefined) =>
  value === null || value === undefined || value === "" ? "" : String(value);
const money = (value: number | string | null | undefined) => (text(value) ? String(Number(value)) : "");

export function toListingDraft(costume?: VendorCostume): ListingDraft {
  // Older photos have no slot. The main one is as good as a front.
  const photos: DraftPhoto[] = sortedPhotos(costume).map(({ image_url, width, height, slot }) => ({
    image_url,
    width,
    height,
    slot: slot ?? null
  }));
  if (photos.length && !photos.some((photo) => photo.slot === "FRONT")) {
    const first = photos.find((photo) => !photo.slot);
    if (first) first.slot = "FRONT";
  }
  return {
    name: text(costume?.name),
    description: text(costume?.description),
    category: text(costume?.category),
    categoryLabel: text(costume?.category_label),
    size: text(costume?.size),
    gender: text(costume?.gender),
    theme: text(costume?.theme),
    heightMin: text(costume?.height_min_cm),
    heightMax: text(costume?.height_max_cm),
    chest: text(costume?.chest_max_cm),
    waist: text(costume?.waist_max_cm),
    runsHot: costume?.runs_hot === null || costume?.runs_hot === undefined ? "" : costume.runs_hot ? "yes" : "no",
    box: (costume?.box_contents ?? []).join("\n"),
    condition: text(costume?.condition_note),
    pricing: costume?.pricing_mode ?? "PER_DAY",
    perDay: money(costume?.base_price_per_day),
    packagePrice: money(costume?.package_price),
    packageDays: text(costume?.package_included_days) || "3",
    unusedDay: money(costume?.package_unused_day_discount) || "0",
    extraDay: money(costume?.package_extra_day_charge) || "0",
    deposit: money(costume?.deposit_amount),
    stock: text(costume?.stock) || "1",
    photos
  };
}

const RANK: Record<PhotoSlot, number> = { FRONT: 0, BACK: 1, CLOSE_UP: 2, EVERYTHING: 3 };

/** The front leads everywhere on the site, so it is always saved first. */
export function orderedPhotos(photos: readonly DraftPhoto[]) {
  return [...photos].sort((a, b) => (a.slot ? RANK[a.slot] : 9) - (b.slot ? RANK[b.slot] : 9));
}

const number = (value: string) => (value.trim() ? Number(value) : null);

export function toListingPayload(draft: ListingDraft): VendorCostumePayload {
  const daily = draft.pricing === "PER_DAY";
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    category: draft.category,
    category_label: draft.category === OTHER_CATEGORY ? draft.categoryLabel.trim() || null : null,
    size: draft.size.trim(),
    gender: draft.gender.trim(),
    theme: draft.theme.trim(),
    pricing_mode: draft.pricing,
    base_price_per_day: daily ? number(draft.perDay) : null,
    package_price: daily ? null : number(draft.packagePrice),
    package_included_days: daily ? null : number(draft.packageDays),
    package_unused_day_discount: daily ? null : number(draft.unusedDay) ?? 0,
    package_extra_day_charge: daily ? null : number(draft.extraDay) ?? 0,
    deposit_amount: number(draft.deposit) ?? 0,
    stock: Math.max(1, Math.floor(number(draft.stock) ?? 1)),
    height_min_cm: number(draft.heightMin),
    height_max_cm: number(draft.heightMax),
    chest_max_cm: number(draft.chest),
    waist_max_cm: number(draft.waist),
    runs_hot: draft.runsHot === "" ? null : draft.runsHot === "yes",
    box_contents: draft.box.split("\n").map((line) => line.trim()).filter(Boolean),
    condition_note: draft.condition.trim() || null,
    images: orderedPhotos(draft.photos).map(({ image_url, slot }) => ({ image_url, slot }))
  };
}

/** What a normal booking costs: one day to wear it, a day either side. Null until a price is typed. */
export function normalRental(draft: ListingDraft) {
  const { base_price_per_day, package_price, ...rest } = toListingPayload(draft);
  const price = draft.pricing === "PER_DAY" ? base_price_per_day : package_price;
  if (!price || !(price > 0)) return null;
  return calculateCostumePrice({ ...rest, base_price_per_day, package_price }, 3).subtotal;
}

/** The first thing still missing, or null when it can be saved. */
export function whatsMissing(draft: ListingDraft, listing: boolean): string | null {
  if (!draft.name.trim()) return "Give it a name.";
  if (!draft.category) return "Pick what kind of costume it is.";
  const price = Number(draft.pricing === "PER_DAY" ? draft.perDay : draft.packagePrice);
  if (!(price > 0)) return "Set a price.";
  if (draft.pricing === "PACKAGE" && !(Number(draft.packageDays) >= 1)) return "Say how many days the price covers.";
  if (listing && !draft.photos.length) return "Add a snap of the front.";
  return null;
}

export type SnapAdvice = { ok: boolean; title: string; rows: { label: string; ok: boolean; text: string }[] };

const pixels = (value: number) => value.toLocaleString("en-US");

/** Honest, useful feedback on a front photo. It never blocks anyone. */
export function snapAdvice(photo: DraftPhoto): SnapAdvice | null {
  const { width, height, light } = photo;
  if (!width || !height) return null;
  const look = photoLook(photo);
  const upright = width / height <= 0.95;
  const rows = [
    {
      label: "Size",
      ok: width >= 1000,
      text:
        width >= 1000
          ? `${pixels(width)} pixels wide. Sharp everywhere.`
          : look.small
            ? `Only ${pixels(width)} pixels wide. It will look soft on big screens.`
            : `${pixels(width)} pixels wide. Fine in a normal spot.`
    },
    {
      label: "Shape",
      ok: upright,
      text: upright ? "Upright, like the rest of the rack." : "It's wide, so there's space above and below. Hold the phone upright."
    }
  ];
  if (light !== null && light !== undefined) {
    const dark = light < 0.27;
    rows.push({ label: "Light", ok: !dark, text: dark ? "It's quite dark. Try again near a window." : "Easy to see." });
  }
  const ok = rows.every((row) => row.ok);
  const fix = !rows[0].ok ? "a bigger photo" : !rows[1].ok ? "an upright photo" : "a brighter photo";
  return { ok, title: ok ? "That's a great front snap" : `You can use this one, but ${fix} would help`, rows };
}

export function snapsLeft(costume: VendorCostume) {
  const slots = new Set(toListingDraft(costume).photos.map((photo) => photo.slot));
  return PHOTO_SLOTS.filter(({ slot }) => !slots.has(slot)).length;
}

export function keepsLine(rental: number, feeRate: number) {
  return `A normal 3 day rental costs ${formatPeso(rental)}. You keep ${formatPeso(Math.round(rental * (1 - feeRate) * 100) / 100)}.`;
}
