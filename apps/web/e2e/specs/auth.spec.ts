import { test, expect } from "@playwright/test";
import { ACCOUNTS } from "../helpers/seed";

test.use({ storageState: { cookies: [], origins: [] } });

test("login success lands signed in", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("login-email").fill(ACCOUNTS.renter.email);
  await page.getByTestId("login-password").fill(ACCOUNTS.renter.password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
});

test("login failure stays on /login", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("login-email").fill(ACCOUNTS.renter.email);
  await page.getByTestId("login-password").fill("wrong-password");
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("alert").or(page.getByText(/invalid|incorrect|failed/i))).toBeVisible();
});
