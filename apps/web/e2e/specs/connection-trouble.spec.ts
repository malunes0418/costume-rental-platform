import { test as guest } from "@playwright/test";
import { test, expect } from "../fixtures/auth";
import { ACCOUNTS, COSTUMES, pickWearDay } from "../helpers/seed";

test("a calendar that didn't load says so, and works once it does", async ({ renterPage }) => {
  const bookedDays = "**/api/costumes/*/booked-days*";
  await renterPage.route(bookedDays, (route) => route.abort());
  await renterPage.goto(`/costumes/${COSTUMES.raiden.id}`);
  const notice = renterPage.locator("#book").getByText(/Booked days didn't load/);
  await expect(notice).toBeVisible();

  await renterPage.unroute(bookedDays);
  await renterPage.locator("#book").getByRole("button", { name: "Try again" }).click();
  await expect(notice).toHaveCount(0);
});

test("messages that didn't load are never called empty", async ({ renterPage }) => {
  await renterPage.route("**/api/conversations", (route) => route.abort());
  await renterPage.goto("/messages");
  const main = renterPage.getByRole("main");
  await expect(main.getByText(/We couldn't load your messages/)).toBeVisible();
  await expect(main.getByText("No messages yet")).toHaveCount(0);

  await renterPage.unroute("**/api/conversations");
  await main.getByRole("button", { name: "Try again" }).click();
  await expect(main.getByText(/We couldn't load your messages/)).toHaveCount(0);
});

test("a dropped connection doesn't look like being logged out", async ({ renterPage }) => {
  let tries = 0;
  await renterPage.route("**/api/auth/me", (route) => (tries++ === 0 ? route.abort() : route.continue()));
  await renterPage.goto("/reservations");
  await expect(renterPage.getByRole("button", { name: "Your account" })).toBeVisible();
  await expect(renterPage.getByRole("heading", { name: /^Log in to/ })).toHaveCount(0);
});

test("a costume a shop was adding is still there after looking around", async ({ vendorPage }) => {
  await vendorPage.goto("/vendor/inventory/new");
  await vendorPage.getByTestId("costume-name").fill("Half a dragon");
  await vendorPage.getByRole("link", { name: "Earnings" }).first().click();
  await expect(vendorPage).toHaveURL(/\/vendor\/earnings/);
  await vendorPage.goBack();
  await expect(vendorPage.getByTestId("costume-name")).toHaveValue("Half a dragon");

  await vendorPage.getByRole("button", { name: "Start again" }).click();
  await expect(vendorPage.getByTestId("costume-name")).toHaveValue("");
});

guest.describe("someone who isn't logged in", () => {
  guest.use({ storageState: { cookies: [], origins: [] } });

  guest("comes back to the same days after logging in", async ({ page }) => {
    await page.goto(`/costumes/${COSTUMES.harry.id}`);
    await pickWearDay(page, 47);
    await page.locator("#book").getByRole("button", { name: "One day more" }).click();
    await page.getByTestId("reserve-cta").click();
    await expect(page).toHaveURL(/\/login\?next=.*days/);
    await page.getByTestId("login-email").fill(ACCOUNTS.renter.email);
    await page.getByTestId("login-password").fill(ACCOUNTS.renter.password);
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL(new RegExp(`/costumes/${COSTUMES.harry.id}\\?wear=.*&days=2`));
    await expect(page.locator("#book").getByText("2 days", { exact: true })).toBeVisible();
  });

  guest("can join and carry on opening a shop", async ({ page }) => {
    await page.goto("/register?next=%2Fvendor%2Fapply");
    await page.getByTestId("register-email").fill(`opening-${Date.now()}@example.com`);
    await page.getByTestId("register-password").fill("password123");
    await page.getByTestId("register-submit").click();
    await expect(page).toHaveURL(/\/vendor\/apply$/);
  });
});
