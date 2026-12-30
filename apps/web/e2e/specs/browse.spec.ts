import { test, expect } from "@playwright/test";
import { pickRentalDates } from "../helpers/seed";

test.use({ storageState: { cookies: [], origins: [] } });

test("browse search opens a costume detail", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Who do you want to be?" });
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

test("a day picked on the home page follows through to booking", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Day you’ll wear it/ }).click();
  const calendar = page.locator("[data-slot=calendar]");
  await calendar.getByRole("button", { name: /next month/i }).click();
  await calendar.getByRole("button", { name: /\b15(th|,)/ }).click();
  await page.getByRole("button", { name: "Show what’s free" }).click();

  await expect(page).toHaveURL(/wear=\d{4}-\d{2}-15/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Free on .+, 15 /);

  const card = page.locator('a[href^="/costumes/"]').first();
  await expect(card).toHaveAttribute("href", /startDate=\d{4}-\d{2}-14&endDate=\d{4}-\d{2}-16/);
  await card.click();
  await expect(page.getByRole("button", { name: /14, \d{4}/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /16, \d{4}/ })).toBeVisible();
});

test("the home page offers the full list and a category", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Snap into character" })).toBeVisible();
  await page.getByRole("link", { name: /^See all/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "All costumes" })).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: "Superheroes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Superheroes" })).toBeVisible();
});
