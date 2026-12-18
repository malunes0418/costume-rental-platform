# Phase 3 — before / after

Source audit of the pages the page pass actually changed. Critique files were not re-scored. `npx impeccable detect` ran on those files on 18 Dec 2026, 11:21pm Asia/Manila. Exit 0: no primary findings. Twenty advisories, all in `apps/web/src/app/globals.css`, all `design-system-radius` or `design-system-color`. No browser, no URL scan.

`DESIGN.md` only records `0.75rem` radii and five named colors. Pill chrome (`border-radius: 9999px`) is the house control shape, so those radius advisories are catalog gaps, not new slop. The `#000` at `globals.css` line 590 is a category-rail mask stop, not a fill.

## Audit health (changed files)

| # | Dimension | Score | Key finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 3 | Focus rings, alert failures, and labeled login fields are in place. Price thumbs are 24px inside a 44px row. |
| 2 | Performance | 3 | No new layout thrash. Account settings keeps every panel mounted so a tab switch refetches. |
| 3 | Theming | 3 | Coral tokens and Host Grotesk stay. Earnings and the reservations badge still use raw amber. |
| 4 | Responsive | 3 | Nav targets are 2.75rem from the small breakpoint. The price thumbs stay 24px. |
| 5 | Implementation integrity | 3 | Detector primary count is 0. Remaining issues are isolated and page-specific. |
| **Total** | | **15/20** | **Good** |

P0 on the scanned files: 0. P1: 0. P2: price thumbs, amber earnings card, Google-only password form, wishlist cards without a house. P3: 9px chips, the mask color.

## Public / auth

Pages: home, login, register, costume detail, vendor house, public profile, wishlist.

| Page | Critique before | After this pass |
|---|---|---|
| home | 22/40 Acceptable | Filters and the result count come from the server. A failed catalog is a retry, not an empty rack. Category radios match the one-value filter. |
| login | 22/40 Acceptable | Bad credentials stay on the form. The mark links home. |
| register | 22/40 Acceptable | One heading, inline failure, terms line removed. |
| costumes-id | 23/40 Acceptable | The look stays up when reviews fail. Delivery fees are separate from the look price. The wizard rejects a past start. |
| vendors-id | 21/40 Acceptable | A failed house retries. Offline and last-active always render. |
| users-id | 21/40 Acceptable | Signed-out visitors get a login link. A failed profile retries. |
| wishlist | 20/40 Acceptable | A failed rack is a retry. The empty rack no longer promises a compare flow the card cannot show. |

Still open: the card image is still a mouse target beside the name link. Review failure has no retry. Wishlist cards still omit the house.

## Customer

Pages: account settings, reservations, reservation message redirect, messages, notifications.

| Page | Critique before | After this pass |
|---|---|---|
| account-settings | 23/40 Acceptable | Drafts survive a tab change. A failed panel retries. The current password is always required. |
| reservations | 20/40 Partial | The subtotal counts payable looks. Remove and cancel confirm. A failed load retries. Pay still reads `Pay {vendorName}` and says the click opens delivery. |
| reservations-id-messages | n/a (redirect) | Only a digit id is forwarded. |
| messages | 20/40 Needs work | Login return keeps the reservation query. The inbox no longer opens the first thread by itself. |
| notifications | 18/40 Poor | A failed board retries. A cue is marked read when it is opened. Reservation and payment cues link to Pay by house. |

Still open: checks on a house reset when reservations refresh, and Pay is still one sticky target. A Google-only account with no current password cannot set one here. A notification still cannot open one booking, because the payload has no reservation id.

## Vendor

Only earnings was in the page pass.

| Page | Critique before | After this pass |
|---|---|---|
| vendor-earnings | 19/40 Poor | A failed booking list retries and does not paint ₱0 as "No earnings yet". |

Still open: the amber "Awaiting surcharge" figure is still the booking base, not the unpaid surcharge. Overview, inventory, messages, reservations, subscription, settings, and apply were not in the pass, so they have no after state.

## Admin

Only settings was in the page pass.

| Page | Critique before | After this pass |
|---|---|---|
| admin-settings | 19/40 Poor | A failed GET leaves the form off the page. Save stays disabled until settings load. |

Still open: Save has no second confirm, and the fee sentence still over-claims what a save changes. The other admin queues were not in the pass.

## Transitional

OAuth callback, PayMongo return, and the vendor subscription return were not in the page pass and were not scanned.
