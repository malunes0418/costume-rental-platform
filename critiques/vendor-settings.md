⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/vendor/settings`
- Page: `apps/web/src/app/vendor/settings/page.tsx` (H1: Payment details)
- Shell: `apps/web/src/app/vendor/layout.tsx`. Storefront navbar is not rendered: `ConditionalNavbar` returns null for `/vendor` and `/vendor/*`.
- Approved vendors get the vendor sidebar. Any other vendor status gets the slim “Vendor House” header (logo, raw status token, theme) and the same page body.
- Evidence is source only. Nothing below is a claim about a running screen, toast timing, contrast measurement, or network response.

## Design Health Score

Cognitive load is **high** (5 of 8 checklist items fail).

| Check | Result |
| --- | --- |
| Single focus | Fail. Header Add, banner Add, section Add, and empty-state Add repeat one job, while Delivery settings and the footer fulfillment link start a second job. |
| Chunking | Fail. The dialog shows method type, display label, account name, account number, instructions, QR, and Active together, plus bank name when type is Bank transfer. That is more than four controls at the save decision. |
| Grouping | Pass. Status sits in one definition list, each method is one card, account name and number share a row. |
| Visual hierarchy | Fail. On an approved house with no methods, two coral primary buttons (“Add method” and “Add your first method”) plus the empty-state primary button carry the same weight. |
| One thing at a time | Fail. Publishing status, the lock banner, the method list, and the delivery detour are one screen. The dialog then asks for every field at once. |
| Minimal choices | Pass. Distinct actions are add, edit, delete, and leave for delivery. The problem is repetition, not a wall of different choices. |
| Working memory | Pass for a method already on screen: the card shows the account, and Edit copies it into the dialog. |
| Progressive disclosure | Fail. Bank name is the only field that waits for its type. The page never discloses that this Settings screen does not edit the house, or that turning off the last active method is what locks publishing. |

| # | Heuristic | Score | Findings that earn the next point |
| --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | F1, F4, F5 → 3. Publishing must follow every blocking reason, a failed load must not render Ready, and a failed reload must not be reported as a failed save. |
| 2 | Match between system and real world | 3 | F7, F8 → 4. Settings should be the house, or the nav and the sidebar chip should stop implying that it is. |
| 3 | User control and freedom | 2 | F2, F9, F11 → 3. Confirm or undo delete, let a QR be cleared, and warn before a dirty dialog is discarded. |
| 4 | Consistency and standards | 2 | F6, F13, F14 → 3. One Add, one fulfillment link, status chips in the vendor KPI pattern. |
| 5 | Error prevention | 1 | F2, F3, F17 → 2. Confirm delete, block empty required fields, and warn before the last active method is switched off. |
| 6 | Recognition rather than recall | 3 | F3, F7 → 4. Mark required fields on the control, and show the house identity or where it is edited. |
| 7 | Flexibility and efficiency of use | 1 | F12 → 2. A real form so Enter saves. F18 (reorder) is the step after that, not this one. |
| 8 | Aesthetic and minimalist design | 2 | F6, F14 → 3. Remove the repeated Add buttons and the second fulfillment link. |
| 9 | Help users recognize, diagnose, and recover from errors | 2 | F3, F4, F5 → 3. Inline field errors, a load-error state, and a reload error that does not contradict the success toast. |
| 10 | Help and documentation | 2 | F9, F17 → 3. QR help that matches the uploader, and a line on what Active does to publishing. |
| **Total** | | **20/40** | **Acceptable** |

20/40 is 50%. Acceptable means the payment task can be finished, and the status, destroy, and save paths need work before a vendor can trust the screen.

## Design specificity

**Interchangeable payment admin with a costume-house accent.**

The page borrows the vendor shell: muted page background, `font-display` title, tracked uppercase eyebrows, `rounded-xl` cards, and a coral primary button (`bg-primary` plus `shadow-coral`). GCash, Maya, bank transfer, and the word “atelier” are the only lines that belong to this marketplace.

The composition would fit any payout settings screen: eyebrow, H1, three naked stats, dashed empty card, bordered rows, modal form. It misses the vendor patterns in `.impeccable.md`: a house-voice title (the way overview is “Front of house”), `rounded-xl border` KPI chips, and the collection as the subject. `.settings-hero-glow` exists in `globals.css` and this page never uses it. Nav label “Settings” and H1 “Payment details” name two different objects, and neither object is the house profile.

Display type on this route comes from the root layout: Fraunces for `--font-display`, Plus Jakarta Sans for `--font-sans`. The design context names Host Grotesk and Source Sans 3. That drift is sitewide; this page does not correct it.

Deterministic scan: not run. Live browser and overlay: not run.

## Overall impression

A vendor who already knows they are here to add a GCash or bank line can do that: the empty state says why, the dialog speaks in wallet language, and a successful write is supposed to toast and close. The screen still behaves like a generic method list stapled to the wrong name. Settings does not edit the house. Publishing reads “Ready” whenever the only blocking reason this file checks is absent. Delete destroys a method on one click. Save confirmation is a toast, and the same `try` treats a failed reload as a failed save.

The highest-stakes moments — the method renters pay with, and the switch that unlocks publishing — get the least ceremony. The emotional end of a save is a closed dialog. The emotional end of a delete is the row disappearing.

## What's working

- Each method card shows the label, type, active state, account name, account number, bank, notes, and QR. Edit copies that method back into the dialog, so the vendor does not have to remember the account.
- Bank name is rendered only when the type is Bank transfer. Type labels are GCash, Maya, Bank transfer, and Other.
- The primary Add button is coral, not a monochrome fill. The skeleton holds the header shape while the first load is in flight. A write error leaves the dialog open, so the typed values stay put. The in-flight delete button reads “Removing” and is disabled for that row.

## Priority issues

### F2 · P1 — Delete destroys the method immediately

**What:** `handleDelete` calls `deletePaymentMethod` on click. There is no confirm, no undo, and no check against `activeCount`. The service destroys the row. The button sits beside Edit at the same size; only `text-destructive` marks it.

**Why:** This is the account renters use at checkout. An approved house with no remaining active method is the case `buildCapabilities` turns into `PAYMENT_DETAILS_REQUIRED`. The vendor learns that only after the row is gone.

**Fix:** Confirm with the method label, and say when this is the last active method that publishing locks. Prefer deactivate over destroy, and offer undo. Keep the destructive action visually separate from Edit.

### F1 · P1 — “Publishing: Ready” ignores every block except missing payment details

**What:** `needsPaymentDetails` is true only when `blockingReasons` includes `PAYMENT_DETAILS_REQUIRED`. The header then prints Locked or Ready. That reason is set only for an approved vendor with no active method. A pending vendor’s reason is `APPLICATION_UNDER_REVIEW`, so this page still prints Ready, uses the happy-path subtitle, hides the amber banner, and can paint the Active count emerald.

**Why:** A vendor under review is told the house can publish. The word Ready is the status they will trust.

**Fix:** Drive the readout from `canPublish` and the actual blocking reason. Pending, rejected, and not-yet-applied copy should say review or application, not Ready.

### F7 · P1 — Settings does not edit the house profile

**What:** The nav item and route are Settings. The page edits payment methods only. `business_name` is interpolated into one sentence, or replaced with “your atelier”. Bio, house name, and identity are not fields. The only client write for `business_name` in `lib/vendor.ts` is `applyForVendor`.

**Why:** A vendor who opens Settings to change the house name, story, or how the house presents itself cannot do it here, and the screen never says where that lives.

**Fix:** Either make this the house profile (name, story, then payment) or rename the nav to Payment and put a direct link on the thing they cannot edit here.

### F5 · P2 — Save and delete feedback share one try with the reload

**What:** On success the page toasts “Payment method added.”, “Payment method updated.”, or “Payment method removed.”, then `await refresh()` inside the same `try`. A rejected `refresh` falls into the catch, which toasts `error.message` or “Unable to save payment method.” / “Unable to delete payment method.” There is no inline saved state on the card. The button text “Saving...” is the only in-dialog progress.

**Why:** A write that succeeded and a list that failed to reload are different facts. This control flow can report both, and the error string blames the save.

**Fix:** If the mutation resolves, say that and keep it. If the reload fails, say the list is stale and retry the load. After the dialog closes, mark the changed row so the vendor does not have to notice a top-right toast (`Toaster` is `position="top-right"` in the root layout).

### F6 · P2 — The same Add is four buttons, and the empty state repeats the banner

**What:** Add is a header primary (“Add method”), a section outline (“Add method”), a banner primary (“Add your first method”) when payment details block publishing, and an empty-state primary with the same label when `methods.length === 0`. An approved house with no methods hits both the banner and the empty state.

**Why:** The primary task is obvious, then the page asks the vendor to pick which copy of it matters. That is extraneous load on a screen that should be one decision.

**Fix:** One coral Add in the header. Keep either the banner or the empty state, not both, and do not put a second primary button in the one you keep.

## Persona red flags

Persona: a boutique vendor editing the house profile. They opened Settings to change the house — the name renters see, the story, how the house gets paid — and they expect the sidebar house chip to be that place.

- The house chip in the approved sidebar is a `div` with a chevron and `aria-label={`House: ${storeName}`}`. It is not a link or a button. The obvious profile control does nothing.
- The page never shows an editable house name or bio. If `business_name` is missing, the subtitle talks about “your atelier”, so the house they came to edit is a placeholder.
- The other header action is “Delivery settings”, linking to `/vendor/inventory?fulfillment=open`. The footer repeats that URL as “Open fulfillment settings”. The escape hatch is fulfillment, not the profile.
- While the application is pending, the slim header prints the raw token `PENDING`, and this page can still say Publishing Ready (F1). The vendor cannot tell review status from payment status.
- A `NONE` or `REJECTED` session can open the route (the layout only redirects a missing user or an admin). `listMyPaymentMethods` is behind `ensureVendorApplicant`, which allows only `PENDING` and `APPROVED`. The page’s `Promise.all` then rejects. The catch ignores the 403 body and toasts “Failed to load payment settings.”, then the render still shows the empty state and Publishing Ready (F4).
- Deleting, or clearing Active on the only method customers can see, has no sentence about checkout or publishing (F2, F17). The checkbox copy is only “visible to customers at checkout”.
- After they save, confirmation is a toast. If the follow-up load fails, a second toast can blame the save (F5). Nothing on the page says the house profile was not part of what they saved, because it was never a field.

## All findings

Twenty findings. The five priority issues are F2, F1, F7, F5, and F6. F3 and F4 are also P1; they stay in the table so the priority list stays on destructive delete, the false Ready readout, the house-profile mismatch, save feedback, and the repeated Add.

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 1, 2 | Header “Publishing” value and subtitle | Ready/Locked follows only `PAYMENT_DETAILS_REQUIRED`. Pending review still renders Ready and the happy-path subtitle. | Read `canPublish` and the real blocking reason. |
| F2 | P1 | 5, 3 | Method card Delete | One click deletes. No confirm, no undo, no last-active guard. `deletePaymentMethod` destroys the row. | Confirm, name the method, warn when it is the last active one, offer undo. |
| F3 | P1 | 5, 9 | Dialog fields | Label, account name, account number, and bank name (for BANK) are required only in `normalizePaymentMethodInput`. The inputs have no `required` marker. Failures arrive as a toast. | Mark and block empty required fields in the dialog, next to the control. |
| F4 | P1 | 1, 9 | Initial `refresh` catch | A rejected load toasts “Failed to load payment settings.” and still renders. `profile` stays null, so publishing computes Ready and the empty state shows. NONE/REJECTED hit this because the methods route returns 403. | Keep an error state. Do not reuse the empty state. Surface the API message. |
| F5 | P2 | 1, 9 | `handleSave`, `handleDelete` | Success toast runs, then `refresh()` in the same `try`. A failed reload uses the save/delete error toast. No inline saved state. | Split mutation result from reload result. Confirm on the row. |
| F6 | P2 | 8, 4 | Header, banner, section, empty state | Four Add entry points. Approved with zero methods shows the banner and the empty state, each with a primary “Add your first method” or header Add. | One primary Add. One empty treatment. |
| F7 | P1 | 2, 6 | Page vs nav “Settings” | Route edits payment methods. House name is read-only copy. No bio or identity fields. | Edit the house here, or rename the destination and link to the editor. |
| F8 | P2 | 2, 4 | `vendor/layout.tsx` house chip | Chevron on a non-interactive `div` reads as a house menu. | Make it the profile entry, or remove the chevron. |
| F9 | P2 | 5, 10 | QR zone | Copy says “PNG or JPG up to 5MB”. The input is `accept="image/*"` with no size check and no remove control. The uploader allows JPEG, PNG, WebP, and PDF up to 8MB, and the error middleware says “Upload exceeds the 8MB file size limit”. Update keeps the old QR when no new file is sent. | Match the helper to the server. Reject before upload. Let the vendor remove the QR. |
| F10 | P2 | 7 | QR file input | The file input uses `className="hidden"` inside a `label`. The visible zone is not a tab stop. | Use a focusable control that opens the picker. |
| F11 | P2 | 3, 5 | Dialog `onOpenChange` | Overlay, Escape, the close icon, and Cancel drop the form with no dirty check. | Ask before discarding edited fields. |
| F12 | P2 | 7 | Dialog body | There is no `<form>`. Save is `type="button"`. Enter in a field does not submit. | Submit the form from Enter and from the button. |
| F13 | P3 | 4, 8 | Header status `dl` | Active, On file, and Publishing are bare text, not the vendor `rounded-xl border` KPI chips. | Use the same chip treatment as the rest of the vendor area. |
| F14 | P2 | 4, 8 | Header button and footer link | “Delivery settings” and “Open fulfillment settings” both go to `/vendor/inventory?fulfillment=open`. | Keep one link, one label. |
| F15 | P3 | 4 | Root fonts used by this page | `.impeccable.md` specifies Host Grotesk and Source Sans 3. The layout loads Fraunces and Plus Jakarta Sans. | Align the loaded families with the design context, sitewide. |
| F16 | P3 | 8 | Eyebrows, badges, field labels | Labels at 9px and 10px, uppercase, widest tracking, including form labels. | Raise form labels to body size. Keep tiny tracking for short eyebrows only. |
| F17 | P2 | 5, 10 | Active checkbox | Copy says the method is visible at checkout. It does not say that clearing the last active method locks publishing for an approved house. | Say that consequence on the checkbox when it would leave zero active methods. |
| F18 | P3 | 7 | Method list | The API orders by `sort_order`, then `created_at`. The page never edits order. | Offer reorder, or stop implying a sequence the vendor cannot set. |
| F19 | P3 | 4 | Unapproved header | Status text is the raw enum (`PENDING`, `REJECTED`, `NONE`), not the house-voice labels used when the plan is active. | Use the same plain-language status as the rest of the vendor area. |
| F20 | P3 | 8 | Section heading | Eyebrow “Methods” and H2 “Payment methods” repeat the H1 “Payment details”. | One heading for the list. |

Questions skipped: delegated summary run
