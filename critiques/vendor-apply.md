⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/vendor/apply`
- **Page:** `apps/web/src/app/vendor/apply/page.tsx` (`VendorApply`, plus `ReadOnlyApplication` for `PENDING` and `APPROVED`)
- **Shell:** `apps/web/src/app/vendor/layout.tsx`. When `vendorStatus !== "APPROVED"`, the layout returns the header-only branch (logo, "Vendor House", a status pill, `MessageCenterButton`, `ThemeToggle`) and does not mount the sidebar. The approved console (cream rail, house chip, nav) is the other return.
- **Navbar:** `ConditionalNavbar` returns null for `/vendor` and any `/vendor/` path, so the storefront navbar is not on this route.
- **Locked copy present in source:** eyebrow `Audition` (class `uppercase`, so it paints AUDITION), title `Open a house`, submit label `Submit for review` (`Submitting for review…` while `loading`), aside label `What happens next` (same uppercase treatment). The three cues are Human review, Drafts while you wait, Curated house.
- **States the file branches on:** profile fetch skeleton (two blocks); editable form when status is missing, `NONE`, or `REJECTED`; read-only audition when status is `PENDING` or `APPROVED`. A `REJECTED` profile with `review_note` also renders that note above the form.
- **Evidence:** Source only. No live UI, no computed contrast, no screen reader pass, no detector run.

## Design Health Score

All ten heuristics apply. This is a three-field identity form, not a marketing page. Bands: 36–40 Excellent, 28–35 Good, 20–27 Acceptable, 12–19 Poor, 0–11 Critical.

| # | Heuristic | Score | Key issue |
|---|-----------|-------|-----------|
| 1 | Visibility of system status | 2/4 | Submit label changes, and pending/approved swap to a read-only page. The loading skeleton is the approved console, a logged-out visit keeps that skeleton up, and a failed profile fetch paints the blank form. F7, F14, F15. Next point: F7, F14 → 3. |
| 2 | Match between system and the real world | 2/4 | House, audition, and "used only for manual review" speak to a costume owner. `NONE` and the gold **Verified pending** chip do not. F1, F2. Next point: F1, F2 → 3. |
| 3 | User control and freedom | 2/4 | **Back to marketplace** and **Remove identity document** exist. Leaving throws away the name, story, and file with no warning. F10. Next point: F10 → 3. |
| 4 | Consistency and standards | 2/4 | Locked audition copy matches `.impeccable.md`. Field names, the receipt, and the file rules do not match each other or the server. F4, F9. Next point: F4, F9 → 3. |
| 5 | Error prevention | 2/4 | Empty house name and a missing file keep **Submit for review** disabled. Type and size are not checked before upload, and the picker is wider than the server. F4, F8, F12. Next point: F4 → 3. |
| 6 | Recognition rather than recall | 3/4 | Labels, the ID helper, the live name/story preview, and the three cues sit on the same screen. The file control itself is not in the tab order. F5. Next point: F5 → 4. |
| 7 | Flexibility and efficiency of use | 2/4 | One short form is the right shape. The required ID control is `className="hidden"`, so it is not a tab stop. F5. Next point: F5 → 3. |
| 8 | Aesthetic and minimalist design | 3/4 | One stage, one aside, coral submit, no card grid. The verification chip and cue 03 spend weight on a status the public house does not show. F2. Next point: F2 → 4. |
| 9 | Help users recognize, diagnose, and recover from errors | 2/4 | Failures toast `error.message` and leave typed fields in place. Nothing marks the field. A rejection with no `review_note` has no diagnosis on this page. F6, F8. Next point: F6, F8 → 3. |
| 10 | Help and documentation | 2/4 | The ID helper and cue 01 are the right help for handing over a government ID. Cue 02 does not say drafts unlock only after submit, and nothing says how the decision arrives. F3, F11. Next point: F3 → 3. |
| **Total** | | **22/40 (55%)** | **Acceptable** |

Cognitive load checklist for the editable audition (the primary task):

| Check | Result | Reason |
|-------|--------|--------|
| Single focus | Fail | Header pill, **Messages**, and **Verified pending** all answer "what is my status?" while the task is "send the application." |
| Chunking | Pass | Three fields. Three cues. |
| Grouping | Pass | Form stage and aside are separate columns; the ID helper sits with the drop zone. |
| Visual hierarchy | Fail | `Open a house` and the coral submit are the loudest actions. The gold chip uses the same "status badge" shape as a real result. |
| One thing at a time | Pass | One form, then submit. |
| Minimal choices | Pass | **Submit for review** and **Back to marketplace**. |
| Working memory | Fail | The owner must remember that JPG/PNG/PDF and 8MB are real limits the picker does not enforce, and that drafts start after submit, not from this screen. |
| Progressive disclosure | Pass | Three fields is the whole task. A wizard would add steps without removing decisions. |

**3 failed checks — moderate extraneous load.** The task is small. The extra load is competing status language and rules that are not enforced where the decision happens.

## Design specificity

`.impeccable.md` locks this surface: eyebrow **AUDITION**, title **Open a house**, CTA **Submit for review**, **WHAT HAPPENS NEXT** cues. Vendor chrome is cream/page background, coral primary, Host Grotesk display, gold used sparingly. Principles that matter here: make vendor state visible, let trust lead, reward momentum during review.

The composition is authored for this house. The form sits on `.apply-form-stage` (coral-tint gradient, `--shadow-coral`). The aside is `bg-muted/40` with numbered coral steps. The submit button is `bg-primary` with `shadow-coral`, not a monochrome fill. Copy talks about a boutique, a human reader, and private listings. A generic SaaS "create your store" form would not say **Audition** or **Open a house**.

The interchangeable pieces are the ones that carry trust. The shell pill prints `NONE` / `PENDING` / `REJECTED` / `APPROVED`. The receipt in `VendorApplicationPreview` prints that same enum as a display heading and labels the field **Business name**. The preview card claims **How your house will appear** and then shows a gold **Verified pending** chip the public house (`apps/web/src/app/vendors/[id]/page.tsx`) does not render.

## Overall impression

A costume owner who has never applied can see the job: name the house, write the story, attach a government ID, send it for a person to read. Cue 01 and the line "Used only for manual review" are the right reassurance at the moment they attach an ID. Listings staying private until approval is said in the intro and again in cue 02.

The same screen then muddies the two things this owner is deciding: "Have I already been accepted?" and "What do I do after I send this?" The header says **Vendor House** and **NONE**. The preview says **Verified pending**. Cue 03 is a marketplace manifesto ("not volume at any cost"), not a next step. Nothing on the form says when a decision arrives or by what channel. Drafts are real, but only after status becomes `PENDING` (`canManageDrafts` in `VendorService.buildCapabilities`). Inventory's own gate says "Inventory opens after you apply." This form does not link there and does not say submit is the key.

Success, in source, is `toast.success("Application submitted for review.")` and `router.push("/vendor")`. The pending overview (a different page) is where **Prepare drafts** lives. This page's own read-only receipt is what a later visit to `/vendor/apply` shows, not where submit lands.

This was not viewed in a browser. Behavior above is what the source does.

## What's working

- **The audition is one screen with the locked words.** Eyebrow, title, coral **Submit for review**, and **What happens next** match the vendor apply row in `.impeccable.md`. Three fields, no wizard, no sidebar for an unapproved owner. Intrinsic load stays small.
- **The ID ask is explained in plain language.** "Upload a clear, government-issued ID. We accept JPG, PNG, or PDF." The zone adds "Image or PDF, up to 8MB. Used only for manual review." The intro says listings stay private until approval. Cue 01 says a person reads the story and the document before a storefront goes live. That is the trust copy, and it is on the screen with the control.
- **After the status changes, the page stops pretending to be a form.** `PENDING` and `APPROVED` render `ReadOnlyApplication`: **Under review.** or **You're in the cast.**, with **Go to overview** / **Prepare drafts** or **Manage inventory**. A `REJECTED` profile that has `review_note` shows that note above the form. The submit handler's `catch` does not clear the name, story, or file.

## Priority issues

### F2 · P1 — The preview says the house is "Verified pending"

**What:** The aside heading is **How your house will appear**. Under the name it always renders a gold pill, **Verified pending**, including while the fields are still empty and no document has been sent. The mark is curtain-black initials from `houseInitials` (two letters of a single word, or `YH` when the name is blank).

**Why:** The public house (`apps/web/src/app/vendors/[id]/page.tsx`) shows the business name, the bio only when it is non-empty, and an avatar from `initialsFromName` (first letter of each word) or a photo. It has no verified chip. An owner attaching a government ID can read the pill as "the marketplace will call me verified before anyone has looked," which is the opposite of cue 01.

**Fix:** Label the card as a draft of the name and story. Drop **Verified pending**. Use the same initials rule as the public house, and say the public page appears only after approval.

### F1 · P1 — The shell tells a first-time owner their status is NONE

**What:** For every non-approved status, `vendor/layout.tsx` prints `vendorStatus` inside the header pill: `NONE`, `PENDING`, `REJECTED`, or `APPROVED`. The eyebrow under the logo is **Vendor House**. On this route that pill sits above **Audition** / **Open a house**.

**Why:** `NONE` is an internal enum. Next to "Vendor House" it reads as a broken account, or as a house that already exists and failed. The design principle is that application, draft, live, and moderated states should be understandable. This is the first state an applicant sees, and it is the one word that is not in the house voice.

**Fix:** Map the four statuses to the words already used on `/vendor`: not yet applied, under review, needs another pass, approved. Keep the color coding. Do not show the enum.

### F3 · P1 — "What happens next" skips the order and the decision

**What:** Cue 02 says "Shape private listings during review. Renters only see pieces you publish after approval." Cue 03 is "We optimize for trust and a well-shaped marketplace — not volume at any cost." The form's only actions are **Submit for review** and **Back to marketplace**. `canManageDrafts` is false for `NONE` and `REJECTED`, and true for `PENDING`. Inventory, when drafts are closed, says "Inventory opens after you apply" and links back to **Start application**. Nothing in the cues names a wait, an email, or an in-app place to hear the result.

**Why:** The owner is about to hand over an ID. The section that should answer "then what?" spends its second step on a tool this screen cannot open, and its third step on brand posture. After a successful `applyForVendor`, the coded landing is `/vendor`, whose pending overview does offer **Prepare drafts**. This page never says that.

**Fix:** Rewrite the three cues as a sequence: we review the ID and story; after you submit, private drafts open (link them on the pending view, which already has the button); we will tell you the result in a named channel. Keep cue 03's "not volume" line off this list, or move it under the ID helper where it explains why review exists.

### F4 · P1 — The ID rules on the form are not the rules that will accept the file

**What:** Helper copy: "JPG, PNG, or PDF" and "Image or PDF, up to 8MB." The input is `accept="image/*,application/pdf"`. `uploadMiddleware.ts` allows `image/jpeg`, `image/png`, `image/webp`, and `application/pdf`, and rejects anything else with "Only JPEG, PNG, WebP, and PDF uploads are allowed". Size cap is 8MB, with "Upload exceeds the 8MB file size limit" from `errorMiddleware.ts`. The page does not check type or size before `applyForVendor`. `apiFetch` throws `error.message`, and the form toasts it.

**Why:** WebP can succeed and is not named. A GIF, HEIC, or other `image/*` file can be chosen and then fail after submit. An 8MB-plus file looks attached (the zone shows the name, a size, and a check icon) and fails only once the request returns. The owner finds out in a toast, not on the field they just filled.

**Fix:** Set `accept` to JPEG, PNG, WebP, and PDF. Say those four types and 8MB in the helper. Reject a wrong type or an oversized file in `handleFileChange`, next to the zone, and leave the rest of the form as it is.

### F5 · P1 — The required ID control is not a tab stop

**What:** The file input uses `className="hidden"` (`display: none`). The visible zone is a `<label htmlFor="id-document">`. A label is not in the tab order. The Radix `Label` above it points at the same id. **Remove identity document** (`aria-label` present) renders inside that label only after a file is chosen, at `size-7`.

**Why:** House name, bio, submit, and **Back to marketplace** can take focus. The one required document cannot. Keyboard-only completion of the audition depends on a control the source removes from the tab order. The remove control is also nested in the label that opens the picker.

**Fix:** Keep the input visually hidden with a class that stays focusable (`sr-only` or an equivalent), or make the zone a `<button type="button">` that triggers the input. Move **Remove identity document** outside the label. Give the zone a visible focus ring.

## Persona red flags for a costume owner applying for the first time

The job is the first audition: name the house, attach a real ID, and understand what review will do. Jordan (new to this kind of product), Sam (keyboard and screen reader), and Casey (phone, one thumb, easy to interrupt) are that same owner under three constraints. Flags name elements in the source.

### Costume owner, first application

- The header says **Vendor House** and **NONE** while the title says **Open a house**. They cannot tell whether a house already exists.
- **How your house will appear** shows **Verified pending** before they submit. Cue 01 says a person still has to read the document. Those two claims disagree, on the screen where they attach a government ID.
- Cue 02 tells them to shape private listings. This form has no inventory link. Inventory itself, until status is `PENDING`, says drafts are closed and sends them back to **Start application**.
- Cue 03 does not say how they will hear yes or no. The only success path in this file is a toast, "Application submitted for review.", then `/vendor`.
- The story field is labeled **Bio**. The cue and the later receipt call it the boutique story. An empty bio still submits (`bio.trim() || undefined`). Cue 01 says a person reads that story.
- **Back to marketplace** is a full-width control under the submit button. Name, story, and file live in component state. The file cannot be restored after a refresh.
- Coming back rejected: if `review_note` is set, it appears above the form. If it is null, the only local signal is the header pill **REJECTED**. The drop zone is empty either way. The previous document is not offered back (`getProfile` exposes `id_document_url` as `"on_file"`, and this form ignores it). The rejected overview's "if needed" is a different page; this form always requires a new file (`!documentFile` disables submit).

### Jordan, reading every label

- **NONE**, **Bio**, and **Verified pending** each need a translation the page does not give.
- **Submit for review** at `disabled:opacity-40` with no sentence explaining that the house name and the file are still missing. The button is also `disabled`, so the browser's `required` bubble on the name field does not run from a click.
- After submit, this page does not show a receipt. The read-only "information currently on file" view exists, and submit does not route to it.

### Sam, keyboard only

- The file input is `hidden`. Tab order reaches the name, the textarea, a disabled submit, and **Back to marketplace**. It does not reach a control that opens the picker.
- The name field sets `focus-visible:ring-0` and keeps a border-color change. The textarea sets `outline-none` and the same border-color change. Both drop the ring the shared `Input` styles otherwise draw.
- The form has no `aria-busy` while `loading` is true. The button text does change to **Submitting for review…**. Errors go to the top-right toaster (`layout.tsx`), not to the field.
- `.animate-fade-up` (18px `fadeUp` on the stage, the rejection note, and the aside) is not in any `prefers-reduced-motion` block in `globals.css`. Those blocks cover other components.

### Casey, on a phone, interrupted

- **Submit for review** is full width at the bottom of the form, which is the thumb zone after the fields. **Back to marketplace** is the same size directly under it, so the exit is as easy to hit as the send.
- **Remove identity document** is `size-7` (28px) inside the upload zone.
- Leaving the tab or refreshing drops the file and the typed fields. Nothing in the form is written to storage before submit.
- While the layout is still loading, the skeleton is the approved console: a sidebar from `md` up, and a `md:hidden` bar with a menu button this header-only shell never uses. On a phone that first paint is a different chrome than **Open a house**.

## All findings

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | 2 | `vendor/layout.tsx` unapproved header | Pill text is the raw `vendorStatus` (`NONE` on a first visit) under the label **Vendor House**. | Show the house-voice status words. Keep the pill colors. |
| F2 | P1 | 2 | Apply aside, "How your house will appear" | Gold **Verified pending** chip, `houseInitials`, and a placeholder story. The public house has no chip and uses `initialsFromName`. | Preview name and story only. Say it is not the live house. Match public initials. |
| F3 | P1 | 10 | `AUDITION_CUES` on the editable form | Cue 02 promises drafts this screen cannot open (`canManageDrafts` is false until `PENDING`). Cue 03 is not a next step. No channel or timing for the decision. | Three cues in order: review, drafts after submit, how the result arrives. Link drafts from the pending destination, which already has **Prepare drafts**. |
| F4 | P1 | 5 | ID helper, `accept`, `uploadMiddleware.ts` | Copy says JPG, PNG, or PDF. `accept` is `image/*,application/pdf`. Server allows JPEG, PNG, WebP, PDF, max 8MB. No client check. Failures toast the server message. | Align accept, helper, and server. Reject type and size beside the zone before submit. |
| F5 | P1 | 7 | ID input `className="hidden"` | The required file control is `display: none`, so it is not a tab stop. Remove sits inside the zone label at `size-7`. | Use a focusable visually hidden input, or a button that opens it. Move remove outside the label. Add a focus ring on the zone. |
| F6 | P2 | 9 | `REJECTED` form | The note renders only when `review_note` is set. Otherwise the form looks like a first application plus a **REJECTED** pill. The file must be attached again; `"on_file"` is not shown or reused. | Always say this is a resubmit. If there is no note, say so. Show that a document is already on file, and require a new file only when they choose to replace it. |
| F7 | P2 | 1 | `vendor/layout.tsx` loading return | Before status is known, the skeleton is the approved console (desktop sidebar, mobile menu bar, stat chips, costume cards). Unapproved apply then swaps to the header-only shell. The page also fetches `getVendorProfile` again and shows a second two-block skeleton. | Skeleton the header-only shell when the route is `/vendor/apply`. Share one profile fetch. |
| F8 | P2 | 9 | Submit button and `handleSubmit` | Disabled at 40% opacity with no reason. No `aria-invalid` or `aria-describedby`. Logged-out, missing-file, and API failures are toasts. The layout already redirects a logged-out user, and it never clears `loading` on that path, so "Please log in first." is not the screen they get (see F14). | Under the button, say the house name and the ID are required. Put server errors on the field. |
| F9 | P2 | 4 | Form labels vs `VendorApplicationPreview` | Form says **House name** and **Bio**. The receipt says **Business name** and **Boutique story**, and prints `PENDING` or `APPROVED` as the heading under **Under review.** or **You're in the cast.** | One name for the house and one name for the story. Status heading in the same words as the page title. |
| F10 | P2 | 3 | **Back to marketplace**, refresh | Name, bio, and file are `useState` only. The back link is full width and does not warn. A file cannot be restored after refresh. | Warn before leaving with unsaved name or story. Keep the file warning explicit because the browser will drop it. |
| F11 | P2 | 10 | Bio field vs cue 01 | Cue 01 says a person reads the boutique story. The field is optional, unlabeled as optional, and has no length hint. Empty bio is omitted from the payload. | Call it the boutique story. Say it is optional and that an empty story is what the reviewer will see. |
| F12 | P2 | 5 | House name input vs `VendorProfile.business_name` | The input has `required` and no `maxLength`. The column is `STRING(255)`. `failFromError` returns `error.message`, and the page toasts that string. | `maxLength={255}` and a short counter. Map a too-long name to a field error. |
| F13 | P2 | 7 | House name `Input`, bio `textarea` | Name sets `focus-visible:ring-0`. Bio sets `outline-none`. Focus is a border-color shift to `primary/40`. | Restore the ring already used on `Input`, on both fields. |
| F14 | P2 | 1 | Layout when `!user` | `loading` starts true. The effect redirects to `/login` and returns before `setLoading(false)`, so the approved-console skeleton stays up until the redirect. | Stop the skeleton when auth has settled and there is no user. |
| F15 | P2 | 9 | `getVendorProfile` `catch` | A failed profile fetch sets `profile` to null and shows the empty form. Submit then depends on the server. `VendorService.apply` throws "User has already applied or is already a vendor" when status is not `NONE` or `REJECTED`. That sentence would toast. | On fetch failure, show a retry. Do not present the first-time form as if status were `NONE`. |
| F16 | P3 | 1 | `handleSubmit` success | Toast "Application submitted for review." then `router.push("/vendor")`. The read-only receipt on this route is a later visit, not the landing. | Keep the redirect to the pending overview. Add one line there that the application just went in, since this page does not stay up to say it. |
| F17 | P3 | 8 | `.animate-fade-up` on the stage, note, and aside | `fadeUp` moves 18px. `globals.css` reduced-motion blocks do not include `.animate-fade-up`. | Disable that animation under `prefers-reduced-motion: reduce`. |
| F18 | P3 | 8 | Remove control | `size-7` (28px) inside the upload zone. | At least 44px, outside the label (same change as F5). |
| F19 | P3 | 1 | Unapproved header | `MessageCenterButton` (**Messages**) is in the header for every non-admin, including a first application with no renter threads. | Leave messages off the audition header until the owner has a house in review. |

## Questions skipped: delegated summary run
