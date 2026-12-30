import { test, expect } from "../fixtures/auth";
import { COSTUMES, addToCart, bookingOf, payWithReceipt } from "../helpers/seed";

test("renter pays the shop directly, the shop checks the receipt and says yes", async ({ renterPage, vendorPage }) => {
  await addToCart(renterPage, COSTUMES.harry, 21);
  const booking = await payWithReceipt(renterPage, COSTUMES.harry);

  await vendorPage.goto(`/vendor/reservations/${booking.id}`);
  await expect(vendorPage.getByRole("heading", { name: `paid for ${COSTUMES.harry.name}` })).toBeVisible();
  await vendorPage.getByRole("button", { name: "See the receipt" }).click();
  await vendorPage.getByTestId("vendor-review-approve").click();
  await vendorPage.getByTestId("vendor-reservation-approve").click();
  await expect(vendorPage.getByRole("heading", { name: `Pack ${COSTUMES.harry.name}` })).toBeVisible();

  expect((await bookingOf(renterPage, COSTUMES.harry)).status).toBe("CONFIRMED");
  await renterPage.goto(`/reservations/${booking.id}`);
  await expect(renterPage.getByRole("button", { name: "Cancel this rental" })).toHaveCount(0);
});
