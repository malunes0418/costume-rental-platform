import { test, expect } from "../fixtures/auth";
import { ACCOUNTS } from "../helpers/seed";

test("admin overview loads", async ({ adminPage }) => {
  await adminPage.goto("/admin");
  await expect(adminPage.getByRole("heading", { name: /housekeeping/i })).toBeVisible();
  await expect(adminPage.getByText(/unable to load platform overview/i)).toHaveCount(0);
});

test("admin approves a pending vendor", async ({ adminPage }) => {
  await adminPage.goto("/admin/vendors");
  const row = adminPage.locator(
    `[data-testid="admin-vendor-row"][data-email="${ACCOUNTS.pendingVendor.email}"]`
  );
  await expect(row).toBeVisible();
  await row.getByTestId("admin-vendor-approve").click();
  await adminPage.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect(row).toHaveCount(0);
  await adminPage.getByRole("button", { name: /all vendors/i }).click();
  await expect(adminPage.getByText(ACCOUNTS.pendingVendor.email)).toBeVisible();
  await expect(adminPage.getByText("APPROVED").first()).toBeVisible();
});
