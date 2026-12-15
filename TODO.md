# Product To Do

## High Priority

- [x] Fix payment approval ownership: pending payment proofs must only be approved by the intended authorized reviewer, and vendor reservation actions must not implicitly approve unreviewed payments.
- [x] Stabilize the booking and fulfillment flow, including delivery handling, payment state transitions, surcharge handling, and evidence-based handoff lifecycle transitions (see `FULFILLMENT_DESIGN.md` and migration `20260612000000-handoff-lifecycle-overhaul.js`).
- [x] Add Lalamove fulfillment integration and Places address autocomplete for delivery/pickup locations.
- [x] Add cart-based reservation flow with vendor payment methods and fulfillment preferences.
- [x] Add Maya Checkout for renter payments. The hosted page covers cards, GCash, Maya wallet, and QR Ph bank payments, so those methods do not need a second gateway. Cart checkout and a pending surcharge can open a Maya session. A successful charge settles from Maya's `totalAmount.amount` with no vendor receipt review (`MayaCheckoutService`, migration `20261214000000-maya-checkout-payments.js`). Checkout and webhook registration stay off until `MAYA_PUBLIC_KEY`, `MAYA_SECRET_KEY`, and `MAYA_WEBHOOK_TOKEN` are set.
- [ ] Wire paid vendor membership with Maya Vault, not another Maya Checkout. Checkout is a one-time hosted session and does not store a reusable payment method. Vault keeps a card (`customerId` + `cardToken`) and our scheduler calls Create Customer Payment each cycle. GCash and QR Ph cannot be vaulted, so a membership paid that way cannot renew off-session. Checkout API keys are also the wrong scope for `/payments/v1`. The vendor page still shows Subscribe now at ₱29/month and posts plan name `Pro Vendor`. `SubscriptionService` only allows `BASIC`, `PRO`, and `ENTERPRISE`, then refuses self-activation.
- [x] Add backend unit coverage for lifecycle rules, fulfillment domain helpers, payment guard helpers, and Maya checkout settlement (Vitest in `apps/backend`).
- [x] Add E2E/browser coverage for receipt checkout and the main renter, vendor, and admin journeys. Playwright runs in CI from `apps/web` (`test:e2e`).
- [ ] Cover Maya checkout and the physical handoff lifecycle in Playwright. The current suite is receipt checkout, booking approval and rejection, inventory, admin, messenger, wishlist, auth, and browse.

## Product Experience Priority

- [x] Redesign marketplace storefront with brand system (filters, toolbar, chips, card grid) and theatrical loading stages.
- [x] Align marketplace loading skeletons with real card/filter layout (count, price row, facet placeholders) and fix category filter values to match stored catalog categories.
- [x] Redesign account, reservations, notifications, and wishlist surfaces with backend account APIs.
- [x] Redesign auth pages with stage theming.
- [x] Add reservation chat for renters and vendors. Screens are `/messages` and `/vendor/messages`, with unread badges and live delivery.
- [ ] Review reported chat messages. Listing reports exist (`COSTUME`, `USER`, `REVIEW`, `OTHER`); message-level moderation does not.
- [ ] Expand the existing vendor earnings and admin dashboard surfaces with defined missing metrics, reporting periods, filters, and data validation. Earnings and admin ops pages exist; the reporting layer does not. Vendor earnings are still summed in the browser from the reservation list.
- [ ] Polish the receipt checkout path that still sits beside Maya. Maya return, failure, and pending states live at `/payments/maya/return`.
- [x] Transition the refined UI toward a lively modern SaaS design using Impeccable (marketplace, auth, account, and loading states landed; continue polish under Low Priority).

## Medium Priority

- [x] Lock costume categories to a platform taxonomy so nav/filters stay in sync with stored `costume.category` strings. Vendors pick from an allowlist (including Other). Frontend and backend still duplicate `PLATFORM_CATEGORIES` rather than loading API-driven facets.
- [ ] Integrate a third-party KYC provider for vendor verification.
- [ ] Automate damage surcharge collection when a rented costume is returned damaged.

### Payment-Dependent Feature

A vendor-requested surcharge can already be paid through Maya Checkout, including GCash and QR Ph, or with a receipt while the booking is `AWAITING_SURCHARGE_PAYMENT`. Charging that amount without a second customer action needs a vaulted card from Maya Vault. A renter who paid the booking with GCash or a bank QR has no card on file, so that surcharge still needs a new Checkout.

## Low Priority

- [ ] Continue visual and interaction polish after the prioritized journeys have acceptance criteria and reliable coverage.
- [x] Mobile filter drawer for marketplace browse (`MobileFilters` on the storefront; sidebar remains desktop).
