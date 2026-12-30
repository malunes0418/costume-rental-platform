# Product To Do

## High Priority

- [x] Fix payment approval ownership: pending payment proofs must only be approved by the intended authorized reviewer, and vendor reservation actions must not implicitly approve unreviewed payments.
- [x] Stabilize the booking and fulfillment flow, including delivery handling, payment state transitions, surcharge handling, and evidence-based handoff lifecycle transitions (see `FULFILLMENT_DESIGN.md` and migration `20260612000000-handoff-lifecycle-overhaul.js`).
- [x] Add Lalamove fulfillment integration and Places address autocomplete for delivery/pickup locations.
- [x] Add cart-based reservation flow with vendor payment methods and fulfillment preferences.
- [x] Add PayMongo Hosted Checkout for renter payments. The hosted page covers cards, GCash, Maya wallet, GrabPay, and QR Ph. Cart checkout and a pending surcharge open a PayMongo session. A successful charge settles only when the retrieved payment is `paid` and its centavo amount matches (`PayMongoCheckoutService`, migration `20261217000000-paymongo-checkout.js`). Checkout stays off until `PAYMONGO_SECRET_KEY` is set. Webhook delivery stays off until `PAYMONGO_WEBHOOK_SECRET` is set.
- [x] Wire Pro Vendor membership through the same PayMongo Hosted Checkout. Subscribe charges ₱29 and activates the plan for 30 days. Paying again before the end extends it by another 30 days. Nothing is charged automatically.
- [x] Add backend unit coverage for lifecycle rules, fulfillment domain helpers, payment guard helpers, and PayMongo checkout settlement (Vitest in `apps/backend`).
- [x] Add E2E/browser coverage for receipt checkout and the main renter, vendor, and admin journeys. Playwright runs in CI from `apps/web` (`test:e2e`).
- [x] Cover PayMongo checkout and the physical handoff lifecycle in Playwright. PayMongo is played by `apps/web/e2e/fixtures/fake-paymongo.mjs`.
- [x] Let each shop choose PayMongo or receipts, charge deposits at checkout, and refund cancelled, declined and returned bookings.
- [x] Let renters and shops open disputes, and let the team split the deposit.
- [ ] Make one real PayMongo payment and refund, then turn on "Charge deposits at checkout" in the team settings.
- [ ] Ask PayMongo which methods can be refunded, and in part: their guides disagree about QR Ph and GrabPay, and Maya allows partial refunds only from the next day.
- [ ] Collect the 10% that receipt shops owe. It is recorded and shown, but nobody is charged.
- [ ] Free the dates held by a checkout that was never paid.

## Product Experience Priority

- [x] Redesign marketplace storefront with brand system (filters, toolbar, chips, card grid) and theatrical loading stages.
- [x] Align marketplace loading skeletons with real card/filter layout (count, price row, facet placeholders) and fix category filter values to match stored catalog categories.
- [x] Redesign account, reservations, notifications, and wishlist surfaces with backend account APIs.
- [x] Redesign auth pages with stage theming.
- [x] Add reservation chat for renters and vendors. Screens are `/messages` and `/vendor/messages`, with unread badges and live delivery.
- [ ] Review reported chat messages. Listing reports exist (`COSTUME`, `USER`, `REVIEW`, `OTHER`); message-level moderation does not.
- [ ] Add reporting periods, filters and exports to earnings and the team pages. Shop earnings now come from the API.
- [x] Rebuild the whole site to design H (`docs/superpowers/plans/2026-12-30-snapcos-h-redesign.md`).
- [ ] Let an approved shop change its name and story. There is no endpoint for it yet.
- [x] Transition the refined UI toward a lively modern SaaS design using Impeccable (marketplace, auth, account, and loading states landed; continue polish under Low Priority).

## Medium Priority

- [x] Lock costume categories to a platform taxonomy so nav/filters stay in sync with stored `costume.category` strings. Vendors pick from an allowlist (including Other). Frontend and backend still duplicate `PLATFORM_CATEGORIES` rather than loading API-driven facets.
- [ ] Integrate a third-party KYC provider for vendor verification.
- [ ] Charge for damage above the deposit. Today a dispute can award at most the deposit.

### Payment-Dependent Feature

A vendor-requested surcharge can already be paid through PayMongo Hosted Checkout, including GCash and QR Ph, or with a receipt while the booking is `AWAITING_SURCHARGE_PAYMENT`. Charging that amount without a second customer action needs a saved card. A renter who paid the booking with GCash or a bank QR has no card on file, so that surcharge still needs a new checkout.

## Low Priority

- [ ] Continue visual and interaction polish after the prioritized journeys have acceptance criteria and reliable coverage.
- [x] Mobile filter drawer for marketplace browse (`MobileFilters` on the storefront; sidebar remains desktop).
