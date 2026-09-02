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
  await expect(vendorPage.getByRole("log").getByText(body)).toBeVisible();
});
