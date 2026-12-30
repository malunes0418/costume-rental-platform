import { test, expect } from "../fixtures/auth";
import { COSTUMES, addToCart, bookingOf, payMongoRefunds, payWithPayMongo } from "../helpers/seed";

test("cancelling a booking paid through PayMongo sends all the money back", async ({ renterPage }) => {
  const costume = COSTUMES.miles;
  await addToCart(renterPage, costume, 24);
  const booking = await payWithPayMongo(renterPage, costume);
  expect(booking.status).toBe("PENDING_VENDOR_REVIEW");
  const before = await payMongoRefunds(renterPage);

  await renterPage.goto(`/reservations/${booking.id}`);
  await renterPage.getByRole("button", { name: "Cancel this rental" }).click();
  await renterPage.getByRole("button", { name: "Cancel it" }).click();
  await expect(renterPage.getByText(/went back to how you paid/)).toBeVisible();

  expect((await bookingOf(renterPage, costume)).status).toBe("CANCELLED");
  const sent = (await payMongoRefunds(renterPage)).slice(before.length);
  expect(sent.map((refund) => refund.amount)).toEqual([Math.round(Number(booking.total_price) * 100)]);
});
