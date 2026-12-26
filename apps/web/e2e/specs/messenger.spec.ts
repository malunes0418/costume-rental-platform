import type { Page } from "@playwright/test";
import { test, expect } from "../fixtures/auth";
import { vendorCostumeIds } from "../helpers/seed";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const SEED_VENDOR_USER_ID = 2;

async function gotoVendorCostume(page: Page) {
  const [costumeId] = await vendorCostumeIds(page);
  await page.goto(`/costumes/${costumeId}`);
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
  return costumeId;
}

async function clickMessageVendor(page: Page) {
  const desktopCta = page.getByTestId("message-vendor");
  if (await desktopCta.isVisible()) {
    await desktopCta.click();
    return;
  }
  const mobileCta = page.getByRole("button", { name: /^message vendor$/i });
  await expect(mobileCta).toBeVisible();
  await mobileCta.click();
}

async function openDesktopCostumeThread(page: Page) {
  await page.setViewportSize(DESKTOP);
  const costumeId = await gotoVendorCostume(page);
  await expect(page.getByTestId("message-vendor")).toBeVisible();
  await page.getByTestId("message-vendor").click();
  await expect(page.getByTestId("messenger-composer")).toBeVisible();
  return costumeId;
}

test("renter message appears in vendor inbox", async ({ renterPage, vendorPage }) => {
  await renterPage.setViewportSize(DESKTOP);

  const body = `e2e ping ${Date.now()}`;
  const [costumeId] = await vendorCostumeIds(renterPage);
  await renterPage.goto(`/costumes/${costumeId}`);
  await expect(renterPage.getByRole("link", { name: "Log in" })).toHaveCount(0);
  await expect(renterPage.getByTestId("message-vendor")).toBeVisible();
  await renterPage.getByTestId("message-vendor").click();
  const composer = renterPage.getByTestId("messenger-composer");
  await expect(composer).toBeVisible();
  await expect(composer).toBeEnabled();
  await composer.fill(body);
  await renterPage.getByTestId("messenger-send").click();
  await expect(renterPage.getByRole("log").getByText(body)).toHaveCount(1);
  await expect(renterPage.getByTestId("messenger-send")).toHaveText(/^send$/i);
  await expect(renterPage.getByText("0/2000")).toBeVisible();

  await vendorPage.goto("/vendor/messages");
  await expect(vendorPage.getByRole("listitem").first()).toBeVisible({ timeout: 15_000 });
  await vendorPage.reload();
  await expect(vendorPage.getByRole("listitem").first()).toBeVisible();

  const threadWithPing = vendorPage.getByRole("listitem").filter({ hasText: body });
  if (await threadWithPing.count()) {
    await threadWithPing.first().click();
  } else {
    const threads = vendorPage.getByRole("listitem");
    const total = await threads.count();
    for (let i = 0; i < total; i++) {
      const pending = vendorPage.waitForResponse(
        (res) => /\/api\/conversations\/\d+\/messages/.test(res.url()) && res.ok()
      );
      await threads.nth(i).click();
      await pending;
      if ((await vendorPage.getByRole("log").getByText(body).count()) > 0) break;
    }
  }
  await expect(vendorPage.getByRole("log").getByText(body)).toHaveCount(1);
});

test("navbar messenger icon and costume banner appear on desktop", async ({ renterPage }) => {
  await openDesktopCostumeThread(renterPage);

  await expect(renterPage.getByTestId("messenger-icon")).toBeVisible();
  await expect(renterPage.getByTestId("costume-banner")).toBeVisible();

  await renterPage.getByTestId("messenger-icon").click();
  await expect(renterPage.getByTestId("messenger-popover")).toBeVisible();
});

test("approved vendor desktop console shows the message popover", async ({ vendorPage }) => {
  await vendorPage.setViewportSize(DESKTOP);
  await vendorPage.goto("/vendor");
  const messages = vendorPage.getByRole("complementary").getByTestId("messenger-icon");
  await expect(messages).toBeVisible();
  await messages.click();
  await expect(vendorPage.getByTestId("messenger-popover")).toBeVisible();
});

test("counterpart menu opens the public vendor profile", async ({ renterPage }) => {
  await openDesktopCostumeThread(renterPage);

  await expect(renterPage.getByTestId("counterpart-menu")).toBeVisible();
  await renterPage.getByRole("button", { name: "Conversation actions" }).click();
  await renterPage.getByRole("menuitem", { name: /view profile/i }).click();

  await expect(renterPage).toHaveURL(new RegExp(`/vendors/${SEED_VENDOR_USER_ID}$`));
  await expect(renterPage.getByRole("heading", { name: /Alice's Wardrobe|Alice Wonderland/i })).toBeVisible();
});

test("typing indicator appears for the counterpart", async ({ renterPage, vendorPage }) => {
  await renterPage.setViewportSize(DESKTOP);
  await vendorPage.setViewportSize(DESKTOP);

  await vendorPage.goto("/vendor/messages");
  await expect(vendorPage.getByRole("heading", { name: "Messages" })).toBeVisible();

  const opened = renterPage.waitForResponse(
    (res) =>
      /\/api\/conversations\/?$/.test(new URL(res.url()).pathname) &&
      res.request().method() === "POST" &&
      res.ok()
  );
  const costumeId = await openDesktopCostumeThread(renterPage);
  const openResponse = await opened;
  const requestBody = openResponse.request().postDataJSON() as { costume_id?: unknown };
  expect(Number(requestBody?.costume_id)).toBe(costumeId);
  const payload = (await openResponse.json()) as { conversation?: { id?: number } };
  const conversationId = Number(payload.conversation?.id);
  expect(conversationId).toBeGreaterThan(0);

  await vendorPage.goto(`/vendor/messages?c=${conversationId}`);
  await expect(vendorPage.getByTestId("messenger-composer")).toBeVisible();

  const composer = renterPage.getByTestId("messenger-composer");
  await expect(composer).toBeEnabled();
  await composer.click();

  await expect(async () => {
    await composer.fill(`typing ${Date.now()}`);
    await expect(vendorPage.getByTestId("typing-indicator")).toBeVisible({ timeout: 2_500 });
  }).toPass({ timeout: 15_000, intervals: [1_000, 2_000] });

  await composer.fill("");
  await composer.blur();
  await expect(vendorPage.getByTestId("typing-indicator")).toBeHidden({ timeout: 10_000 });
});

test("mobile message-vendor routes to the inbox composer", async ({ renterPage }) => {
  await renterPage.setViewportSize(MOBILE);
  await gotoVendorCostume(renterPage);
  await clickMessageVendor(renterPage);

  await expect(renterPage).toHaveURL(/\/messages\?c=/);
  await expect(renterPage.getByTestId("messenger-composer")).toBeVisible();
  await expect(renterPage.getByRole("complementary", { name: "Messages" })).toBeHidden();
});

test("public vendor profile is visible without login", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    baseURL
  });
  const page = await context.newPage();
  try {
    const response = await page.goto(`/vendors/${SEED_VENDOR_USER_ID}`);
    expect(response?.status() ?? 200).toBeLessThan(400);
    await expect(page.getByText("Vendor not found")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Alice's Wardrobe|Alice Wonderland/i })).toBeVisible();
    await expect(page.getByText(/Alice's Wardrobe fits stage gowns and character looks/i)).toBeVisible();
    await expect(page.getByText(/^Offline$/)).toHaveCount(0);
    await expect(page.locator('a[href^="/costumes/"]').first()).toBeVisible();
    await expect(page.getByText(/@example\.com/)).toHaveCount(0);
  } finally {
    await context.close();
  }
});
