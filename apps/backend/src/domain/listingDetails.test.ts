import { describe, expect, it } from "vitest";
import { readListingDetails } from "./listingDetails";

describe("readListingDetails", () => {
  it("leaves out fields that were not sent", () => {
    expect(readListingDetails({ name: "Elsa" })).toEqual({});
  });

  it("clears a field sent empty instead of guessing a value", () => {
    expect(readListingDetails({ chest_max_cm: "", box_contents: [], condition_note: "  " })).toEqual({
      chest_max_cm: null,
      box_contents: null,
      condition_note: null
    });
  });

  it("trims box contents and drops blanks", () => {
    expect(readListingDetails({ box_contents: [" Helmet ", "", 4, "Boots"] }).box_contents).toEqual(["Helmet", "Boots"]);
  });

  it("checks a new height against the one already saved", () => {
    expect(() => readListingDetails({ height_min_cm: 190 }, { height_max_cm: 180 })).toThrow("Shortest height");
  });

  it("rejects impossible measurements", () => {
    expect(() => readListingDetails({ waist_max_cm: 5 })).toThrow("Waist must be a whole number");
    expect(() => readListingDetails({ runs_hot: "yes" })).toThrow("runs_hot");
  });
});
