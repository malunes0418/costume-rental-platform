import { test, expect } from "../fixtures/auth";
import { pngFile } from "../helpers/seed";

test("a shop saves a costume for later", async ({ vendorPage }) => {
  const name = `E2E Look ${Date.now()}`;
  await vendorPage.goto("/vendor/inventory");
  await vendorPage.getByRole("link", { name: /add a costume/i }).first().click();
  await expect(vendorPage).toHaveURL(/\/vendor\/inventory\/new/);

  await vendorPage.getByTestId("costume-name").fill(name);
  await vendorPage.getByRole("group", { name: "Kind" }).getByRole("button").first().click();
  await vendorPage.getByLabel("Pesos a day").fill("100");
  await vendorPage.getByTestId("costume-image-input").setInputFiles(pngFile("look.png"));
  await expect(vendorPage.getByText("₱270").first()).toBeVisible();
  await vendorPage.getByRole("button", { name: "Save for later" }).click();
  await expect(vendorPage).toHaveURL(/\/vendor\/inventory$/);
  await expect(vendorPage.getByText(name)).toBeVisible();
});
