import { test, expect } from "../fixtures/auth";
import { vendorCostumeIds } from "../helpers/seed";

test("renter can add a costume to the wishlist", async ({ renterPage }) => {
  const costumeIds = await vendorCostumeIds(renterPage);
  let savedId: number | null = null;

  for (const id of costumeIds) {
    await renterPage.goto(`/costumes/${id}`);
    await expect(renterPage.getByTestId("reserve-cta")).toBeVisible();

    const save = renterPage.getByRole("button", { name: "Save to wishlist" }).first();
    const remove = renterPage.getByRole("button", { name: "Remove from wishlist" }).first();
    await expect(save.or(remove)).toBeVisible();
    if (await save.isVisible()) {
      await save.click();
      await expect(renterPage.getByText("Saved to wishlist.")).toBeVisible();
      savedId = id;
      break;
    }
  }

  expect(savedId, "expected a costume whose wishlist button still says Save").toBeTruthy();

  await renterPage.goto("/wishlist");
  await expect(renterPage.locator(`a[href="/costumes/${savedId}"]`).first()).toBeVisible();
  await expect(renterPage.getByText("Nothing saved yet")).toHaveCount(0);
});
