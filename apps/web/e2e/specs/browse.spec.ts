import { test, expect } from "@playwright/test";
import { COSTUMES, manilaDay, pickWearDay } from "../helpers/seed";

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

test("a day that's already chosen puts the button in reach on a laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`/costumes/${COSTUMES.raiden.id}?wear=${manilaDay(60)}`);
  const panel = page.locator("#book");
  await expect(page.getByTestId("reserve-cta")).toBeInViewport({ ratio: 1 });
  await expect(panel.locator('[data-slot="calendar"]')).toHaveCount(0);

  const change = panel.getByRole("button", { name: "Change the day" });
  await change.press("Enter");
  await panel.locator('[data-day][aria-pressed="false"]:enabled').first().press("Enter");
  await expect(change).toBeFocused();
});
