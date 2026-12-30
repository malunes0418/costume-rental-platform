# Line-up Redesign: Design Spec

**Date:** 2026-12-30
**Status:** Direction approved ("Go with Line-up"). This written spec is awaiting review.
**Mockups:** https://claude.ai/artifact/N72sEzHe3fdnR9ze3WjeAh, page "1. Line-up" (private to the owner)

## What this is

The site feels unfinished because costumes arrive late, every page is the same bordered banner with boxes inside boxes, nobody asks which day you need, and the wording describes the interface.

Line-up fixes that with one idea: **the costumes are the interface.** They are cut out of their photos and stand on flat blocks of the brand colours, and the first question on the site is who you want to be and when.

**Success:** a visitor sees costumes on the first screen, picks a day, and only sees costumes they can book for it. That day follows them to the booking form.

## Fixed

- The SnapCos logo artwork and the colour theme do not change.
- `.impeccable.md`, `PRODUCT.md` and `DESIGN.md` are ignored, as asked.

## Decisions

| Topic | Decision |
|---|---|
| Logo | Use the real files in `public/brand/`. The header currently retypes the name in another font. |
| Type | Gabarito for headings and prices, Figtree for text. Replaces Host Grotesk and Source Sans 3. |
| Colour | Existing coral, gold, ink and cream, used as large flat fields. No gradients, glows, grain or coloured shadows. |
| Shape | 16px corners on pictures and blocks. Borders only on form controls and tables. |
| Wording | Plain renter words: costume, shop, booking. Not look, house, floor, front of house. No spaced-out capitals. |
| Rental length | Three days around the wear date: arrives the day before, worn, goes back the day after. |
| Prices | Renters see the total for three days. Shop pages keep showing the shop's own rate. |
| No day chosen | Nothing is filtered. We never hide costumes without saying so. |
| Search | One form: character, size, day, then "Show what's free". |
| Cut-outs | Optional per photo. A costume without one shows its normal photo in the same frame. |

**This replaces one earlier decision.** The 2026-08-31 autocomplete spec made the catalogue filter as you type. With three fields to fill in, the catalogue now searches when you press the button or Enter. Other pages keep their suggestions dropdown.

## Pages

**Home** (`/` with nothing chosen): headline and up to seven real costumes on coral, the search form on gold, the eight newest costumes, categories as colour blocks, how the three days work, footer. With fewer than four cut-outs the hero is the headline alone. A category without a cut-out becomes a text link.

**Results** (`/` with anything chosen, or `/?browse=all`): the same search form, a heading that says what you are seeing ("Superheroes, free on Saturday, 13 February"), filters, and the grid.

**Costume:** the costume on a colour field, a 14-day strip with taken days crossed out, arrive/wear/return dates, a full price breakdown, what's in the box, measurements, and other costumes free that day.

**My bookings:** the next booking first, with what happens next and by when. Others in a plain list.

**Shop dashboard:** what needs doing today, then a 14-day schedule by costume.

**Other pages** (wishlist, messages, sign-in, account, public shop page): same type, spacing and wording, without the banner. Admin gets the fonts and logo only.

## How day search works

`GET /api/costumes` takes `startDate` and `endDate`. A costume is listed when its stock is greater than the quantity held by overlapping reservations, using the same statuses as the booking check. In the trial build the list and the booking check agreed on all 240 comparisons (40 costumes, 6 date ranges).

The web address carries `wear=YYYY-MM-DD`. Cards turn it into the `startDate` and `endDate` the costume page already reads.

## Pictures

Photos are stored in the database as base64 and sent inside every list response. Twelve costumes are 4.5 MB before a single picture can be shown. Pictures move to their own address, `/api/costumes/images/:id/photo` or `/cutout`, which browsers can cache and load as you scroll. The same list becomes 10 KB. Pictures of drafts and hidden or flagged costumes are not served.

`costume_images` gains a nullable `cutout_url`. Phase 1 ships cut-outs for 19 seed costumes. Phase 4 makes them when a shop uploads a photo.

## Phases

Each phase is usable on its own and gets its own plan.

| Phase | Covers | Needs first |
|---|---|---|
| 1. Home and search | Fonts, logo, header, footer, cards, home, results, day search, faster pictures | Nothing |
| 2. Costume and booking | Costume page, price breakdown, deposits, box contents, measurements | Deposit decision below |
| 3. My bookings and account | Bookings, wishlist, messages, sign-in, account, public shop page | Phase 2 |
| 4. Shop side | Dashboard schedule, inventory, automatic cut-outs | Phase 1 |

Until phase 3 is done, pages that have not been redesigned keep their old layout and wording with the new fonts, logo and header.

## Open decisions

1. **Deposits (blocks phase 2).** Shops enter a deposit today, but it is never shown to renters or charged. The mockups assume it is charged with the booking and refunded after the shop checks the costume. That needs refunds, a deadline for the shop's check, and a rule for damage claims. The alternative is to show it as paid directly to the shop.
2. **Same-day turnaround.** Today a costume can go back and out again on neighbouring days with no gap for cleaning. Phase 1 keeps that rule.
3. **Pages the mockup footer links to that do not exist:** contact, terms, delivery and returns. Phase 1 leaves the links out.

## Before launch

- **Replace the seed photos.** They came from a web image search and some carry other shops' watermarks. The cut-outs are made from them, so they need replacing too.
- **Seed prices are not realistic** (some are ₱11 a day), which makes the new three-day totals look odd.

## Not included

New payment methods, delivery changes, a native app, and renter-uploaded photos.
