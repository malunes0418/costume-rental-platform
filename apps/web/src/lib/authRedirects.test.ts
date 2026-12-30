import { describe, expect, it } from "vitest";

import { resolvePostLoginPath } from "./authRedirects";

const renter = { role: "USER", vendor_status: "NONE" };
const shop = { role: "USER", vendor_status: "APPROVED" };
const applicant = { role: "USER", vendor_status: "PENDING" };
const team = { role: "ADMIN", vendor_status: "NONE" };

describe("resolvePostLoginPath", () => {
  it("goes back to the page someone came from", () => {
    expect(resolvePostLoginPath(renter, "/costumes/3?wear=2030-01-05&days=3")).toBe("/costumes/3?wear=2030-01-05&days=3");
    expect(resolvePostLoginPath(renter, "/vendors/4")).toBe("/vendors/4");
  });

  it("lets anyone but the team carry on opening a shop", () => {
    expect(resolvePostLoginPath(renter, "/vendor/apply")).toBe("/vendor/apply");
    expect(resolvePostLoginPath(team, "/vendor/apply")).toBe("/admin");
  });

  it("only opens the shop pages for shops, and the team pages for the team", () => {
    expect(resolvePostLoginPath(shop, "/vendor/reservations/9")).toBe("/vendor/reservations/9");
    expect(resolvePostLoginPath(applicant, "/vendor/inventory")).toBe("/vendor/inventory");
    expect(resolvePostLoginPath(renter, "/vendor/inventory")).toBe("/");
    expect(resolvePostLoginPath(team, "/admin/disputes/2")).toBe("/admin/disputes/2");
    expect(resolvePostLoginPath(renter, "/admin/disputes/2")).toBe("/");
  });

  it("never leaves the site", () => {
    for (const next of ["//evil.test", "https://evil.test", "/\\evil.test", "/\t/evil.test", "/\n/evil.test", "javascript:alert(1)"]) {
      expect(resolvePostLoginPath(renter, next)).toBe("/");
    }
  });

  it("starts people where they belong without a page to go back to", () => {
    expect(resolvePostLoginPath(renter, null)).toBe("/");
    expect(resolvePostLoginPath(shop, "")).toBe("/vendor");
    expect(resolvePostLoginPath(team, "/login?next=/admin")).toBe("/admin");
  });
});
