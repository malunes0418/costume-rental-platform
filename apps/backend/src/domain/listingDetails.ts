import type { CostumeAttributes } from "../models/Costume";

export type ListingDetails = Pick<
  CostumeAttributes,
  "height_min_cm" | "height_max_cm" | "chest_max_cm" | "waist_max_cm" | "runs_hot" | "box_contents" | "condition_note"
>;

const MEASUREMENTS = [
  ["height_min_cm", "Shortest height", 50, 250],
  ["height_max_cm", "Tallest height", 50, 250],
  ["chest_max_cm", "Chest", 30, 250],
  ["waist_max_cm", "Waist", 30, 250]
] as const;

const MAX_BOX_ITEMS = 20;
const MAX_BOX_ITEM_LENGTH = 80;
const MAX_CONDITION_LENGTH = 500;

/** Reads only the listing details that were sent. An empty value clears the field. */
export function readListingDetails(
  data: Record<string, unknown>,
  current: Partial<ListingDetails> = {}
): Partial<ListingDetails> {
  const details: Partial<ListingDetails> = {};

  for (const [field, label, min, max] of MEASUREMENTS) {
    const value = data[field];
    if (value === undefined) continue;
    if (value === null || value === "") {
      details[field] = null;
      continue;
    }
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
      throw new Error(`${label} must be a whole number from ${min} to ${max} cm`);
    }
    details[field] = parsed;
  }

  const shortest = details.height_min_cm !== undefined ? details.height_min_cm : current.height_min_cm;
  const tallest = details.height_max_cm !== undefined ? details.height_max_cm : current.height_max_cm;
  if (shortest && tallest && shortest > tallest) {
    throw new Error("Shortest height can't be more than tallest height");
  }

  if (data.runs_hot !== undefined) {
    if (data.runs_hot !== null && typeof data.runs_hot !== "boolean") {
      throw new Error("runs_hot must be true, false or empty");
    }
    details.runs_hot = data.runs_hot;
  }

  if (data.box_contents !== undefined) {
    if (data.box_contents !== null && !Array.isArray(data.box_contents)) {
      throw new Error("What's in the box must be a list");
    }
    const items = (data.box_contents ?? [])
      .filter((item: unknown): item is string => typeof item === "string")
      .map((item: string) => item.trim().slice(0, MAX_BOX_ITEM_LENGTH))
      .filter(Boolean)
      .slice(0, MAX_BOX_ITEMS);
    details.box_contents = items.length ? items : null;
  }

  if (data.condition_note !== undefined) {
    if (data.condition_note !== null && typeof data.condition_note !== "string") {
      throw new Error("Condition must be text");
    }
    details.condition_note = data.condition_note?.trim().slice(0, MAX_CONDITION_LENGTH) || null;
  }

  return details;
}
