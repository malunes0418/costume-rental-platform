import fs from "fs";
import path from "path";
import { expect, type Page } from "@playwright/test";

export const API = process.env.E2E_API_URL || "http://localhost:4000";
const PAYMONGO = process.env.E2E_PAYMONGO_URL || "http://localhost:4010";

export const ACCOUNTS = {
  renter: { email: "customer1@example.com", password: "password123" },
  /** Gets paid straight into its own account, and checks receipts. */
  vendor: { email: "vendor1@example.com", password: "password123" },
  /** Gets paid through SnapCos and PayMongo. */
  paidShop: { email: "vendor2@example.com", password: "password123" },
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

export function ensureAuthDir() {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
}

/** The seeded costumes each spec books, so two specs never fight over the same dates. */
export const COSTUMES = {
  raiden: { id: 1, name: "Raiden Shogun", shop: "Alice's Wardrobe" },
  harry: { id: 13, name: "Harry Potter Robes", shop: "Alice's Wardrobe" },
  mandalorian: { id: 25, name: "Mandalorian Armor", shop: "Alice's Wardrobe" },
  miles: { id: 2, name: "Spider-Man Miles Morales", shop: "Cosplay Crafters" },
  captain: { id: 14, name: "Captain America", shop: "Cosplay Crafters" },
  knight: { id: 3, name: "Medieval Knight Armor", shop: "Fantasy Threads" },
  deadpool: { id: 26, name: "Deadpool Mercenary", shop: "Cosplay Crafters" }
} as const;

type SeedCostume = (typeof COSTUMES)[keyof typeof COSTUMES];

/** A day counted from today in Manila, where every booking is dated. */
export function manilaDay(daysOut: number) {
  return new Date(Date.now() + 8 * 3_600_000 + daysOut * 86_400_000).toISOString().slice(0, 10);
}

export async function pickWearDay(page: Page, daysOut: number) {
  const panel = page.locator("#book");
  const wanted = manilaDay(daysOut);
  const day = panel.locator(`[data-day="${wanted}"]`);
  const change = panel.getByRole("button", { name: "Change the day" });
  await expect(panel).toBeVisible();
  if (await change.isVisible()) await change.click();
  for (let i = 0; i < 12 && !(await day.isVisible()); i++) {
    await panel.getByRole("button", { name: "Next month" }).click();
  }
  await day.click();
  // The calendar shuts, and the panel says which day it is.
  await expect(change).toBeVisible();
  await expect(day).toHaveCount(0);
  const spoken = new Date(`${wanted}T00:00:00Z`);
  const weekday = spoken.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  await expect(panel.getByRole("definition").filter({ hasText: `${weekday} ${spoken.getUTCDate()}` }).first()).toBeVisible();
}

export type Booking = {
  id: number;
  status: string;
  total_price: string;
  deposit_amount: string;
  deposit_status: string;
  items?: Array<{ costume_id: number }>;
  refunds?: Array<{ purpose: string; status: string; amount: string }>;
};

export async function renterReservations(page: Page): Promise<Booking[]> {
  const response = await page.request.get(`${API}/api/reservations/my`);
  expect(response.ok(), `GET /api/reservations/my: ${response.status()}`).toBeTruthy();
  return (await response.json()) as Booking[];
}

/** The newest booking of a costume. */
export async function bookingOf(page: Page, costume: SeedCostume): Promise<Booking> {
  const found = (await renterReservations(page))
    .filter((row) => row.items?.some((item) => Number(item.costume_id) === costume.id))
    .sort((a, b) => b.id - a.id)[0];
  expect(found, `a booking of ${costume.name}`).toBeTruthy();
  return found;
}

/** Picks a day on the costume's page and adds it to the cart in one tap. */
export async function addToCart(page: Page, costume: SeedCostume, daysOut: number) {
  await page.goto(`/costumes/${costume.id}`);
  await expect(page.getByTestId("costume-name")).toHaveText(costume.name);
  await pickWearDay(page, daysOut);
  await page.getByTestId("reserve-cta").click();
  await expect(page.getByRole("link", { name: /in your cart/i })).toBeVisible();
}

async function startPaying(page: Page, costume: SeedCostume) {
  await page.goto("/cart");
  await page.getByRole("region", { name: costume.shop, exact: true }).getByTestId("cart-checkout").click();
}

/** Pays a shop's own account and shows the receipt. */
export async function payWithReceipt(page: Page, costume: SeedCostume) {
  await startPaying(page, costume);
  await page.getByTestId("payment-proof-input").setInputFiles(pngFile());
  await page.getByTestId("payment-proof-submit").click();
  await expect(page.getByTestId("checkout-success")).toBeVisible();
  return bookingOf(page, costume);
}

/** Pays on the stand-in for PayMongo's page. */
export async function payWithPayMongo(page: Page, costume: SeedCostume) {
  await startPaying(page, costume);
  await expect(page.getByRole("heading", { name: "Test payment page" })).toBeVisible();
  await page.getByRole("button", { name: "Pay" }).click();
  await expect(page.getByRole("heading", { name: /it's paid/i })).toBeVisible();
  return bookingOf(page, costume);
}

/** What PayMongo was asked to send back so far, in centavos. */
export async function payMongoRefunds(page: Page): Promise<Array<{ amount: number; status: string }>> {
  const response = await page.request.get(`${PAYMONGO}/_test/refunds`);
  return (await response.json()) as Array<{ amount: number; status: string }>;
}

export async function setDeposits(adminPage: Page, on: boolean) {
  await adminPage.goto("/admin/settings");
  const box = adminPage.getByRole("checkbox", { name: /charge deposits at checkout/i });
  await expect(box).toBeVisible();
  if ((await box.isChecked()) === on) return;
  await box.click();
  await adminPage.getByRole("button", { name: /^save/i }).click();
  await expect(adminPage.getByText(/^saved/i).first()).toBeVisible();
}

/** Fills in the photo step that is open. */
export async function sendSnap(page: Page) {
  const dialog = page.getByRole("dialog");
  await dialog.getByTestId("snap-input").setInputFiles(pngFile("snap.png"));
  await dialog.getByTestId("snap-submit").click();
  await expect(dialog).toBeHidden();
}
