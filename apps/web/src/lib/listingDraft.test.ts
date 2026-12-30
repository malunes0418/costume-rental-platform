import { describe, expect, it } from "vitest";

import { keepsLine, normalRental, snapAdvice, toListingDraft, toListingPayload, whatsMissing } from "./listingDraft";
import type { VendorCostume } from "./vendor";

const saved = {
  id: 1,
  name: "Deadpool",
  category: "Superheroes",
  category_label: null,
  pricing_mode: "PER_DAY",
  base_price_per_day: "500.00",
  deposit_amount: "800.00",
  stock: 2,
  height_min_cm: 165,
  runs_hot: false,
  box_contents: ["Mask", "Suit"],
  CostumeImages: [
    { id: 2, image_url: "/b.jpg", is_primary: false, slot: "BACK" },
    { id: 1, image_url: "/a.jpg", is_primary: true, slot: null, width: 1200, height: 1600 },
    { id: 3, image_url: "/c.jpg", is_primary: false, slot: null }
  ]
} as unknown as VendorCostume;

describe("a listing being edited", () => {
  it("survives being opened and saved untouched", () => {
    expect(toListingPayload(toListingDraft(saved))).toMatchObject({
      name: "Deadpool",
      base_price_per_day: 500,
      package_price: null,
      deposit_amount: 800,
      stock: 2,
      height_min_cm: 165,
      height_max_cm: null,
      runs_hot: false,
      box_contents: ["Mask", "Suit"],
      images: [
        { image_url: "/a.jpg", slot: "FRONT" },
        { image_url: "/b.jpg", slot: "BACK" },
        { image_url: "/c.jpg", slot: null }
      ]
    });
  });

  it("only keeps a made up category name for Other", () => {
    const draft = { ...toListingDraft(saved), categoryLabel: "Mascots" };
    expect(toListingPayload(draft).category_label).toBeNull();
    expect(toListingPayload({ ...draft, category: "Other" }).category_label).toBe("Mascots");
  });

  it("prices a normal booking as three days", () => {
    const draft = toListingDraft(saved);
    expect(normalRental(draft)).toBe(1500);
    expect(keepsLine(1500, 0.1)).toBe("A normal 3 day rental costs ₱1,500. You keep ₱1,350.");
    expect(normalRental({ ...draft, pricing: "PACKAGE", packagePrice: "1200", packageDays: "2", extraDay: "300" })).toBe(1500);
    expect(normalRental({ ...draft, perDay: "" })).toBeNull();
  });

  it("asks for a photo only when it goes on the rack", () => {
    const blank = { ...toListingDraft(), name: "Iron Man", category: "Superheroes", perDay: "400" };
    expect(whatsMissing(blank, false)).toBeNull();
    expect(whatsMissing(blank, true)).toBe("Add a snap of the front.");
    expect(whatsMissing({ ...blank, perDay: "0" }, false)).toBe("Set a price.");
  });
});

describe("what we say about a front photo", () => {
  const photo = { image_url: "/a.jpg", slot: "FRONT" as const };

  it("is happy with a big upright one", () => {
    expect(snapAdvice({ ...photo, width: 1200, height: 1600, light: 0.5 })).toMatchObject({ ok: true });
  });

  it("names the one thing that would help most", () => {
    expect(snapAdvice({ ...photo, width: 700, height: 900 })?.title).toContain("a bigger photo");
    expect(snapAdvice({ ...photo, width: 1600, height: 900 })?.title).toContain("an upright photo");
    expect(snapAdvice({ ...photo, width: 1200, height: 1600, light: 0.1 })?.title).toContain("a brighter photo");
  });

  it("says nothing about a photo it can't measure", () => {
    expect(snapAdvice(photo)).toBeNull();
  });
});
