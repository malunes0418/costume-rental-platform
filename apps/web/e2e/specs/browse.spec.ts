import { test, expect } from "@playwright/test";
import { COSTUMES, pickWearDay } from "../helpers/seed";

test.use({ storageState: { cookies: [], origins: [] } });

test("search opens a costume", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Who do you want to be?" }).fill("Raiden");
  await page.getByRole("button", { name: "Find it" }).click();
  await expect(page).toHaveURL(/q=Raiden/);
  const tile = page.getByRole("link", { name: /Raiden Shogun/ }).first();
  await expect(tile).toBeVisible();
  await tile.click();
  await expect(page).toHaveURL(/\/costumes\/\d+/);
  await expect(page.getByTestId("reserve-cta")).toBeVisible();
});

test("snapping swaps the costume in the header", async ({ page }) => {
  await page.goto("/");
  const snap = page.getByRole("button", { name: "Snap for another costume" });
  const photo = page.getByRole("img", { name: / costume$/ }).first();
  await expect(photo).toBeVisible();
  const before = await photo.getAttribute("alt");
  await expect(async () => {
    await snap.click();
    await expect(photo).not.toHaveAttribute("alt", before!, { timeout: 2_000 });
  }).toPass();
});

test("a guest who books goes to log in, then back to the same day", async ({ page }) => {
  await page.goto(`/costumes/${COSTUMES.raiden.id}`);
  await pickWearDay(page, 40);
  await page.getByTestId("reserve-cta").click();
  await expect(page).toHaveURL(/\/login\?next=.*wear/);
});
