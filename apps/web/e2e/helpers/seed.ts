import fs from "fs";
import path from "path";
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";

export const ACCOUNTS = {
  renter: { email: "customer1@example.com", password: "password123" },
  vendor: { email: "vendor1@example.com", password: "password123" },
  admin: { email: "admin@admin.com", password: "admin" },
  pendingVendor: { email: "vendor13@example.com", password: "password123" }
} as const;

export const AUTH_DIR = path.join(__dirname, "../.auth");

export const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

export function pngFile(name = "proof.png") {
  return { name, mimeType: "image/png", buffer: PNG_1X1 };
}

export async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByTestId("login-email").fill(email);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

export async function apiLogin(request: APIRequestContext, email: string, password: string) {
  const response = await request.post("http://localhost:4000/api/auth/login", {
    data: { email, password }
  });
  if (!response.ok()) {
    throw new Error(`API login failed for ${email}: ${response.status()} ${await response.text()}`);
  }
  return response;
}

export function ensureAuthDir() {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
}

const DATE_LOCALE = "en-US";
const VENDOR1_USER_ID = 2;

export function futureRange(daysOut = 21, length = 2) {
  const start = new Date();
  start.setDate(start.getDate() + daysOut);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + length);
  return { start, end };
}

async function selectCalendarDay(page: Page, date: Date) {
  const calendar = page.locator("[data-slot=calendar]");
  await expect(calendar).toBeVisible();

  const targetMonth = date.toLocaleDateString(DATE_LOCALE, { month: "long", year: "numeric" });
  for (let i = 0; i < 3; i++) {
    if (await calendar.getByText(targetMonth).isVisible()) break;
    await calendar.getByRole("button", { name: /next month/i }).click();
  }

  await calendar.locator(`[data-day="${date.toLocaleDateString(DATE_LOCALE)}"]`).click();
}

export async function pickRentalDates(page: Page, daysOut = 21) {
  const { start, end } = futureRange(daysOut);

  await page.getByRole("button", { name: "Start date" }).click();
  await selectCalendarDay(page, start);
  await page.getByRole("button", { name: "End date" }).click();
  await selectCalendarDay(page, end);
}

export async function firstActiveCostumeId(page: Page): Promise<number> {
  const response = await page.request.get("http://localhost:4000/api/costumes?page=1");
  const body = (await response.json()) as { data: Array<{ id: number }> };
  const match = body.data?.[0];
  if (!match) throw new Error("No costumes in GET /api/costumes data[]");
  return Number(match.id);
}

export async function vendorCostumeIds(page: Page, ownerId = VENDOR1_USER_ID): Promise<number[]> {
  const response = await page.request.get("http://localhost:4000/api/costumes?page=1&pageSize=50");
  const body = (await response.json()) as { data: Array<{ id: number; owner_id?: number }> };
  const ids = (body.data || [])
    .filter((row) => Number(row.owner_id) === ownerId)
    .map((row) => Number(row.id));
  if (ids.length === 0) {
    throw new Error(`No costumes for owner_id=${ownerId} in GET /api/costumes`);
  }
  return ids;
}

export async function renterReservations(
  page: Page
): Promise<Array<{ id: number; status: string; items?: Array<{ costume_id: number }> }>> {
  const response = await page.request.get("http://localhost:4000/api/reservations/my");
  if (!response.ok()) {
    throw new Error(`GET /api/reservations/my failed: ${response.status()} ${await response.text()}`);
  }
  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error("GET /api/reservations/my did not return a raw array");
  }
  return body as Array<{ id: number; status: string; items?: Array<{ costume_id: number }> }>;
}

export async function bookableVendorCostumeIds(page: Page): Promise<number[]> {
  const [vendorIds, reservations] = await Promise.all([vendorCostumeIds(page), renterReservations(page)]);
  const inCart = new Set(
    reservations
      .filter((row) => row.status === "CART")
      .flatMap((row) => (row.items ?? []).map((item) => Number(item.costume_id)))
  );
  const available = vendorIds.filter((id) => !inCart.has(id));
  return available.length > 0 ? available : vendorIds;
}

async function chooseSavedLocationIfAsked(dialog: Locator, page: Page) {
  const savedLocation = dialog.getByRole("button", { name: /saved location/i });
  if (!(await savedLocation.isVisible())) return;
  await savedLocation.click();
  const trigger = dialog.locator("[data-slot=select-trigger]").first();
  if (!(await trigger.isVisible())) return;
  const value = (await trigger.innerText()).trim();
  if (!value || /choose location/i.test(value)) {
    await trigger.click();
    await page.getByRole("option").first().click();
  }
}

export async function completeReservationWizard(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const confirm = dialog.getByRole("button", { name: /confirm reservation|add to cart/i });

  for (let step = 0; step < 4; step++) {
    if (await confirm.isVisible()) break;
    await chooseSavedLocationIfAsked(dialog, page);
    await dialog.getByRole("button", { name: /^next$/i }).click();
    await expect(confirm.or(dialog.getByRole("button", { name: /^next$/i }))).toBeVisible();
  }

  await expect(confirm).toBeVisible();
  await confirm.click();
  await expect(page.getByText(/added to cart|already in your cart/i).first()).toBeVisible();
  await expect(dialog).toBeHidden();
}

export async function checkoutCartWithProof(page: Page) {
  const toast = page.locator("[data-sonner-toast]").first();
  if (await toast.isVisible()) await toast.click();

  const checkout = page.locator('[data-testid="cart-checkout"]:not([disabled])').first();
  try {
    await expect(checkout).toBeVisible({ timeout: 8_000 });
  } catch {
    await page.getByRole("button", { name: /open cart/i }).click();
    await expect(checkout).toBeVisible();
  }
  await checkout.click();
  await page.getByTestId("payment-proof-input").setInputFiles(pngFile());
  await page.getByTestId("payment-proof-submit").click();

  const success = page.getByText(/payment received|curtain call/i).first();
  const alert = page.getByRole("alert");
  await expect(success.or(alert)).toBeVisible();
  if (!(await success.isVisible()) && (await alert.isVisible())) {
    throw new Error(`Payment did not succeed: ${(await alert.innerText()).trim()}`);
  }
  await expect(success).toBeVisible();
}
