⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/account/settings`
- **Page:** `apps/web/src/app/account/settings/page.tsx`
- **Panels (one import level):** `PersonalInfoPanel`, `AddressesPanel`, `SecurityPanel`, `DeliveryPreferencesPanel`, `NotificationsPanel`
- **Chrome:** `apps/web/src/app/layout.tsx`, `ConditionalNavbar`, storefront `Navbar`
- **Context:** `.impeccable.md` Design Context. No `.impeccable/critique/ignore.md`. No `PRODUCT.md` Users section.
- **Method:** Source reading only. No dev server, no browser, no `impeccable detect`. Nothing here is a clicked path, a network result, or a measured contrast ratio.

The page is a client view with five tabs in React state (`personal`, `addresses`, `security`, `delivery`, `notifications`). One panel mounts at a time. A `next` query, if present, sets the initial tab to Addresses and is passed only into the delivery panel.

## Design Health Score

Scores are Assessment A only. 4 would mean the heuristic is genuinely tight. Applicable max is 40. **23/40 · 58% · Acceptable** — the shell is sound, and the security, recovery, and wayfinding gaps are still large enough that a renter will get hurt on a bad day.

| # | Heuristic | Score | Key issue, and what earns the next point |
|---|-----------|------:|------------------------------------------|
| 1 | Visibility of system status | 2 | Happy path is talkative (skeletons with `aria-busy`, “Saving…”, dirty copy, toasts). Failed loads are not. **F4 → 3.** F15 and F16 still sit short of 4. |
| 2 | Match between system and real world | 3 | Tab names and window hours are plain. Geocode badges and the identity lede are not. **F9, F10 → 4.** |
| 3 | User control and freedom | 2 | Discard and Cancel exist. Delete has no undo, tab changes drop drafts, and the mobile settings drawer has no close control in this file. **F2, F3, F22 → 3.** |
| 4 | Consistency and standards | 3 | Shared panel, coral primary, dirty bar. Type in the root layout is not the pair named in the design context, and “Saved default” is not the selection. **F6, F11 → 4.** |
| 5 | Error prevention | 2 | Length, match, and required-field checks exist. The password form lets a checkbox skip the current password, and address delete is one click. **F1, F2, F8 → 3.** |
| 6 | Recognition rather than recall | 2 | Desktop tabs are labeled. Sign-in method is a memory test, and a booking return lands on the wrong tab. **F5, F6 → 3.** |
| 7 | Flexibility and efficiency of use | 2 | Drag-and-drop photo and “Mute marketing” are real shortcuts. Tabs are not addressable. **F12, F14 → 3.** |
| 8 | Aesthetic and minimalist design | 3 | One `max-w-2xl` column and a save bar that stays hidden until dirty. Catalog chrome and repeated panel decoration compete. **F7, F19 → 4.** |
| 9 | Help users recognize, diagnose, and recover from errors | 2 | Fallback toasts are plain language, and failed submits do not clear the form. A failed fetch is presented as an empty account or a skeleton that does not end. **F4, F21 → 3.** |
| 10 | Help and documentation | 2 | Each panel has a task lede and the password rules are inline. The security lede teaches the weak path, and “geocode” / “push” are undefined. **F1, F9 → 3.** |
| **Total** | | **23/40** | **Acceptable** |

### Cognitive load

Checklist failures: **5 of 8. High.** The five settings forms are not on screen together. Tabbing already prevents that wall. The load comes from everything around the open panel and from two panels that show their whole decision set at once.

| Check | Result | Why |
|---|---|---|
| Single focus | Fail | `ConditionalNavbar` still renders the storefront bar on `/account`. Search, cart, messages, the notification bell, theme, and the account menu stay in the header. The category rail does not: `CategoryNav` returns null unless the path is `/`. `MessengerDock` returns null unless a thread is already docked. |
| Chunking | Fail | The sidebar is five peer tabs. That is one past a four-item group, with no subgrouping. |
| Grouping | Pass | Sidebar, then one card. Delivery splits address, delivery window, and return window. Notifications are four rows. |
| Visual hierarchy | Pass | Eyebrow, `section-heading` with a short coral rule, then one card. The identity block is clearly the primary object on Personal info. |
| One thing at a time | Fail | Personal and Security are one task. Delivery shows every saved address plus six time slots. Notifications shows eight channel switches. |
| Minimal choices | Fail | Eight notification switches are visible together. Delivery’s choice count is “all addresses + 6 windows”. |
| Working memory | Fail | Changing tabs unmounts the panel (`renderPanel`), so drafts die with no prompt. The delivery empty state tells the renter to open Addresses and come back. The Google checkbox asks them to remember whether a password exists. Refresh restores Personal, not the tab they were on, because the tab is `useState`. |
| Progressive disclosure | Pass | One panel. Address fields open in a dialog. The save bar and the password checklist appear only after input. |

## Design specificity

**Authored for this product, then set into a generic marketplace frame.**

The panels would not survive a logo swap. Eyebrows say “Your profile”, “Handoff points”, “Handoff rhythm”, “Account protection”, and “Backstage alerts”. Address copy talks about studios, homes, and event venues. The address draft defaults `country` to `"Philippines"`. Window labels are Morning 9:00 AM–12:00 PM, Afternoon 1:00 PM–4:00 PM, and Evening 5:00 PM–8:00 PM. Primary actions use the default button, and `--primary` is `oklch(0.68 0.16 28)`, the same coral mixed into the panel washes. The active tab is a coral pill, which matches the vendor-nav pattern in the design context. The identity block (gold ring, coral camera, initials fallback) is a costume-house portrait, not a SaaS avatar row.

What is interchangeable:

- The root layout loads Fraunces as `--font-display` and Plus Jakarta Sans as `--font-sans`. The design context names Host Grotesk and Source Sans 3. This route inherits the loaded pair. Both loaded families are also the usual stand-ins, so the theatrical copy is doing work the type is not.
- `/account/settings` keeps the storefront navbar. The design context’s storefront is a catalog: pill search, cart, utility icons. That chrome is correct on the catalog and leftover on a renter’s password form.
- Detector counts and overlays are not available. This verdict is the source read only.

## Overall impression

This is a real account workspace, not a dumped settings form. A renter sees one job, a coral save that appears when something changed, and copy that knows costumes are handed off at a place and a time. That is the right shape.

The emotional peak is the identity portrait. The valley is Security: the lede says “a strong password keeps your backstage pass yours alone”, then a checkbox offers to skip the current password. The end of a successful save is a toast from the root `Toaster` (`position="top-right"`). The panel itself clears or closes. There is no receipt left in the card.

The biggest opportunity is to make the dangerous actions harder than the casual ones. Password changes and address deletion are easier to misfire than changing a name. Booking continuation is wired to the wrong tab. Failed fetches look like a brand-new account.

### Cognitive load, stated plainly

Do not “fix” this page by stacking Personal, Addresses, Security, Delivery, and Notifications on one scroll. They are already separated. Spend the effort on the open panel: delivery and notifications still ask for every choice at once, and leaving a tab is how work disappears.

## What's working

1. **One task per view, with a save bar that waits.** Personal, security, delivery, and notifications keep the primary action collapsed until the form is dirty (`grid-rows-[0fr]` until then). Discard is on those bars. Address create/edit has Cancel. The renter is not stared down by five save buttons.
2. **Identity and empty addresses are specific.** The photo control is a large labeled button (`aria-label` includes click and drop). Email is visibly locked, with the reason in the card. The address empty state says where a costume should go and offers “Add your first address”, rather than a blank list.
3. **Delivery time is concrete, and password rules react.** Each window button shows a name and a clock range. A preview line restates “Morning delivery → Evening return at {label}” once an address is selected. The password checklist mounts when the new or confirm field is non-empty, uses `aria-live="polite"`, and pairs the met state with a check icon rather than color alone. Submit stays disabled until length, match, and (unless the Google box is checked) a current password are present.

## Priority issues

### F1 · P1 — Security treats “I use Google” as a self-check, then drops the current password

- **What:** In `SecurityPanel`, `usesGoogleSignIn` is `useState(false)`. It is not read from `user`. `AuthUser` in `apps/web/src/lib/auth.tsx` has no sign-in method. Checking the box clears the current password. `canSubmit` then no longer requires one. `changePassword` omits `current_password` when the box is checked. The helper says: “Leave Google sign-in checked if you never set a password.” There is no second confirm before “Update password” / “Set password”.
- **Why:** A renter who misreads that sentence can submit a password change without typing the current one. This critique does not claim the server accepts that body. The client guard is already gone, on the highest-stakes form on the page. The same sentence is the only help they get.
- **Fix:** Show the sign-in method from the account, not from a checkbox. If a password exists, require it and do not offer a skip. If it does not, say so in the card and hide the current-password field. Keep “Update password” disabled until that proof is present. Confirm the change in the same card before the request. Rewrite the helper so it cannot be followed into the skip.

### F5 · P1 — A booking return opens Addresses, while “continue” lives on Delivery

- **What:** `nextUrl` initializes the tab to `"addresses"`. `DeliveryPreferencesPanel` is the only panel that reads `nextUrl`: it can show “Finish your delivery profile”, label the button “Save & continue”, and `router.push` the sanitized next path after a complete save. That panel is not mounted on the Addresses tab. `AddressesPanel` never mentions `next`. The reservations sidebar links here as `/account/settings?next=/reservations`.
- **Why:** A renter sent back to finish handoff details does not see the continue action. If they already have addresses, they are on the wrong tab. If they do not, nothing in the Addresses panel tells them Delivery is the step that resumes booking.
- **Fix:** When `next` is present, open Delivery. If there is no saved address, keep them there and make “Add address” the first action, then return to the same delivery form with `next` intact.

### F2 · P1 — Deleting an address is one trash click

- **What:** `handleDeleteLocation` runs from the trash button. There is no confirm, no undo toast, and no restore path in this panel. The control is `size="icon-sm"` (`size-7`, 1.75rem) in a `gap-1` stack with Edit.
- **Why:** Addresses are how costumes are delivered and collected. A mis-tap removes one with only a success toast after the fact. The rest of the page treats edits as reversible until Save.
- **Fix:** Ask with the address label before `deleteSavedLocation`. Prefer an undo that restores the row if the API allows a recreate. Make the hit target at least 2.75rem and separate it from Edit.

### F3 · P1 — Leaving a tab throws away the draft

- **What:** `renderPanel` mounts one panel. Personal, security, delivery, and notification state live inside those components. Switching tabs unmounts them. The address dialog state lives in `AddressesPanel`, so it closes too. Nothing in `page.tsx` tracks dirty state, and these files do not register a `beforeunload` handler.
- **Why:** The save bars teach “your changes are still here”. They are not, once the renter opens another section or the mobile drawer. A half-written password or address is gone. That is a working-memory failure, not a feature of the tab split.
- **Fix:** Prompt when the open panel is dirty, or keep the panels mounted and hidden. Do not clear a password form except on success or an explicit Discard.

### F4 · P1 — A failed load looks like an empty account, or a skeleton that does not finish

- **What:** Addresses: the `catch` toasts and leaves `savedLocations` at `[]`, so the “No addresses yet” empty state is what renders. Delivery: the `catch` leaves locations empty and preferences null, then the main return renders “No saved addresses yet” and the afternoon defaults (`AFTERNOON` is the initial slot). Notifications: the gate is `if (isLoading || !preferences)`. After a rejection, `isLoading` is false and `preferences` is still null, so the loading status stays in the tree.
- **Why:** A renter who already has a delivery book can be told they have none, and can be invited to add a first address. Notifications can sit on “Loading notification preferences” after the toast. This is source structure, not an observed outage.
- **Fix:** Set an error flag in each `catch`. Render a retry on that flag. Reserve the empty copy for a successful empty list.

## Persona red flags

The renter below is the person on this route changing identity, delivery, and security. Design-context users are boutique owners and vendors; this page is still the customer account (`ADMIN` is sent to `/admin`). Archetype names are the rubric’s, used only where the source gives them a specific obstacle.

### Identity

- **Jordan (first visit):** The lede says “The face you show renters and vendors.” A renter is not showing a face to renters. Email says “Locked for now — email changes need verification, coming soon,” with no other path. An empty name fails as a toast (“Name is required.”), not under the field (F10, F21).
- **Sam (keyboard and reading):** The file input is nested inside the photo button. The email `Label` uses `htmlFor="profile-email"` on a paragraph, not a field. Below the `md` breakpoint the Settings `h1` sits in `hidden md:flex`, so it is not in the accessibility tree; the mobile bar is a `p`. The photo button’s accessible name is good (F8, F17, F22).
- **Casey (phone, one hand):** The portrait target is large (`size-36`, camera badge `size-11`). Save is `size="sm"` (`h-7`) at the bottom of the card, in normal flow, not sticky. The eye-sized problem is on Security, not here.
- **Riley (edges):** Helper text says “JPG or PNG, up to 8 MB.” The input `accept` includes `image/webp`. `handleAvatarChange` checks `file.type.startsWith("image/")` and never reads `file.size`. A non-image toasts “Please choose a JPG or PNG image.” This does not say what the server does with a large or unexpected file (F8).

### Delivery

- **Jordan:** “Handoff rhythm” and “Delivery quoting ready” / “Geocode failed” need translation. The failure sentence does define a consequence (“Live delivery quotes will fall back to fixed fees”) and still leads with “geocode”. The empty delivery block says to use Addresses in the sidebar, then return (F6, F9).
- **Alex (in a hurry, mid-booking):** `?next=/reservations` opens Addresses. Save & continue is on the unmounted Delivery panel. Two tabs for one checkout fix, and no URL for Delivery itself (F5, F14).
- **Casey:** Every address and all six window buttons are on the card. The save row is the card footer. Window buttons have no `aria-pressed`; selection is border and fill (F6, F13).
- **Riley:** A rejected `listSavedLocations` / `getFulfillmentPreferences` still renders the empty-address copy and afternoon windows. “Saved default” is `location.is_default`, not the button they just selected, so the badge and the coral selection can disagree until save (F4, F6).

### Security

- **Jordan:** The checkbox label is “I sign in with Google (no password yet).” The paragraph above tells them to leave it checked if they never set a password. Following the help text removes “Current password” (F1).
- **Riley:** The dirty bar reads “Ready to lock in your new password” whenever any field is non-empty, including when “Update password” is still disabled (F15). Rules are only length (8) and match. There is no confirm step. Tabbing away destroys the three fields (F3).
- **Sam:** Show/hide toggles the `aria-label` between “Hide password” and “Show password”. The checklist is a live region, and the met row has a check, not color alone. The rules are not tied to the fields with `aria-describedby`. The eye control is an absolutely positioned `size-4` icon with no hit-area class (F13).
- **Alex:** The checkbox is an extra decision, not a shortcut. Nothing in the panel reveals sessions, a last-changed time, or the real sign-in method. The only accelerator on the page that resembles a power tool is “Mute marketing”, which is on another tab.

## All findings

22 findings. Uncapped. Priority issues above are F1, F5, F2, F3, and F4.

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | 5 | `SecurityPanel` | Google sign-in is local checkbox state. Checked, it clears and omits `current_password`. The helper tells the renter to use that path. No confirm before submit. | Drive the no-password path from the account. Require the current password when one exists. Confirm in the card. Rewrite the helper. |
| F2 | P1 | 5 | `AddressesPanel` | Trash calls `deleteSavedLocation` immediately. No confirm or undo. | Confirm with the label. Offer undo if a restore is possible. |
| F3 | P1 | 3 | `page.tsx` | One mounted panel. Tab changes destroy drafts, including an open address dialog. | Prompt, or keep dirty panels mounted. |
| F4 | P1 | 9 | Addresses, Delivery, Notifications | Fetch `catch` has no error flag. Addresses and Delivery render empty/default UI. Notifications stay on the loading gate because `preferences` is still null. | Error view with retry. Keep empty copy for a real empty list. |
| F5 | P1 | 6 | `page.tsx`, `DeliveryPreferencesPanel` | Any `next` query opens Addresses. Continue-booking UI is only on Delivery, which is unmounted. | Open Delivery when `next` is set. Add an address there if none exists. |
| F6 | P2 | 6 | `DeliveryPreferencesPanel` | All addresses and six windows show at once. Empty copy sends the renter to another tab. “Saved default” is the stored flag, not the pending selection. Window and address buttons have no `aria-pressed`. | Add inline, then stay. Mark “Selected” in text. Set `aria-pressed`. Group a long address list. |
| F7 | P2 | 8 | `ConditionalNavbar`, `Navbar` | Account settings keeps catalog search, cart, messages, bell, theme, and the account menu. Exclusions are admin, oauth, login, register, and vendor only. | Use an account bar on this route. Leave catalog search on the catalog. |
| F8 | P2 | 5 | `PersonalInfoPanel` | Copy says JPG or PNG up to 8 MB. `accept` includes webp. The handler allows any `image/*` and does not check `file.size`. The file input is inside the button. | Check type and size before upload. Place the input outside the button. |
| F9 | P2 | 2 | `AddressesPanel` | Badges say “Delivery quoting ready” and “Geocode failed”. | Say whether a map pin is set, and that delivery may use a fixed fee until it is. |
| F10 | P2 | 2 | `PersonalInfoPanel` | Lede: “The face you show renters and vendors.” | Speak to the renter: vendors and messages use this name. |
| F11 | P2 | 4 | `layout.tsx` | Display is Fraunces and UI is Plus Jakarta Sans. Design context specifies Host Grotesk and Source Sans 3. Settings inherit the layout fonts. | Load the documented pair app-wide, or change the design context if this pair is now the brand. |
| F12 | P2 | 6 | `NotificationsPanel` | Eight switches are visible. The visible word stays “email” or “push”; on/off is the fill. `role="switch"` and `aria-checked` are present. Labels are 10px uppercase. | Put On/Off in the visible name. Add one control for all email and one for all push. |
| F13 | P2 | 8 | Address actions, password visibility, save bars | Edit/Delete use `icon-sm` (`size-7`) with `gap-1`. The eye button has no minimum box. Save actions use `size="sm"` (`h-7`). | Give destructive and password controls a 2.75rem target. Keep them apart. |
| F14 | P3 | 7 | `page.tsx` | The tab is not in the URL. Refresh returns to Personal unless `next` is set, which only forces Addresses. | Store `tab` in the query, including `security` and `delivery`. |
| F15 | P3 | 1 | `SecurityPanel` | The dirty line says “Ready to lock in your new password” even while the button is disabled. | Bind that sentence to `canSubmit`. |
| F16 | P3 | 1 | `SettingsSidebar` | The active tab is a coral fill. Buttons have no `aria-current` or `aria-pressed`. | Set `aria-current="true"` on the active tab. |
| F17 | P3 | 4 | `PersonalInfoPanel` | `htmlFor="profile-email"` points at a `p`. | Drop the label, or point it at a real description of the locked email. |
| F18 | P3 | 3 | Logged-out branch | “Log in” is `href="/login"` with no return to settings. | Link to `/login?next=/account/settings`. |
| F19 | P3 | 8 | Addresses empty state, panel chrome | The empty address view still shows the header “Add address” plus “Add your first address”. Personal info prints the name in the portrait and in the field. Notifications repeat an Email · Push legend above toggles that already say email and push. `.panel-card:hover` applies the catalog coral shadow to these rows. | One primary add button. One name display. Drop the legend. Do not use the catalog hover on rows that are not the click target. |
| F20 | P3 | 8 | Panel root, `globals.css` | Each panel uses `animate-fade-up`. The reduced-motion blocks read in `globals.css` do not turn that class off. | Under `prefers-reduced-motion: reduce`, set `.animate-fade-up` to `animation: none`. |
| F21 | P2 | 9 | Personal, Addresses, Security | Required-name, incomplete-address, and password errors are toasts only. The form is not wiped on failure, which is the right half of recovery. | Put the message on the invalid control and move focus there. Keep the toast as a backup. |
| F22 | P2 | 3 | `page.tsx` mobile drawer | Under `md`, the `h1` is inside `hidden md:flex`. The drawer closes on backdrop click or after a tab pick. This file has no close button, no Escape handler, and no focus move. The navbar has its own menu button on the same viewport. | Keep a page heading visible. Close, trap focus, restore focus, and honor Escape. One menu, not two. |

## Questions skipped: delegated summary run.
