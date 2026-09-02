import { test, expect } from "../fixtures/auth";
import { vendorCostumeIds } from "../helpers/seed";

test("renter message appears in vendor inbox", async ({ renterPage, vendorPage }) => {
  await renterPage.setViewportSize({ width: 1440, height: 900 });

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
  await expect(renterPage.getByRole("log").getByText(body)).toBeVisible();
  await expect(renterPage.getByTestId("messenger-send")).toHaveText(/^send$/i);
  await expect(renterPage.getByText("0/2000")).toBeVisible();

  await vendorPage.goto("/vendor/messages");
  const ping = vendorPage.getByText(body);
  try {
    await expect(ping).toBeVisible({ timeout: 15_000 });
  } catch {
    await vendorPage.reload();
    const thread = vendorPage.getByRole("listitem", { name: /charlie customer/i });
    await expect(thread).toBeVisible();
    await thread.click();
    await expect(vendorPage.getByText(body)).toBeVisible();
  }
});
