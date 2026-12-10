import { describe, expect, it } from "vitest";
import { pickPrimaryCostumeImageUrl } from "./costumeImage";

describe("pickPrimaryCostumeImageUrl", () => {
  it("prefers the primary image", () => {
    expect(
      pickPrimaryCostumeImageUrl([
        { image_url: "secondary.jpg", is_primary: false },
        { image_url: "primary.jpg", is_primary: true }
      ])
    ).toBe("primary.jpg");
  });

  it("falls back to the first image that has a url", () => {
    expect(
      pickPrimaryCostumeImageUrl([
        { image_url: "", is_primary: true },
        { image_url: "only.jpg", is_primary: false }
      ])
    ).toBe("only.jpg");
  });

  it("returns null when the costume has no images", () => {
    expect(pickPrimaryCostumeImageUrl([])).toBeNull();
    expect(pickPrimaryCostumeImageUrl(null)).toBeNull();
  });
});
