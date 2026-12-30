import type { Page } from "@playwright/test";

import { test, expect } from "../fixtures/auth";
import { COSTUMES } from "../helpers/seed";

const WHITE = "rgb(255, 255, 255)";
const INK = "rgb(23, 21, 26)";

/** Focus that comes from the keyboard, so the ring shows. */
async function ringOn(page: Page, control: ReturnType<Page["getByRole"]>) {
  await page.keyboard.press("Tab");
  await control.focus();
  return control.evaluate((element) => getComputedStyle(element).outlineColor);
}

test("the browser tab says which page is open", async ({ renterPage, vendorPage, adminPage }) => {
  await renterPage.goto(`/costumes/${COSTUMES.raiden.id}`);
  await expect(renterPage).toHaveTitle(`${COSTUMES.raiden.name} | SnapCos`);
  await renterPage.goto("/costumes/99999");
  await expect(renterPage).toHaveTitle("Costume | SnapCos");
  await renterPage.goto("/vendors/2");
  await expect(renterPage).toHaveTitle(`${COSTUMES.raiden.shop} | SnapCos`);
  await vendorPage.goto(`/vendor/inventory/${COSTUMES.raiden.id}`);
  await expect(vendorPage).toHaveTitle("Edit a costume | SnapCos shop");
  await vendorPage.getByRole("link", { name: "Rentals" }).first().click();
  await expect(vendorPage).toHaveTitle("Rentals | SnapCos shop");
  await adminPage.goto("/admin");
  await expect(adminPage).toHaveTitle("Waiting | SnapCos team");
});

test("the focus ring stands out from what is behind the button", async ({ vendorPage: page }) => {
  await page.goto("/vendor/inventory");
  await expect(page.getByRole("link", { name: "Add a costume" }).first()).toBeVisible();
  // Ink words on a coral pill, in a near-black header.
  expect(await ringOn(page, page.getByRole("main").getByRole("button", { name: /^All/ }))).toBe(INK);
  expect(await ringOn(page, page.locator("section").getByRole("link", { name: "Add a costume" }))).toBe(WHITE);
  expect(await ringOn(page, page.getByRole("link", { name: "SnapCos home" }))).toBe(WHITE);
});
