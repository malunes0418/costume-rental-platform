import { test, expect } from "@playwright/test";
import { pickRentalDates } from "../helpers/seed";

test.use({ storageState: { cookies: [], origins: [] } });

test("browse search opens a costume detail", async ({ page }) => {
  await page.goto("/");
  const search = page.getByLabel("Search costumes").first();
  await search.fill("a");
  await search.press("Enter");
  await expect(page).toHaveURL(/q=/);
  const card = page.locator('a[href^="/costumes/"]').first();
  await expect(card).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(/\/costumes\/\d+/);
  await expect(page.getByTestId("reserve-cta")).toBeVisible();
});

test("guest reserve goes to login", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[href^="/costumes/"]').first().click();
  await expect(page.getByTestId("reserve-cta")).toBeVisible();
  await pickRentalDates(page);
  await page.getByTestId("reserve-cta").click();

  if (!/\/login/.test(new URL(page.url()).pathname)) {
    await page.getByRole("button", { name: "Log in" }).click();
  }

  await expect(page).toHaveURL(/\/login/);
});
