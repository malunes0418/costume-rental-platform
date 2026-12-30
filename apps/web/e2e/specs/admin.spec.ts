import { test, expect } from "../fixtures/auth";
import { ACCOUNTS } from "../helpers/seed";

test("the team page shows what's waiting", async ({ adminPage }) => {
  await adminPage.goto("/admin");
  await expect(adminPage.getByRole("heading", { level: 1 })).toHaveText(/waiting|nothing/i);
  await expect(adminPage.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("the team approves a new shop", async ({ adminPage }) => {
  await adminPage.goto("/admin/vendors");
  const row = adminPage.locator(
    `[data-testid="admin-vendor-row"][data-email="${ACCOUNTS.pendingVendor.email}"]`
  );
  await expect(row).toBeVisible();
  await row.getByTestId("admin-vendor-approve").click();
  await adminPage.getByRole("dialog").or(adminPage.getByRole("alertdialog")).getByRole("button", { name: "Approve" }).click();
  await expect(row).toHaveCount(0);
  await adminPage.getByRole("group", { name: "Shops" }).getByRole("button", { name: /^open/i }).click();
  await expect(adminPage.getByText(ACCOUNTS.pendingVendor.email)).toBeVisible();
});
