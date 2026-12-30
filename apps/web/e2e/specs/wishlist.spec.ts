import { test, expect } from "../fixtures/auth";
import { COSTUMES } from "../helpers/seed";

test("renter saves a costume and finds it again", async ({ renterPage }) => {
  const { id, name } = COSTUMES.raiden;
  const loaded = renterPage.waitForResponse((res) => res.url().endsWith("/api/wishlist") && res.ok());
  await renterPage.goto(`/costumes/${id}`);
  await loaded;
  const save = renterPage.getByRole("button", { name: "Save it" });
  const saved = renterPage.getByRole("button", { name: "Saved", exact: true });
  await expect(save.or(saved)).toBeVisible();
  // The demo data may have saved it already.
  if (await saved.isVisible()) {
    await saved.click();
    await expect(save).toBeVisible();
  }
  await save.click();
  await expect(saved).toBeVisible();

  await renterPage.goto("/wishlist");
  await expect(renterPage.getByRole("main").getByRole("link", { name: new RegExp(name) }).first()).toBeVisible();
});
