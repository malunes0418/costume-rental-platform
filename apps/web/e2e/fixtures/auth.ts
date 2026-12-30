import path from "path";
import { test as base, expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { AUTH_DIR } from "../helpers/seed";

async function pageFromStorage(
  browser: Browser,
  storageFile: string,
  baseURL: string | undefined,
  use: (page: Page) => Promise<void>
) {
  const context = await browser.newContext({
    storageState: path.join(AUTH_DIR, storageFile),
    baseURL
  });
  const page = await context.newPage();
  await use(page);
  await context.close();
}

export const test = base.extend<{
  renterPage: import("@playwright/test").Page;
  vendorPage: import("@playwright/test").Page;
  paidShopPage: import("@playwright/test").Page;
  adminPage: import("@playwright/test").Page;
}>({
  renterPage: async ({ browser, baseURL }, use) => {
    await pageFromStorage(browser, "renter.json", baseURL, use);
  },
  vendorPage: async ({ browser, baseURL }, use) => {
    await pageFromStorage(browser, "vendor.json", baseURL, use);
  },
  paidShopPage: async ({ browser, baseURL }, use) => {
    await pageFromStorage(browser, "paid-shop.json", baseURL, use);
  },
  adminPage: async ({ browser, baseURL }, use) => {
    await pageFromStorage(browser, "admin.json", baseURL, use);
  }
});

export { expect };
