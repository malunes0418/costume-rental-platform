import { test, expect } from "../fixtures/auth";
import { COSTUMES, addToCart, bookingOf, payWithReceipt, pngFile } from "../helpers/seed";

test("a shop that says no after being paid sends the money back", async ({ renterPage, vendorPage }) => {
  const costume = COSTUMES.mandalorian;
  await addToCart(renterPage, costume, 28);
  const booking = await payWithReceipt(renterPage, costume);

  await vendorPage.goto(`/vendor/reservations/${booking.id}`);
  await vendorPage.getByRole("button", { name: "See the receipt" }).click();
  await vendorPage.getByTestId("vendor-review-approve").click();
  await vendorPage.getByTestId("vendor-reservation-reject").click();
  await vendorPage.getByRole("button", { name: "Decline" }).last().click();

  // Declining leaves the shop with one job: send the money back and prove it.
  await vendorPage.getByRole("button", { name: "I sent it" }).click();
  const dialog = vendorPage.getByRole("dialog");
  await dialog.getByTestId("refund-proof-input").setInputFiles(pngFile("refund.png"));
  await dialog.getByRole("button", { name: "I sent it" }).click();
  await expect(dialog).toBeHidden();

  await renterPage.goto(`/reservations/${booking.id}`);
  await renterPage.getByRole("button", { name: "Yes, it's here" }).click();
  await expect(renterPage.getByText(/is back with you/)).toBeVisible();

  const after = await bookingOf(renterPage, costume);
  expect(after.status).toBe("REJECTED_BY_VENDOR");
  expect(after.refunds?.map((refund) => refund.status)).toEqual(["SUCCEEDED"]);
});
