import fs from "fs";
import path from "path";
import type { APIRequestContext, Page } from "@playwright/test";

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
