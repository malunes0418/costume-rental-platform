import { test, expect } from "../fixtures/auth";
import { COSTUMES, pickWearDay } from "../helpers/seed";

test("adding from the keyboard lands on the way to pay, and the answer plays once", async ({ renterPage: page }) => {
  await page.addInitScript(() => {
    const seen = window as unknown as { sparks: number };
    seen.sparks = 0;
    document.addEventListener("animationstart", (event) => {
      if (event.animationName === "spark-open") seen.sparks += 1;
    });
  });
  const sparks = () => page.evaluate(() => (window as unknown as { sparks: number }).sparks);

  await page.goto(`/costumes/${COSTUMES.knight.id}`);
  await pickWearDay(page, 95);
  await page.getByTestId("reserve-cta").focus();
  await page.keyboard.press("Enter");

  const pay = page.getByRole("link", { name: /in your cart/i });
  await expect(pay).toBeFocused();
  await expect(pay).not.toHaveClass(/spark-iris/);
  const played = await sparks();
  expect(played).toBeGreaterThan(0);

  await pickWearDay(page, 97);
  await expect(page.getByTestId("reserve-cta")).toBeVisible();
  await pickWearDay(page, 95);
  await expect(pay).toBeVisible();
  expect(await sparks()).toBe(played);
});
