import { test, expect } from "../fixtures/auth";
import {
  checkoutCartWithProof,
  completeReservationWizard,
  pickRentalDates,
  renterReservations,
  bookableVendorCostumeIds
} from "../helpers/seed";

test("vendor can reject after payment is verified", async ({ renterPage, vendorPage }) => {
  test.setTimeout(90_000);

  const costumeIds = await bookableVendorCostumeIds(renterPage);
  const costumeId = costumeIds[1] ?? costumeIds[0];
  await renterPage.goto("/");
  await renterPage.goto(`/costumes/${costumeId}`);
  await expect(renterPage.getByTestId("reserve-cta")).toBeVisible();

  await pickRentalDates(renterPage, 28);
  await renterPage.getByTestId("reserve-cta").click();
  await completeReservationWizard(renterPage);
  await checkoutCartWithProof(renterPage);

  await vendorPage.goto("/vendor/reservations");
  await vendorPage.getByRole("button", { name: /^review$/i }).first().click();
  await vendorPage.getByTestId("vendor-review-approve").click();
  await expect(vendorPage.getByText(/payment verified/i)).toBeVisible();

  const reject = vendorPage.getByTestId("vendor-reservation-reject");
  await expect(reject).toBeVisible();
  await reject.scrollIntoViewIfNeeded();
  await reject.click();
  await expect(vendorPage.getByText(/reservation rejected/i)).toBeVisible();

  const rows = await renterReservations(renterPage);
  expect(rows.some((row) => row.status === "REJECTED_BY_VENDOR")).toBeTruthy();
});
