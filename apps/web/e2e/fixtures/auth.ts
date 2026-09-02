import path from "path";
import { test as base, expect } from "@playwright/test";
import { AUTH_DIR } from "../helpers/seed";

export const test = base.extend<{
  renterPage: import("@playwright/test").Page;
  vendorPage: import("@playwright/test").Page;
  adminPage: import("@playwright/test").Page;
}>({
  renterPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: path.join(AUTH_DIR, "renter.json")
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  vendorPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: path.join(AUTH_DIR, "vendor.json")
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  adminPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: path.join(AUTH_DIR, "admin.json")
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  }
});

export { expect };
