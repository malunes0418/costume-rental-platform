import { test, expect, type Page } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

async function pickRentalDates(page: Page) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + 21);
  const end = new Date(start);
  end.setDate(end.getDate() + 2);

  await page.getByRole("button", { name: "Start date" }).click();
  await selectCalendarDay(page, start);
  await page.getByRole("button", { name: "End date" }).click();
  await selectCalendarDay(page, end);
}

async function selectCalendarDay(page: Page, date: Date) {
  const calendar = page.locator("[data-slot=calendar]");
  await expect(calendar).toBeVisible();

  const targetMonth = date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  for (let i = 0; i < 3; i++) {
    if (await calendar.getByText(targetMonth).isVisible()) break;
    await calendar.getByRole("button", { name: /next month/i }).click();
  }

  await calendar.locator(`[data-day="${date.toLocaleDateString()}"]`).click();
}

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
