import { test, expect } from "../fixtures/auth";
import { pngFile } from "../helpers/seed";

test("vendor creates a costume draft", async ({ vendorPage }) => {
  const name = `E2E Look ${Date.now()}`;
  await vendorPage.goto("/vendor/inventory");
  await vendorPage.getByRole("button", { name: /add listing|add a look|add costume/i }).click();

  const dialog = vendorPage.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: /add new costume/i })).toBeVisible();

  await vendorPage.getByTestId("costume-name").fill(name);
  await vendorPage.locator("#category").click();
  await vendorPage.getByRole("option").first().click();
  await vendorPage.getByLabel(/price per day/i).fill("100");
  await vendorPage.getByTestId("costume-image-input").setInputFiles(pngFile("look.png"));
  await expect(dialog.getByAltText("Preview 1")).toBeVisible();
  await vendorPage.getByTestId("costume-create-submit").click();
  await expect(vendorPage.getByText("Costume added successfully!")).toBeVisible();
  await expect(dialog).toHaveCount(0);

  const listed = vendorPage.getByRole("link", { name, exact: true });
  if (!(await listed.isVisible())) {
    await vendorPage.getByRole("group", { name: "Status filter" }).getByRole("button", { name: /^draft/i }).click();
  }
  await expect(listed).toBeVisible();
});
