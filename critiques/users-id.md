⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/users/[id]`
- Page: `apps/web/src/app/users/[id]/page.tsx` (`RenterPublicProfilePage`, client component)
- Chrome: `apps/web/src/app/layout.tsx` mounts `ConditionalNavbar`, which renders `Navbar` on this path (the path is not in the admin, vendor, login, register, or oauth exclusions). `CategoryNav` returns null when `pathname !== "/"`, so the category rail stays off. `MessengerDock` is mounted for every page and renders nothing until a thread is already docked.
- Data: `getRenterPublicProfile` → `GET /api/profiles/users/${userId}` typed as `RenterPublicProfile` (`id`, `name`, `avatar_url`, `last_active_at`, `is_online`, `profile_url`, `placeholder: true`). The success UI reads `name`, `avatar_url`, `is_online`, and `last_active_at` only.
- States in source: `loading` (also auth still loading, signed-out, and HTTP 401), `notfound` (non-finite or non-positive id, HTTP 404), `error` (any other rejection, or ready with a null profile), `ready`.
- Evidence is the source above plus one import level (`Navbar`, `Alert`, `Avatar`, `buttonVariants`, `Skeleton`, `initialsFromName`, `formatActivityStatus`). No detector run, no dev server, no browser. Nothing below claims a pixel measurement or a runtime network result.

## Design Health Score

Cognitive load is moderate: 2 of 8 checklist items fail.

- Working memory fails. The ready column never says where this profile was opened from, and it has no return link. A vendor has to remember the thread or reservation that led here. The not-found state is the only one with a breadcrumb, and that breadcrumb is a single Home link.
- Progressive disclosure fails. The success view is a fixed stack (portrait, eyebrow, name, optional activity, one privacy sentence). `profile.placeholder`, `profile.profile_url`, and `profile.id` are never read, and nothing expands.
- Single focus, chunking, grouping, hierarchy, one-thing-at-a-time, and minimal choices pass on the column itself. The ready view asks for zero decisions. Leaving it means using the storefront navbar, whose signed-in account menu lists Settings, Reservations, Messages, Wishlist, Vendor Dashboard, Subscription, and Log out.

Emotional end of the ready view is the privacy sentence. The name is the peak; the last line tells the reader what they are not allowed to see.

| # | Heuristic | Score | Key issue | Findings that earn the next point |
|---|-----------|-------|-----------|-------------------------------------|
| 1 | Visibility of system status | 2 | Loading skeleton is `aria-hidden`. Signed-out and HTTP 401 leave status at `"loading"`. A missing activity timestamp renders no status. The document title stays the layout default. | F4, F7, F9 → 3 |
| 2 | Match between system and real world | 3 | Activity strings are plain language. The eyebrow, the 404 body, and the blank-name fallback are generic product speech. | F5, F6, F8 → 4 |
| 3 | User control and freedom | 2 | Not-found has Home and Back to marketplace. Ready and error do not. Signed-out users are sent through `router.replace` with no on-page cancel. | F1, F3, F14 → 3 |
| 4 | Consistency and standards | 2 | Four states, two layouts. Recovery control is an outline `h-8` link. Portrait is a one-off of `MessageAvatar`. Display face inherited from the root layout is Fraunces. | F5, F10, F12, F15 → 3 |
| 5 | Error prevention | 3 | Non-finite and non-positive ids never hit the API. 401 and 404 are separated. A positive non-integer still fetches. | F11 → 4 |
| 6 | Recognition rather than recall | 2 | Name, portrait, and (sometimes) activity are on the page. Origin and the next step are not. | F1, F14 → 3 |
| 7 | Flexibility and efficiency of use | 1 | One read-only path. No message link, no edit link, no owner shortcut. | F1, F2 → 2 |
| 8 | Aesthetic and minimalist design | 3 | The column is short. The 10px eyebrow and the sentence that narrates the emptiness are the extra pixels. | F5, F13 → 4 |
| 9 | Error recovery | 2 | The failure alert names the problem and stops. Not-found is the only state with a way onward. | F3 → 3 |
| 10 | Help and documentation | 1 | The only help is the privacy sentence, and it is written to a third party. | F2, F13 → 2 |
| **Total** | | **21/40** | **Acceptable** (20–27, 50%+). Significant improvements needed before either persona is well served. | |

No heuristic is `n/a`. This is a task page (recognize a person and decide what to do), so flexibility and help stay scored.

## Design specificity

Category-interchangeable. The ready composition is a centered `max-w-lg` portrait, a 10px tracked eyebrow reading "Public profile", a display name, an optional last-seen line, and the sentence "This is a minimal public profile." A freelancer directory or a settings app could ship that stack unchanged.

SnapCos shows up only as inherited chrome: `marketplace-shell` paints the coral and gold radial wash (`oklch(0.68 0.16 28)` and `oklch(0.80 0.12 80)`), the navbar keeps costume search, and the h1 uses `font-display`. The page never uses house language, a gold identity chip, a left-aligned marketplace column, or a coral primary action. The locked storefront voice ("Snap Into Character", "Front of house", "Pay by house") does not appear. The root layout binds `--font-display` to Fraunces and `--font-sans` to Plus Jakarta Sans; the design context names Host Grotesk and Source Sans 3. This page does not pick a different face. It inherits that mismatch on the only large line of type.

Deterministic scan: skipped, per the delegated brief. No overlay.

## Overall impression

The state machine is careful and the success screen is thin. A signed-in viewer can learn a name, see a portrait or initials, and sometimes see "Active now" or "Last active …". Then the page ends. A vendor who opened a renter cannot message them from here, cannot see which booking this is, and cannot go back except through the navbar or the browser. A renter who opened their own URL gets the same third-party disclaimer, because the render never compares `user.id` with the route id.

The biggest opportunity is to make the ready column a house introduction with one next step: for a vendor, return to the thread; for the profile owner, edit the public face. The privacy boundary can stay one quiet line under that action.

## What's working

- Fetch outcomes are split on purpose. A non-finite or non-positive id, and an `ApiError` 404, render `ProfileNotFound`. A 401 calls `router.replace` to `/login?next=` after `sanitizeInternalNext`. Anything else renders the destructive alert. The effect's `cancelled` flag drops late responses.
- Presence is a sentence when it is shown. `formatActivityStatus` returns "Active now" or "Last active …" (or "Offline" for an unparseable timestamp). The emerald dot is `aria-hidden`, so it does not have to carry the status alone.
- The route stays in the storefront shell. `ConditionalNavbar` still mounts search, cart, messages, and account. The category rail correctly stays on `/` only. Not-found offers a Home crumb and a "Back to marketplace" link, so that one state has a way out.

## Priority issues

### F1 · P1 — Ready column is a dead end

- **What:** After a successful `getRenterPublicProfile`, the page renders a centered stack and stops. It never links `profile.profile_url`, never opens a conversation, and never offers a back control. The breadcrumb exists only inside `ProfileNotFound`.
- **Why it matters:** A vendor's job on this URL is to recognize the renter and continue (message, reservation, or return). The page completes "see a name" and drops the rest. The signed-in account menu is a 7-item escape hatch with no item for this profile.
- **Fix:** Under the name, add one coral primary action aimed at the surface that opened the profile (the existing thread when the viewer has one, otherwise Messages). Repeat the not-found breadcrumb on the ready view: Home, then the display name as the current crumb.

### F2 · P1 — The owner and a stranger get the same public face

- **What:** `useAuth()` is used as a gate (`if (!user) redirect`). `AuthUser.id` and `AuthUser.role` are never compared with `params.id`. Every ready profile, including the signed-in user's own id, shows the eyebrow "Public profile" and the sentence "Reservation history, payments, and account settings stay private."
- **Why it matters:** A renter checking their public face cannot tell that this is them, and cannot correct the name or portrait from the page. The navbar Settings item exists, and this screen does not point at it. The privacy line is written to someone else.
- **Fix:** When `user.id === id`, change the eyebrow to a self-facing label (the public face vendors see) and make the primary action a link to `/account/settings`. Keep the third-party privacy line for every other signed-in viewer.

### F3 · P1 — The failure alert has no recovery control

- **What:** The `error` branch renders `Alert variant="destructive"` with title "Could not load profile" and description "Please try again in a moment." There is no button, no link, and no breadcrumb. `Alert` exposes `role="alert"`, so the text is announced, and then the column ends.
- **Why it matters:** The copy tells the reader to retry and gives them nothing on the page that retries. Not-found, directly above in the same file, already knows how to offer "Back to marketplace".
- **Fix:** Add a coral "Try again" control that re-runs `getRenterPublicProfile`, and the same Home / Back to marketplace exit used by `ProfileNotFound`. Keep the alert text, and name the action in the description.

### F4 · P1 — Loading and the auth bounce are silent

- **What:** `ProfileSkeleton` sets `aria-hidden="true"` on the whole shell. The render returns that skeleton for `isAuthLoading`, for `status === "loading"`, and — because the effect returns early without `setStatus` — for a signed-out viewer and for an HTTP 401. Both of those call `router.replace(loginNextHref(id))` and leave the skeleton up until navigation.
- **Why it matters:** Assistive tech gets an empty page for the entire wait. A signed-out vendor or renter gets no sentence that says sign-in is required; the next URL is built and the current view stays a pulsing placeholder (`size-20` circle, `h-8 w-48` bar, `h-4 w-32` bar, `h-16` block).
- **Fix:** Give the skeleton `role="status"` and the text "Loading profile", and remove `aria-hidden` from the shell. On the signed-out and 401 branches, render a short "Sign in to view this profile" state with the login link instead of holding the skeleton.

### F5 · P2 — The composition is a generic centered profile

- **What:** The ready wrapper is `mx-auto flex max-w-lg flex-col items-center gap-5 text-center`. The eyebrow is `text-[10px] uppercase tracking-[0.28em]` reading "Public profile". The body is `max-w-md text-sm text-muted-foreground`. Storefront pages in this product are a left-aligned utility column under the same `marketplace-content` width (`max-w-[1400px]`).
- **Why it matters:** The north star is theatrical, premium, and operationally clear. This screen reads as a placeholder avatar card. The 10px tracked label is hard to read and does not say whose house, which booking, or why the profile exists.
- **Fix:** Left-align a lockup inside `marketplace-content`: coral eyebrow in the house voice, display name, activity, then the single action from F1 or F2. Drop the centered `max-w-lg` portrait column.

## Persona red flags

### Vendor viewing a renter

Primary action in the source: arrive signed in, pass the id check, and read `RenterPublicProfile`.

- The ready stack never names the relationship (conversation, reservation, costume). `profile_url` is on the type and unused. The vendor has to remember why this id was opened (working-memory failure).
- There is no message control on the page. `MessengerDock` does not open a thread by itself; it returns null when `dock.length === 0`. A vendor with an empty dock cannot continue the conversation from this URL.
- A blank `name` becomes the visible word "Renter" and the initial "R" (`displayName` is set before `initialsFromName`). That can look like a legal name.
- If `is_online` is false and `last_active_at` is null or `""`, `showActivity` is false and the status line is omitted. The vendor cannot tell "offline" from "no timestamp".
- HTTP failures other than 401 and 404 end on the alert in F3, with no retry. A bad id or a 404 says "This renter doesn't have a public profile you can view", which is clear, and still offers only Home and Back to marketplace.
- The only in-page button in the whole file is that not-found link, styled with `buttonVariants({ variant: "outline" })`. Default size is `h-8` (32px), above the fold, in the navbar's thumb-opposite zone.

### Renter viewing their public face

Primary action in the source: open `/users/{their id}` while `user` is set. The component does not branch on that equality.

- The eyebrow "Public profile" and the privacy sentence address a third party. Nothing says "this is what a vendor sees" or "this is you".
- Name and portrait are display-only. Account editing lives in the navbar menu at `/account/settings` and is not referenced here.
- The same "Renter" / "R" fallback applies to their own empty name, so their public face can introduce them as Renter.
- Their activity line uses the same rule as everyone else's. They cannot see a preview of the offline case, because the offline-with-no-timestamp case renders nothing.
- Signed-out, they never see the face. The effect replaces the history entry with `/login?next=%2Fusers%2F{id}` and the skeleton stays up until that navigation. There is no on-page explanation.
- Not-found, if their id 404s, still says "This renter doesn't have a public profile you can view." The word "renter" is the wrong role for the person the URL belongs to.

## All findings

17 findings. P0: 0. P1: 4. P2: 8. P3: 5.

| ID | P | H | Where | What | Fix |
|----|---|---|-------|------|-----|
| F1 | P1 | 3, 6, 7 | Ready return in `page.tsx` | Success UI is portrait, eyebrow, name, optional activity, and a privacy sentence. No message, no `profile_url`, no back link. | Add one primary action back to the thread or Messages, plus the breadcrumb on the ready view. |
| F2 | P1 | 7, 10 | Ready return; `useAuth()` gate | `user.id` is never compared with the route id. Owner and vendor see the same third-party disclaimer. | Self-view eyebrow and a link to `/account/settings` when `user.id === id`. |
| F3 | P1 | 9 | `status === "error"` branch | "Could not load profile" / "Please try again in a moment." Alert only. | Retry control plus the not-found exit links. |
| F4 | P1 | 1 | `ProfileSkeleton`; signed-out and 401 branches | Skeleton is `aria-hidden`. Those branches leave `status` at `"loading"` through `router.replace`. | `role="status"` with "Loading profile". Signed-out and 401 render a sign-in prompt instead of the skeleton. |
| F5 | P2 | 2, 4, 8 | Ready wrapper and eyebrow | Centered `max-w-lg text-center` stack and 10px "Public profile" label. Storefront voice and left alignment are absent. | Left-align a house-voice lockup in `marketplace-content`. |
| F6 | P2 | 2 | `ProfileNotFound` alert | Body is always "This renter doesn't have a public profile you can view." | Speak to the viewer: missing profile, with the id or "your profile" when `user.id === id`. |
| F7 | P2 | 1 | `showActivity` | Line renders only when `is_online === true` or `last_active_at` is a non-empty value. Offline with no timestamp shows nothing. `formatActivityStatus` already returns "Offline" for an empty timestamp, and the page does not call it in that case. | Always render the activity line on the ready view. |
| F8 | P2 | 2 | `displayName` then `initialsFromName(displayName)` | Null or blank `name` becomes the word "Renter" and the initial "R". `initialsFromName` would return "?" for an empty string, and the fallback is applied first. | Keep a neutral label in the heading and use "?" in the fallback disc. |
| F9 | P2 | 1 | File is `"use client"`; title comes from `layout.tsx` metadata | No page metadata. The layout default is "SnapCos - Premium Costume Rentals". The tab cannot name the person from this file. | Set the document title from `displayName` once the profile is ready (a small client `useEffect` on `document.title`, or a server wrapper that is allowed to export metadata). |
| F10 | P2 | 4 | Not-found `Link` with `buttonVariants({ variant: "outline" })` | The only call to action is an outline button. Default size in `button.tsx` is `h-8`. Brand primary actions are coral. | Coral pill, at least 44px tall, for Back to marketplace and for the new ready-state action. |
| F11 | P3 | 5 | `const id = Number(params.id)` and the finite/`> 0` check | `Number("1.5")` is finite and greater than 0, so the effect fetches. Non-numeric strings become NaN and correctly take the not-found path. | Require a positive integer (`Number.isInteger`) before the request. |
| F12 | P3 | 4 | Ready portrait vs `MessageAvatar` | The page rebuilds the avatar: `size-20` / `md:size-24`, dot `bottom-1 right-1 size-3.5`. `MessageAvatar` uses `size="sm"\|"default"` and a `size-2` dot at `bottom-0 right-0`. The dock on this layout uses `MessageAvatar`. | Use `MessageAvatar` at a profile size, or extract one presence portrait and share it. |
| F13 | P3 | 8, 10 | Ready disclaimer paragraph | "This is a minimal public profile" describes the empty layout. The second sentence is the real boundary. | Delete the first sentence. Keep one line on what stays private, under the action. |
| F14 | P2 | 3, 6 | Ready and error wrappers vs `ProfileNotFound` | Breadcrumb markup exists only in `ProfileNotFound`. | Render the same `nav aria-label="Breadcrumb"` in all four states. |
| F15 | P2 | 4 | `h1` `font-display`; `layout.tsx` font setup | `--font-display` is Fraunces (weights 600 and 700). `--font-sans` is Plus Jakarta Sans. The design context names Host Grotesk and Source Sans 3. | Bind the layout tokens to the named faces so this h1 matches the rest of the house. |
| F16 | P3 | 6 | `ProfileNotFound` breadcrumb | The list has one crumb, Home. There is no current page. | Add a current item, "Profile", with `aria-current="page"`. |
| F17 | P3 | 4 | Shell class names | Ready and skeleton add `py-10` on `marketplace-content`. Not-found and error use `marketplace-content` alone (`pt-6 pb-16` in `globals.css`). | Use one content class for all four states. |

Questions skipped: delegated summary run
