import type { Page } from "@playwright/test";
import { test, expect } from "../fixtures/auth";
import {
  COSTUMES,
  addToCart,
  bookingOf,
  payMongoRefunds,
  payWithPayMongo,
  sendSnap,
  setDeposits,
  type Booking
} from "../helpers/seed";

type SeedCostume = (typeof COSTUMES)[keyof typeof COSTUMES];

/** Book, pay with the deposit, and get the costume all the way to being sent back. */
async function rentAndSendBack(renter: Page, shop: Page, costume: SeedCostume, daysOut: number): Promise<Booking> {
  await addToCart(renter, costume, daysOut);
  const booking = await payWithPayMongo(renter, costume);
  expect(Number(booking.deposit_amount)).toBeGreaterThan(0);
  expect(booking.deposit_status).toBe("HELD");

  await shop.goto(`/vendor/reservations/${booking.id}`);
  await shop.getByTestId("vendor-reservation-approve").click();
  await shop.getByRole("button", { name: "Add packing snap" }).click();
  await sendSnap(shop);

  await renter.goto(`/reservations/${booking.id}`);
  await renter.getByRole("button", { name: "It's here" }).click();
  await sendSnap(renter);
  await renter.getByRole("button", { name: "Send it back" }).click();
  await sendSnap(renter);
  return booking;
}

test.describe("with deposits on", () => {
  test.setTimeout(120_000);
  test.beforeEach(async ({ adminPage }) => setDeposits(adminPage, true));
  test.afterEach(async ({ adminPage }) => setDeposits(adminPage, false));

  test("four snaps, and the deposit goes back by itself", async ({ renterPage, paidShopPage }) => {
    const costume = COSTUMES.captain;
    const booking = await rentAndSendBack(renterPage, paidShopPage, costume, 18);
    const before = await payMongoRefunds(renterPage);

    await paidShopPage.reload();
    await paidShopPage.getByRole("button", { name: "All good" }).click();
    await sendSnap(paidShopPage);

    await renterPage.reload();
    await expect(renterPage.getByText(/deposit went back/).first()).toBeVisible();
    const after = await bookingOf(renterPage, costume);
    expect(after.status).toBe("COMPLETED");
    expect(after.deposit_status).toBe("RETURNED");
    const sent = (await payMongoRefunds(renterPage)).slice(before.length);
    expect(sent.map((refund) => refund.amount)).toEqual([Math.round(Number(booking.deposit_amount) * 100)]);
  });

  test("damage goes to the team, who split the deposit", async ({ renterPage, paidShopPage, adminPage }) => {
    const costume = COSTUMES.deadpool;
    const booking = await rentAndSendBack(renterPage, paidShopPage, costume, 32);
    const before = await payMongoRefunds(renterPage);

    await paidShopPage.reload();
    await paidShopPage.getByRole("button", { name: "Report damage" }).click();
    await paidShopPage.getByLabel("What happened?").fill("The left strap is torn.");
    await sendSnap(paidShopPage);
    expect(await payMongoRefunds(renterPage)).toHaveLength(before.length);

    await renterPage.reload();
    await expect(renterPage.getByText("The left strap is torn.")).toBeVisible();

    await adminPage.goto(`/admin/reservations/${booking.id}`);
    await adminPage.locator('a[href^="/admin/disputes/"]').first().click();
    await expect(adminPage.getByRole("heading", { name: "Your call" })).toBeVisible();
    await adminPage.getByRole("button", { name: "Split it" }).or(adminPage.getByRole("radio", { name: "Split it" })).click();
    await adminPage.getByLabel(/^Pesos to/).fill("10");
    await adminPage.getByLabel("What you decided, and why").fill("The strap was whole when it was packed.");
    await adminPage.getByRole("button", { name: "Save and tell them both" }).click();
    await adminPage.getByRole("button", { name: "Yes, decide it" }).click();
    await expect(adminPage.getByRole("heading", { name: "Your call" })).toHaveCount(0);

    await renterPage.reload();
    await expect(renterPage.getByText("The strap was whole when it was packed.")).toBeVisible();
    const after = await bookingOf(renterPage, costume);
    expect(after.status).toBe("COMPLETED");
    expect(after.deposit_status).toBe("PARTLY_KEPT");
    const sent = (await payMongoRefunds(renterPage)).slice(before.length);
    expect(sent.map((refund) => refund.amount)).toEqual([Math.round((Number(booking.deposit_amount) - 10) * 100)]);
  });
});
