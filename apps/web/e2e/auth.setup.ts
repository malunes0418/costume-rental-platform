import path from "path";
import { test as setup } from "@playwright/test";
import { ACCOUNTS, AUTH_DIR, ensureAuthDir, loginViaUi } from "./helpers/seed";

ensureAuthDir();

setup("authenticate renter", async ({ page }) => {
  await loginViaUi(page, ACCOUNTS.renter.email, ACCOUNTS.renter.password);
  await page.context().storageState({ path: path.join(AUTH_DIR, "renter.json") });
});

setup("authenticate vendor", async ({ page }) => {
  await loginViaUi(page, ACCOUNTS.vendor.email, ACCOUNTS.vendor.password);
  await page.context().storageState({ path: path.join(AUTH_DIR, "vendor.json") });
});

setup("authenticate the shop paid through PayMongo", async ({ page }) => {
  await loginViaUi(page, ACCOUNTS.paidShop.email, ACCOUNTS.paidShop.password);
  await page.context().storageState({ path: path.join(AUTH_DIR, "paid-shop.json") });
});

setup("authenticate admin", async ({ page }) => {
  await loginViaUi(page, ACCOUNTS.admin.email, ACCOUNTS.admin.password);
  await page.context().storageState({ path: path.join(AUTH_DIR, "admin.json") });
});
