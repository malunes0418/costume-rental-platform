import { describe, expect, it } from "vitest";
import { BROWSE_ALL_HREF, isLandingView } from "./browseView";

describe("isLandingView", () => {
  it("is the home page with nothing chosen", () => {
    expect(isLandingView("/", new URLSearchParams())).toBe(true);
  });

  it("gives way to results once anything is chosen", () => {
    expect(isLandingView("/", new URLSearchParams("wear=2027-02-13"))).toBe(false);
    expect(isLandingView("/", new URLSearchParams(BROWSE_ALL_HREF.slice(2)))).toBe(false);
  });

  it("is never true on other pages", () => {
    expect(isLandingView("/wishlist", new URLSearchParams())).toBe(false);
  });
});
