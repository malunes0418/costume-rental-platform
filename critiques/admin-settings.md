⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/admin/settings`
- Page: `apps/web/src/app/admin/settings/page.tsx`
- Layout: `apps/web/src/app/admin/layout.tsx`. The storefront navbar is not rendered. Desktop shows the curtain-black admin sidebar; below the `md` breakpoint a local bar holds the menu button, logo mark, the word "Admin", and the theme toggle. Settings is the last of 10 sidebar links and is active when the path starts with `/admin/settings`.
- Components read with the page: `AdminPageHeader`, `Input`, `Skeleton`, and the settings types and fetchers in `apps/web/src/lib/admin.ts`.
- Effect of Save was traced in source so the critique would not invent runtime behavior: `PlatformSettingsService`, `PayoutService.syncEligibleEntries`, and the fee sentence on `apps/web/src/app/vendor/earnings/page.tsx`. No dev server, no browser, no `impeccable detect`.

The screen is one card: a percent field, three checkboxes (Moderation, Disputes, Payouts), and **Save settings**.

## Design Health Score

**19/40 — Poor.** The official band for 12–19 is Poor: major UX work before the commit path is safe. The layout is already short. The score is pulled down by confirmation, a failed load that still looks filled in, and copy that overstates what the controls change.

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | A failed GET still ends on a filled, saveable form (F1). Naming the saved fee and flags in the success toast (F8) is the step from 2 to 3. |
| 2 | Match System / Real World | 2 | "Moderation module" reads as a kill switch; nothing in the repo reads those flags (F4). The fee sentence collapses two different money effects (F5). F4 and F5 move this to 3. |
| 3 | User Control and Freedom | 2 | No reset to the loaded values, and leaving the page drops unsaved edits (F7). F7 moves this to 3. |
| 4 | Consistency and Standards | 3 | Shell tokens match the ops console. The words are generic SaaS (F12). F12 moves this to 4. |
| 5 | Error Prevention | 1 | Range checks exist. The hazards that matter have no guard: confirm-before-write (F2) and an empty field stored as 0% (F3). F2 and F3 move this to 2. |
| 6 | Recognition Rather Than Recall | 2 | The saved percent lives only inside the field being edited, and the hint says "Default 10%" (F10). The API view omits who last changed it (F16). F10 and F16 move this to 3. |
| 7 | Flexibility and Efficiency | 1 | One click path. Enter in the fee field does not save (F11). F11 moves this to 2. |
| 8 | Aesthetic and Minimalist Design | 3 | One card, no clutter. A 4xl/5xl "Settings" and a description that repeats the card (F12) keep it off 4. |
| 9 | Error Recovery | 2 | Copy is plain ("Fee rate must be between 0% and 100%."). It is a toast, the field never gets `aria-invalid`, and a failed load has no retry (F9). F9 moves this to 3. |
| 10 | Help and Documentation | 1 | One hint under the fee. The flags have no consequence line (F5). F5 moves this to 2. |
| **Total** | | **19/40** | **Poor** |

Cognitive load is **moderate** (3 checklist failures).

- Single focus, chunking, grouping, and progressive disclosure hold: one card, a fee block, and three flags.
- Visual hierarchy fails. `AdminPageHeader` sets the title at `text-4xl` / `md:text-5xl`. The fee, the flags, and **Save settings** (`text-[10px]` uppercase) sit below that word.
- One thing at a time fails. **Save settings** sends `platform_fee_rate` and all three flags together, with no review of what changed.
- Working memory fails. Editing the field replaces the loaded percent. There is no peso example and no separate "saved rate".
- The form decision itself is four values (fee + three flags), on the edge of the four-item limit. The sidebar adds a separate load: 10 peer links, above the rubric's navigation cap of 5 (F17).

Emotional journey: the stakes peak at Save (house cut, vendor nets, module policy) and the ending is the toast "Settings saved". There is no receipt and no moment that restates the blast radius before the write.

## Design specificity

**Interchangeable form inside a specific shell.**

The admin chrome matches `.impeccable.md`: curtain-black sidebar (`oklch(0.17 0.02 30)`), eyebrow "Ops console", coral active pill, Host Grotesk via `font-display`, card on `bg-muted/40`, `rounded-xl`, coral `bg-primary` save. That shell could not be dropped onto a random product without looking like this house.

The page body could. Eyebrow "Configuration", title "Settings", description "Platform fee rate and feature flags for ops modules.", section label "Feature flags", rows named "Moderation module", "Disputes module", "Payouts module", button "Save settings". The admin voice in the design context is Housekeeping, queues, and a house cut. This screen never says who pays, what a point of fee is worth, or which entries keep the old rate.

Deterministic scan: skipped. Live browser and overlay: skipped. No detector counts are claimed, and an empty scan is not treated as clean.

## Overall impression

The happy path is short and on-brand in the chrome: load a percent, flip a module, press a coral button, get a toast. For an admin changing the house cut or a policy switch, that shortness is the failure. Save is unguarded, a failed load looks like the seeded 10% / all-on defaults, an emptied field is stored as 0%, and the module rows persist flags that no other screen reads. The single biggest opportunity is a review step that shows previous → next, states who is affected, and refuses to save when the real settings never loaded.

## What's working

- The task is one surface. Fee, three labeled rows, one primary button. It uses `AdminPageHeader`, a `rounded-xl` `bg-card`, and a coral save, which matches the ops-console tokens.
- The fee has a visible label wrapped around the input, plus `min`, `max`, and `step`. The client rejects a non-finite rate and anything outside 0–100%, and `PlatformSettingsService.update` rejects a rate outside 0–1. Flag rows show the words On and Off, and each checkbox has an `aria-label` that includes the module name and that state.
- While the request is in flight the button reads "Saving…" and is disabled. Success and failure call `toast`, and the root layout mounts `<Toaster position="top-right" />`. A successful update writes an audit row `settings.update` with before and after. The sidebar marks Settings active.

## Priority issues

### [F1 · P0] A failed load still presents a saveable form filled with 10% and every module On

**Why it matters:** `adminGetSettings()` on failure only toasts "Failed to load settings." `finally` always sets `loading` to false. Initial state is `feePercent` `"10"` and all three flags `true`, the same values as `DEFAULT_PLATFORM_FEE_RATE` and the `platform_settings` seed. The stored fee is then unreachable, and **Save settings** can PATCH those stand-in values over whatever is actually stored. An admin who misses the toast cannot tell a failed load from a healthy default install.

**Fix:** Keep a load-error state. Leave the card empty of numbers, disable Save, and offer Retry. Populate the fields only inside the `then` that received `adminGetSettings()`.

### [F2 · P1] Save writes the house cut and the three flags with no review

**Why it matters:** `save()` validates the number and immediately calls `adminUpdateSettings` with the fee and every flag. There is no summary of previous → next, including a jump to 0% or 100%. The button is the same coral primary for a tenth of a point and for turning payouts off. This is the high-stakes moment on the screen, and it has the same weight as a low-risk save.

**Fix:** When any loaded value differs, open a review that lists each change and the blast radius from F5, then PATCH only after an explicit confirm. Keep the coral button for that confirm. Leave the form's first button secondary until something has changed.

### [F3 · P1] An empty fee field is saved as 0%

**Why it matters:** `const rate = Number(feePercent) / 100`. `Number("")` is `0`, which is finite and inside 0–1, so the toast "Fee rate must be between 0% and 100%." does not fire. Clearing the input and saving sets `platform_fee_rate` to `0`. New earning entries synced after that stamp a 0 fee (`PayoutService.syncEligibleEntries`). The vendor earnings screen multiplies by the same rate, so displayed nets become the full gross.

**Fix:** Treat an empty or non-numeric field as invalid. Require an explicit number. Say so under the field ("Enter a percent from 0 to 100"), set `aria-invalid`, and do not PATCH. Keep a typed `0` legal only through the F2 review, with the sentence that new entries and the vendor earnings display will use no fee.

### [F4 · P1] The module rows read as policy switches, and no other code reads the flags

**Why it matters:** The description says "feature flags for ops modules." The rows are "Moderation module", "Disputes module", and "Payouts module", with On/Off. A repo search for `moderation_enabled`, `disputes_enabled`, and `payouts_enabled` hits the settings page, the settings service, its test, the migration, and the admin controller that passes the body through. The admin sidebar still links Moderation, Disputes, and Payouts with badge counts and no flag check. Turning a row Off persists JSON and writes an audit row. It does not, in this codebase, close that queue.

**Fix:** Either gate those routes, nav items, and write actions on the flags, and say on each row what Off stops. Or rename the rows to the truth ("Stored flag only — queues stay open") until the gates exist. Do not leave "module" on a control that only stores a boolean.

### [F5 · P1] The fee hint merges two different money effects and calls 10% the default

**Why it matters:** The hint says "Applied to vendor earnings and new payout entries. Default 10%." In source those are different clocks. `syncEligibleEntries` loads `getFeeRate()`, skips a reservation that already has a `VendorEarningEntry`, and stamps `fee_rate` only on rows it creates. `apps/web/src/app/vendor/earnings/page.tsx` recomputes displayed nets from the current rate for completed and pending reservations, and the label uses `Math.round(platformFeeRate * 100)`. An admin can leave this page believing every vendor number and every existing entry moved together. "Default 10%" is the seed constant, and it sits under the live field, so it competes with the stored rate.

**Fix:** Replace the hint with three facts: the percent stored now; new earning entries stamp that rate; existing entries keep the rate they were created with; the vendor earnings page recomputes its displayed nets from the current rate. Drop "Default 10%" once a real value has loaded.

## Persona red flags

Primary action: an admin changes the platform fee or turns a module off, then needs to know the write matched their intent. Personas are Alex, Sam, and Riley from the critique rubric. `.impeccable.md` describes vendors, not this operator, so no extra project persona was invented.

### Alex — impatient power user

Alex edits the percent and expects Enter to commit. The fee input is not inside a `<form>`, and the button is `type="button"`, so Enter does not call `save()` (F11). The button stays enabled when nothing changed (F14), and it always sends the fee plus all three flags (F7), so a one-switch edit also rewrites the cut. The ending toast is "Settings saved" with no percent and no flag list (F8). If the GET failed, Alex can still be looking at 10% and three Ons and will save them (F1).

### Sam — keyboard and screen reader

Sam can reach a native input and native checkboxes. The fee's range error never sets `aria-invalid`, which `Input` already styles, and the message exists only as a toast (F9). A failed load uses that same toast channel; the skeleton is replaced by a normal form (F1, F13). The skeleton is two unnamed pulsing divs, with no `aria-busy`. Flag state is in visible On/Off text and in the checkbox `aria-label`, which holds. The fee caption, the "Feature flags" caption, and Save are `text-[10px]` with `tracking-widest`, which is a thin name for the money control when zoomed.

### Riley — stress tester

Clearing the fee and saving stores 0% (F3). A rejected GET leaves the seed-shaped defaults editable (F1). Typing `10.5` is allowed (`step={0.1}`); the vendor earnings sentence rounds with `Math.round(platformFeeRate * 100)`, so 10.5% is labeled 11% there while payout sync stores 0.105 (F6). Refresh or a sidebar navigation drops unsaved text; the page keeps the draft only in React state (F7). `update()` takes the latest body with no revision token, and the settings view does not include `updated_by` or `updated_at`, so Riley cannot see who wrote the rate now on screen (F16, F18).

## All findings

18 findings. Priority issues above are F1–F5. The rest are open as well.

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P0 | 1 | `admin/settings/page.tsx` load `catch` / initial state | Failed GET toasts and still renders the form at 10% and all flags On, with Save enabled. Those initials match the seed. | Error state, empty fields, Save disabled, Retry. Fill fields only after a successful GET. |
| F2 | P1 | 5 | `save()` and **Save settings** | Fee and flags PATCH immediately, including 0% and 100%, with no previous → next review. | Confirm only when values differ. List each change and the F5 blast radius. |
| F3 | P1 | 5 | `save()` `Number(feePercent) / 100` | An empty fee string becomes 0, passes the 0–100 guard, and is stored. | Reject empty and non-numeric input inline. Allow a typed 0 only through the F2 review. |
| F4 | P1 | 2 | Flag rows; repo uses of `*_enabled` | Labels say each row is a module switch. No moderation, disputes, or payouts code reads the flags. Sidebar links stay up. | Gate those surfaces, or label the rows as stored flags that leave the queues open. |
| F5 | P1 | 10 | Fee hint under the input | "Applied to vendor earnings and new payout entries. Default 10%." Stored entries keep their stamped rate; the vendor earnings page recomputes displayed nets from the live rate. | State those clocks separately. Show the loaded percent. Remove "Default 10%" after load. |
| F6 | P2 | 2 | Fee `step={0.1}` vs `vendor/earnings/page.tsx` label | Settings can store 10.5% (`0.105`). The earnings sentence uses `Math.round(platformFeeRate * 100)`, which renders 10.5 as 11. | Use the same percent formatting on the earnings labels, or restrict this field to whole percents and say so. |
| F7 | P2 | 3 | Page state and the single Save | No loaded snapshot, no reset, no dirty hint, no leave or refresh guard. One PATCH always includes the fee and every flag. Unsaved text is discarded by sidebar navigation or reload. | Keep the last GET payload. Reset control. Warn before leaving with a dirty form. PATCH the dirty fields. |
| F8 | P2 | 1 | Success toast | Toast copy is "Settings saved". It does not restate the percent or the three On/Off values. | Toast and an inline receipt: "House cut 12.5%. Moderation on, disputes on, payouts off." |
| F9 | P2 | 9 | Toasts for load, range, and save errors | The range message is plain and off the field. `Input` supports `aria-invalid`; the page never sets it. Failed load has no retry. A server rejection toasts `Error.message`, which for this route is "platform_fee_rate must be between 0 and 1" (a fraction, while the field is a percent). | Inline error under the fee, `aria-invalid`, Retry on load failure, and percent language if the API message is the fraction guard. |
| F10 | P2 | 6 | Fee hint and the controlled input | "Default 10%" sits under the only place the current rate is shown. Editing that input removes the saved number from the screen. | A read-only "Saved rate" next to the field until the new value is confirmed. |
| F11 | P2 | 7 | Fee `<Input>` and `type="button"` | There is no `<form>`. Enter in the fee field does not call `save()`. | Wrap the card in a form. Make the commit button `type="submit"` and run the F2 review from `onSubmit`. |
| F12 | P2 | 8 | `AdminPageHeader` on this page | Eyebrow "Configuration", title "Settings" at 4xl/5xl, and a description that repeats the card. The ops voice (house cut, who it hits) is absent. The title outweighs the percent. | Eyebrow `PLATFORM`. A title that names the cut. One line for whose payouts change. Let the percent be the largest figure in the card. |
| F13 | P3 | 1 | Loading branch, two `Skeleton`s | The waiting state has no text and no `aria-busy`. | A status "Loading house cut…" on the region, with `aria-busy`. |
| F14 | P3 | 5 | Save button `disabled={saving}` | Save stays enabled when the form matches the last GET, and `update()` always writes another `settings.update` audit row. | Disable Save until a value differs from the loaded snapshot. |
| F15 | P3 | 4 | `Input` inside the `rounded-xl` card | The shared input is `rounded-md`. The card is `rounded-xl`. The percent is not `tabular-nums`, so digit changes shift the figures. | `rounded-xl` and `tabular-nums` on this fee field. |
| F16 | P2 | 6 | `PlatformSettingsService.getAll` vs `platform_settings.updated_by` / `updated_at` | The view returns only the rate and flags. The table stores the editor and timestamps. This page cannot show who last changed the cut. | Return the latest editor and time, and show them beside the saved rate. |
| F17 | P3 | 7 | `admin/layout.tsx` `NAV` | Ten peer links stay visible. Settings is last. The rubric's navigation cap is 5. | Group ops queues vs records vs configuration, and keep Settings in the configuration group. |
| F18 | P2 | 5 | `PlatformSettingsService.update` | The write loads the current row and upserts the body. There is no revision check. A later save replaces an earlier one. | Send the loaded rate and flags as a precondition, and reject the PATCH when they no longer match. |

Questions skipped: delegated summary run.
