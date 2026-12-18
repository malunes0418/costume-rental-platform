⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/vendor/inventory`
- Page: `apps/web/src/app/vendor/inventory/page.tsx`
- Layout: `apps/web/src/app/vendor/layout.tsx`, inside `apps/web/src/app/layout.tsx`
- Navbar: hidden. `ConditionalNavbar` returns null when the path is `/vendor` or starts with `/vendor/`
- Components read one level down: `CostumeCard`, `AddCostumeModal`, `EditCostumeModal`, `ResultsToolbar`, `VendorFulfillmentStudio`
- Context: `.impeccable.md` (boutique vendors; theatrical, playful, premium, trustworthy; coral, gold, curtain black). Locked copy on this floor: eyebrow `COLLECTION`, title `Looks on the floor`, CTA `Add a look`. Listing cards show real data only.

Approved houses get the cream sidebar and a scrollable `bg-muted/40` main. Houses that are not `APPROVED` get a slim top bar (logo, raw `vendorStatus`, theme, messages) and the same page body, still without the storefront navbar. No browser, no detector, no viewport, and no contrast measurement. Scores below are from source.

## Design Health Score

Cognitive load checklist: 5 of 8 failed. High.

- Single focus fails. `Add a look` shares the header with `Fulfillment settings`, and every look also offers Edit, Publish or Return to draft, Delete, plus a storefront arrow.
- Chunking fails. Add and edit are one unstepped form: name, category, pricing mode, up to four package amounts, deposit, size, a description, and up to 15 pictures.
- Grouping passes. Header, status chips, toolbar, and grid are separate bands.
- Visual hierarchy passes. The display title and the coral `Add a look` lead. Photographs dominate the cards.
- One thing at a time fails. Status, sort, view, and per-look actions are on screen together. Creating a look is not stepped.
- Minimal choices passes. Four status chips. A look shows at most Edit, one publish-state action, and Delete.
- Working memory fails. Delete always explains both "remove" and "archive" and does not say which this piece will take. Draft, flagged, and hidden looks use the same click target as a live look.
- Progressive disclosure fails. Package fields and the fulfillment dialog do hide some complexity. The publish form and the fulfillment studio itself open as full surfaces.

| # | Heuristic | Score | What earns the next point |
| --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | F1, F26 → 3. A failed load must stay an error, and the first skeleton must belong to this floor. |
| 2 | Match between system and the real world | 2 | F4, F7 → 3. The publish form should say "look" and collect the fields the catalog and the calendar actually use. |
| 3 | User control and freedom | 3 | F3, F8 → 4. Keep draft review inside the house, and do not wipe a half-written look on dismiss. |
| 4 | Consistency and standards | 2 | F4, F5, F9 → 3. One status vocabulary, one voice, one card chrome. |
| 5 | Error prevention | 2 | F7, F10 → 3. Show stock before a look can go live, and make Publish a confirmed step. |
| 6 | Recognition rather than recall | 3 | F11, F23 → 4. Name the view icons, and keep photo removal visible without hover. |
| 7 | Flexibility and efficiency of use | 2 | F13 → 3. A name search is the missing accelerator. F14 is what would move it toward 4. |
| 8 | Aesthetic and minimalist design | 2 | F9, F16 → 3. Stop nesting the list card, and let look actions use a readable size. |
| 9 | Error recognition, diagnosis, and recovery | 2 | F1, F17 → 3. Recover a failed load in place, and put category and photo errors on the fields. |
| 10 | Help and documentation | 2 | F6, F22 → 3. Replace "publishability" and the env-var sentence with a next step the vendor can take. |
| **Total** | | **22/40** | **Acceptable (55%). Significant improvements before the publish job feels finished.** |

A 4 would mean the floor already confirms every state, speaks house language in the form, and lets a vendor publish without leaving or guessing. This floor does the header and the live/draft chips well, then drops the vendor into a generic costume form and a storefront card.

## Design specificity

**Partly authored.** The floor header is this product: coral eyebrow `Collection` (CSS uppercase, so it reads COLLECTION), display title `Looks on the floor`, the line "Drafts stay private. Live looks appear in the marketplace.", and a coral `Add a look`. Status chips use Live, Draft, and Moderated with counts. Prices on the card come from `getCostumePricingSummary` and `formatPeso`. `CostumeCard` does not render a rating, a sold count, or a struck-through discount. Empty copy ("No looks on the floor yet") stays in the house voice. That is specific.

The publish moment is interchangeable rental-admin. `AddCostumeModal` is titled "Add New Costume", labels the field "Costume Name", and submits "Add Costume". `EditCostumeModal` is "Edit Costume" / "Save Changes". Success toasts say "Costume added successfully!" and "Costume updated successfully!". The card is the marketplace `CostumeCard`, including the public arrow to `/costumes/:id` and the storefront "results" toolbar. `ResultsToolbar` is the catalog control, reused whole.

Type contradicts the written system. `.impeccable.md` specifies Host Grotesk for display and Source Sans 3 for UI. `apps/web/src/app/layout.tsx` loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. This page's title uses `font-display`, so the floor is set in those two faces.

Deterministic scan: not run. The detect CLI was skipped for this delegated pass. An empty detector result is not claimed.

Visual overlays: none. No live server, no injection, no screenshot. Nothing here is a measured overlay.

## Overall impression

The stage is set and the work surface is not. A vendor can tell where they are, how many looks are live or draft, and that publishing waits on approval or a payment method. The collection is a real catalog of their own photographs and prices, which matches "show real data on listing cards only."

The job — get a look onto the floor — is the weak stretch. The button that starts it opens a different product's form. The photograph that should be the preview leaves the house, and for anything except `ACTIVE` the public detail service answers "Costume not found". Stock, which the reservation service subtracts from, is never asked and defaults to 1. Gender and theme, which the marketplace filters on, are never asked either. Publish itself is a 10px uppercase control with no pending label and no confirm.

Emotionally, the header is the high point and delete is the careful ending (photo, name, price, keep-or-remove). Publishing, which should be the peak, ends in a toast that says "Listing published." The valley is the form, and the trap is clicking the picture of a draft.

## What's working

- Locked copy is actually in the page. The eyebrow is `Collection`, the title is `Looks on the floor`, and `AddCostumeModal` is triggered with `Add a look`. The primary button uses `bg-primary` and `shadow-coral`, which is the coral CTA the system asks for.
- Vendor state is visible on the happy path. Chips count All, Live, Draft, and Moderated and set `aria-pressed`. Cards map `ACTIVE` / `DRAFT` / `FLAGGED` / `HIDDEN` to Live, Draft, Flagged, and Hidden. A payment block links to `/vendor/settings`. A review block says drafts can be shaped and only approved houses publish. Moderated looks get an inline note and no Publish button.
- Cards stay honest. Image, peso amount, pricing label (`per day` or `package / N days`), name, and category · size · theme are the content. `showOwnBadge={false}` suppresses "Your listing" on a page that is already the vendor's own floor. Delete explains permanent removal versus archive when a reservation history exists, and the confirm button stays disabled while `deleteSubmitting` is true.

## Priority issues

### F3 · P1 — The look itself navigates out of the house

**What:** In both grid and list, `CostumeCard` links the photo, the name, and the arrow to `/costumes/${id}` with no status check. `CostumeService.getById` loads only `is_active: true` and `status: "ACTIVE"`. Anything else throws `Costume not found`, and `CostumeController.getById` returns that message as HTTP 404. The detail page renders an alert titled "Error" with that message. `/costumes` is outside the vendor path, so `ConditionalNavbar` shows the storefront navbar again.

**Why:** A vendor checking a draft, a flagged look, or a hidden look before publishing follows the largest hit target on the card and lands on a public error. The floor they were curating is gone. A live look does open, but it opens as a shopper page, not as a house preview.

**Fix:** For `DRAFT`, `FLAGGED`, and `HIDDEN`, make the photo and title open Edit, or an in-console preview, and remove the public arrow. For `ACTIVE`, keep a text link labeled "On the floor" that goes to the public page, and leave Edit / Return to draft on the card.

### F7 · P1 — Publishing never asks stock, gender, or theme

**What:** Add and edit collect name, category, pricing, deposit, size, description, and images. They do not collect `stock`, `gender`, or `theme`. `Costume.stock` defaults to 1. `ReservationService` treats availability as `costume.stock` minus the reserved quantity. Marketplace `FilterSidebar` filters on gender and theme. The card will show `theme` when it is present, and this form never sets it. Create always saves `status: "DRAFT"` with whatever the model defaulted.

**Why:** The vendor can publish a look that the calendar will treat as a single unit, and that shoppers cannot find under the gender and theme filters. Nothing on the floor tells them those fields exist. Admin inventory is where stock becomes visible, after the vendor has already gone live.

**Fix:** Add stock (default shown as 1, editable) and the same gender and theme choices the catalog uses, in the publish form, before Publish is offered. Repeat the stock on the card meta so the floor matches the calendar.

### F1 · P1 — A failed load masquerades as "you have not applied"

**What:** `profile` starts null. The fetch `catch` toasts `error.message` or "Failed to load inventory." and does not store an error. `loading` then becomes false. The next branch is `if (!profile?.canManageDrafts)`, which renders the eyebrow `Collection`, the title "Inventory opens after you apply", and the CTA "Start application". The layout fetches `getVendorProfile` on its own, so a failed page fetch can sit next to a sidebar that already shows the house name.

**Why:** A vendor who already has a house, and who hits a blip, is told to start an application. The task they came to do — publish or edit a look — is replaced by the wrong task. Refresh is the only recovery, and the screen does not say that.

**Fix:** Keep a distinct error state: the real title `Looks on the floor`, the toast or an inline alert, and a Retry that calls `refresh`. Show the apply gate only when the profile request succeeds and `canManageDrafts` is false.

### F23 · P1 — A wrong photo can only be removed on hover

**What:** In both modals the picture-remove control is `opacity-0` until `group-hover:opacity-100`. It has no `aria-label`, no focus style that reveals it, and the icon is an unlabeled `X`. The first image is marked "Primary" only as a stripe on the thumbnail.

**Why:** Publishing a look requires the photographs. On a phone, or with a keyboard, the control that deletes a bad frame is not visible. A vendor can meet the "at least one image" rule with the wrong primary and have no obvious way to fix it.

**Fix:** Keep the remove control visible, at least 44px, with an accessible name ("Remove photo 1"). Reveal it on focus as well as hover. Let the vendor choose which frame is primary instead of assuming index 0.

### F10 · P2 — Publish and Return to draft fire immediately

**What:** `handlePublish` and `handleUnpublish` call the API on click. The card buttons do not flip to a pending label and are not disabled while the request runs. There is no confirm. Success is a toast: "Listing published." or "Listing returned to draft." Delete, on the same card, opens a full dialog.

**Why:** Publish is the moment a private draft becomes a marketplace look. It is also the action with the least ceremony, and F3 means the vendor may never have seen the public page succeed. A second click can fire a second request. Return to draft pulls a live look off the floor the same way.

**Fix:** Confirm publish with the look's name, price, and primary photo, and disable the button until `refresh` finishes. Confirm Return to draft in one sentence ("This leaves the marketplace"). Keep the toast, and name the look in it.

## Persona red flags

Job under test: a boutique vendor publishes a look. No screen was walked in a browser. Red flags are the controls and copy in these files.

**House vendor** (boutique owner from `.impeccable.md`: curates a collection, builds private drafts, publishes when the house is approved).

- The header invites them to add a look. The dialog answers "Add New Costume" and asks for a "Costume Name", with a one-line description field and placeholders `25.00` and `50.00` beside package examples of `1500.00`.
- They tap the draft's photograph to see if it is ready. The source sends them to `/costumes/:id`, which the public service refuses unless the status is `ACTIVE`, and the storefront navbar returns (F3).
- They never see a stock field. The piece they publish is one unit in `ReservationService` unless some other client sent `stock` (F7).
- Publish sits under the card in 10px uppercase, the same height as Delete (`h-8`), and does not change its label while the request runs (F10, F16).
- If the costume list fails, the page they trust for the collection tells them to start an application, while the rail can still show the house (F1).
- Under review, the muted "Draft mode" banner explains the wait and offers no link. The payment banner next to it does link to settings (F22).

**Alex** (impatient operator, many looks).

- There is no search. The only narrowing is four status chips and three sorts: Newest, Price low to high, Price high to low (F13).
- There is no bulk publish, unpublish, or delete. Each look is its own Edit modal and its own Publish click (F14).
- View mode is two unlabeled icon buttons. The group is named "View mode"; the buttons are not (F11).

**Sam** (keyboard and screen reader).

- Photo removal is an unlabeled control painted at opacity 0 until hover (F23).
- Grid and list view buttons have `aria-pressed` and no accessible name (F11).
- Status is text, not color alone (Live, Draft, Flagged, Hidden), which is sound. The delete dialog then prints the raw enum `ACTIVE`, `DRAFT`, `FLAGGED`, or `HIDDEN` in `statusPill` (F5).
- Custom card actions do not use the shared `focus-visible:ring` that `Button` uses. Whether the browser outline still shows was not measured (F27).
- Contrast of the 9px status chips and emerald/amber text was not measured. Do not treat that as a pass or a fail.

## All findings

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 1, 9 | `vendor/inventory/page.tsx` load `catch` and `!profile?.canManageDrafts` | A failed fetch toasts and then renders "Inventory opens after you apply", because `profile` is still null. The layout's own profile fetch can still show the house. | Separate error from the apply gate. Retry `refresh` under the real title. |
| F2 | P2 | 1 | `ListingActions` Publish and Return to draft | Those buttons keep their idle label and stay enabled while the request runs. Delete's dialog does disable itself. | Disable the clicked action and set its label to "Publishing…" or "Returning…" until `refresh` resolves. |
| F3 | P1 | 3, 6 | `CostumeCard` links; `CostumeService.getById`; `costumes/[id]/page.tsx` error alert | Photo, name, and arrow always go to `/costumes/:id`. That API returns 404 `Costume not found` unless status is `ACTIVE`. The storefront navbar comes back because the path is not under `/vendor`. | Non-active looks open Edit or an in-house preview. Live looks use a labeled "On the floor" link. |
| F4 | P2 | 2, 4 | `AddCostumeModal`, `EditCostumeModal`, their toasts | The page says look. The dialogs say Add New Costume, Costume Name, Add Costume, Edit Costume, Save Changes. Toasts say "Costume added successfully!" and "Costume updated successfully!". | Use look in titles, fields, buttons, and toasts. Keep "Add a look" as the opener. |
| F5 | P2 | 2, 4 | `statusPill` in the delete dialog; status chips; unapproved layout header | Chips say Live, Draft, Moderated. Cards say Live, Draft, Flagged, Hidden. The delete pill prints `ACTIVE`, `DRAFT`, `FLAGGED`, `HIDDEN`. The unapproved bar prints raw `vendorStatus` (`PENDING`, `REJECTED`, `NONE`). | One set of words everywhere: Live, Draft, Flagged, Hidden, and house-status labels in the slim header. |
| F6 | P2 | 2, 10 | `VendorFulfillmentStudio` manual-entry copy; moderated note on the card | The manual-entry string contains the characters `we&apos;ll` because it is a JS string, not HTML. The other branch tells the vendor to add `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. The moderated note says "only admin can restore publishability." | Write "we'll". Say address search is unavailable and to enter the address. Say an admin has to clear the hold before the look can return to the floor. |
| F7 | P1 | 2, 5 | Add and edit forms; `Costume.stock` default 1; `ReservationService` availability; marketplace gender and theme filters | The publish form never sets stock, gender, or theme. Stock defaults to 1 and is what availability subtracts from. Gender and theme are shopper filters. The card only shows theme when data already has it. | Collect stock, gender, and theme in the form. Show stock on the card. |
| F8 | P2 | 3 | `AddCostumeModal` `onOpenChange` | Closing the dialog calls `resetForm()` immediately. Edit closes without a dirty check. A half-built look is discarded. | If name, price, or any photo is set, ask before discard. Keep values when the dialog stays open after a failed submit (that part already does). |
| F9 | P2 | 4, 8 | `InventoryLook` list branch; grid action row | List view wraps `CostumeCard`'s `panel-card` in another `rounded-xl border bg-card`. Grid leaves Edit, Publish, and Delete as a wrapping row of 10px uppercase buttons under a column that can be 220px (`minmax(220px, 1fr)`). "Return to draft" cannot sit on one line at that width. | One border. In the grid, put actions on a menu or under the meta at a readable size. Prefer list for the action row. |
| F10 | P2 | 5 | `handlePublish`, `handleUnpublish` | Publish and Return to draft run on the first click, with no confirm and no in-button progress. Delete uses a dialog. | Confirm both, with the look's name and photo on publish, and disable until the refresh finishes. |
| F11 | P2 | 6 | `ResultsToolbar` view group | The group is `aria-label="View mode"`. The grid and list buttons expose only icons and `aria-pressed`. | `aria-label="Grid"` and `aria-label="List"`. |
| F12 | P2 | 5, 6 | Delete dialog footer | The button always reads "Delete or archive" while the body explains both outcomes. The client does not know which path this id will take. The server decides from reservation history. | If the client can know, name the single outcome on the button. If it cannot, say "Remove or archive" and lead with the rule in one sentence, not two equal cards the vendor must reconcile. |
| F13 | P2 | 7 | Inventory toolbar | With looks on the floor, the vendor gets status chips, Newest, and two price sorts. There is no name or category query. | A search field that filters `name` and category in the list already loaded. |
| F14 | P2 | 7 | `InventoryLook` actions | Each look is published, unpublished, edited, and deleted alone. | Multi-select with Publish and Return to draft, after F10's confirm still applies to the batch. |
| F15 | P3 | 8 | `app/layout.tsx` font loaders; `.impeccable.md` | Display is Fraunces and UI is Plus Jakarta Sans. The design context names Host Grotesk and Source Sans 3. This floor's title uses `font-display`. | Load the named families, or change the written system to the families the root layout actually serves. |
| F16 | P2 | 8 | Status overlay, chips, `ListingActions` | Status uses `text-[9px]` uppercase tracking-widest. Actions use `text-[10px]` at `h-8` (32px). | Body-scale labels, 44px touch height, tracking reserved for the eyebrow only. |
| F17 | P2 | 9 | Add and edit `handleSubmit` | Missing category and missing images toast "Please select a category." and "Please add at least one image." The fields themselves are not marked. Name and price use native `required`. | Inline error text on the category select and the picture block. Leave the toast as a duplicate, not the only signal. |
| F18 | P3 | 4 | Vendor nav vs page `h1` | The rail item is "Inventory". The page title is "Looks on the floor". The active item and the heading do not share a name. | Keep the theatrical title, and add the same words to the active nav item, or a breadcrumb under the eyebrow. |
| F19 | P2 | 6 | Vendor layout house chip | The house name is a `div` with a `ChevronDownIcon`. It is not a button and has no menu. `aria-label` is `House: ${storeName}`. | Remove the chevron until a house switcher exists. |
| F20 | P3 | 8 | Live, flagged, and hidden classes | Draft uses `bg-brand-gold-soft`. Live, flagged, and hidden use emerald, amber, and destructive washes outside the coral / gold / ink set. Contrast was not measured. | Tint those states toward gold, coral, and ink, and keep the words. |
| F21 | P3 | 3 | Filter empty state | "No looks in this filter" tells the vendor to try another chip. There is no control that resets `statusFilter` to all. | A "Show all looks" button that sets the chip back to All. |
| F22 | P2 | 1, 10 | Draft-mode banner vs payment banner | When `canPublish` is false and payment is the reason, the banner links to `/vendor/settings`. When the house is simply under review, the banner has no link and no status to open. | Link the review banner to the application or overview status, with the same coral button weight as "Add payment details". |
| F23 | P1 | 6 | Add and edit picture tiles | Remove is `opacity-0` until hover, unlabeled, and not revealed on focus. Primary is whatever file landed at index 0. | Visible named remove control, focus-visible reveal, and an explicit primary choice. |
| F24 | P2 | 2 | Description fields | Description is a single-line `Input`. The column is `TEXT`. The placeholder says "Detailed description of the costume..." | A textarea, several lines, capped width around 65ch. |
| F25 | P3 | 2 | Price placeholders | Per-day placeholder is `25.00` and deposit is `50.00`. Package placeholder is `1500.00`. Cards and the delete dialog format pesos with `formatPeso` or `₱` and `toLocaleString`. | Placeholders in the same peso magnitude as a real rental, labeled ₱. |
| F26 | P2 | 1, 4 | `vendor/layout.tsx` loading return | Until the layout's profile fetch finishes, the route paints an overview-shaped skeleton: KPI tiles plus a card grid. This page's own skeleton (title, four chips, four cards) paints only after that. Children are not mounted during the layout skeleton. | A floor skeleton: eyebrow, title, two actions, chips, cards. Drop the KPI tiles on this route. |
| F27 | P3 | 4 | `ListingActions` raw buttons | Edit, Publish, Return to draft, and Delete do not include the `focus-visible:ring` classes used by `Button`. They also do not set `outline-none`. The visible ring was not measured. | Use `Button` so focus matches the rest of the house. |
| F28 | P3 | 2 | `ResultsToolbar` count line | The line reads "{n} of {total} results", which is the catalog noun, on a page titled Looks on the floor. | "{n} looks" and "{n} of {total} looks". |

## Questions skipped

Questions skipped: delegated summary run.
