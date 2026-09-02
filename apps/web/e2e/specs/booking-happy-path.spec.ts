import { test, expect } from "../fixtures/auth";
import {
  checkoutCartWithProof,
  completeReservationWizard,
  pickRentalDates,
  renterReservations,
  bookableVendorCostumeIds
} from "../helpers/seed";

test("renter books, pays, vendor confirms", async ({ renterPage, vendorPage }) => {
  test.setTimeout(90_000);

  const costumeIds = await bookableVendorCostumeIds(renterPage);
  await renterPage.goto("/");
  await renterPage.goto(`/costumes/${costumeIds[0]}`);
  await expect(renterPage.getByTestId("reserve-cta")).toBeVisible();

  await pickRentalDates(renterPage, 21);
  await renterPage.getByTestId("reserve-cta").click();
  await completeReservationWizard(renterPage);
  await checkoutCartWithProof(renterPage);

  const list = await renterReservations(renterPage);
  const booking = list.find((row) => ["PENDING_PAYMENT", "PENDING_VENDOR_REVIEW"].includes(row.status));
  expect(booking, "renter should have a post-checkout reservation").toBeTruthy();

  await vendorPage.goto("/vendor/reservations");
  await vendorPage.getByRole("button", { name: /^review$/i }).first().click();
  await vendorPage.getByTestId("vendor-review-approve").click();
  await expect(vendorPage.getByText(/payment verified/i)).toBeVisible();

  const approve = vendorPage.getByTestId("vendor-reservation-approve");
  await expect(approve).toBeVisible();
  await approve.scrollIntoViewIfNeeded();
  await approve.click();
  await expect(vendorPage.getByText(/reservation approved/i)).toBeVisible();

  const rows = await renterReservations(renterPage);
  expect(rows.some((row) => row.status === "CONFIRMED")).toBeTruthy();

  await vendorPage.goto("/vendor/reservations");
  await expect(vendorPage.getByText(/confirmed/i).first()).toBeVisible();
});
