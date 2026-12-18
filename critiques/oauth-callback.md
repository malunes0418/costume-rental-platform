⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- **Route:** `/oauth/callback`
- **Page:** `apps/web/src/app/oauth/callback/page.tsx` (`OAuthCallbackPage`)
- **Redirect helper:** `getDefaultPostLoginPath` in `apps/web/src/lib/authRedirects.ts`. This page does not call `resolvePostLoginPath`.
- **Session read:** `refreshUser` in `apps/web/src/lib/auth.tsx`, which calls `GET /api/auth/me` and returns `null` on failure.
- **Layout:** `apps/web/src/app/layout.tsx`. `ConditionalNavbar` returns null when `pathname.startsWith("/oauth")`, so the storefront navbar is not rendered. `ThemeProvider`, `Toaster`, and `MessengerDock` still mount. `MessengerDock` returns null until there is a signed-in non-admin user and an open dock, so it is not part of the waiting view described below.
- **What this surface is:** A transient Google return. The API success path (`AuthController.oauthCallback`) sets the cookie and redirects here with no query. The page then replaces itself. Google rejection never renders this page; `oauthFailure` sends the browser to `/login` or `/register` with `oauthError`.
- **Evidence:** Source only. No live UI, no computed contrast, no screen reader pass.

## Design Health Score

Scored only where the heuristic has something to judge. `n/a` is excluded from the total. Bands use the same cut points as a 0–40 scale, applied to the percentage of applicable points: 90%+ Excellent, 70–89% Good, 50–69% Acceptable, 30–49% Poor, under 30% Critical.

| # | Heuristic | Score | Why it applies |
|---|-----------|-------|----------------|
| 1 | Visibility of system status | 2/4 | A spinner is the only status. Nothing names Google, the session check, or the destination. The document title stays the root default, "SnapCos - Premium Costume Rentals". |
| 2 | Match between system and the real world | n/a | The waiting view has no instructions or domain terms to judge. The one sentence this file writes is scored under recovery. |
| 3 | User control and freedom | 2/4 | Success and failure leave via `router.replace`. A `fetch` that never settles has no cancel, retry, or link back to Log in. `apiFetch` sets no timeout. |
| 4 | Consistency and standards | 2/4 | Navbar hiding matches `/login` and `/register`. The wait itself does not match Log in, where the same `UpdateIcon` sits beside the words "Entering...". |
| 5 | Error prevention | n/a | No input, no destructive action, no form. Open-redirect safety is a property of ignoring the query string, not of a guard the user can see. |
| 6 | Recognition rather than recall | 2/4 | The SnapCos lockup is recognizable. The task (Google just returned) and the next door (`/`, `/vendor`, or `/admin`) are not on screen. |
| 7 | Flexibility and efficiency of use | n/a | One automatic handoff. No expert task, shortcut, or alternate path belongs here. |
| 8 | Aesthetic and minimalist design | 3/4 | Two elements, no competing chrome, no leftover form. The empty viewport is quiet in the way a redirect should be. |
| 9 | Help users recognize, diagnose, and recover from errors | 2/4 | Failure copy is plain and names a next step, then leaves the page. Every miss uses the same sentence, and this route always sends it to `/login`. |
| 10 | Help and documentation | n/a | A callback should not grow a help center. The missing status line is a visibility gap, not a docs gap. |

**Total: 13/24 (54%) — Acceptable**

Cognitive load checklist (the wait itself, not the screens on either side):

| Check | Result | Reason |
|-------|--------|--------|
| Single focus | Pass | Logo and spinner only. Storefront navbar is not mounted. |
| Chunking | n/a | Nothing to group. Two visuals, no options. |
| Grouping | Pass | `flex-col items-center gap-5` keeps the lockup and spinner together. |
| Visual hierarchy | Fail | `BrandLogo` at `size="lg"` is the loudest thing. The status icon is `size-5 text-muted-foreground`. |
| One thing at a time | Pass | No decision is asked. |
| Minimal choices | Pass | Zero choices on the happy path. |
| Working memory | Fail | The screen never says "Google" or where the user will land. They have to remember why this page appeared. |
| Progressive disclosure | n/a | No extra complexity to reveal. |

**2 failed checks — moderate extraneous load.** The task is a single wait. The load comes from an unlabeled wait, not from too many options.

## Design specificity

`.impeccable.md` locks auth as the backstage door: `.login-backstage`, eyebrow **BACKSTAGE**, title **Log in**, CTA **Enter the house**, north star "Snap Into Character" (coral, gold, curtain black).

This route does not use that shell. `OAuthCallbackPage` is a centered column on `bg-background`: `BrandLogo` (`variant` default `"full"`, `size="lg"`, `priority`) and a Radix `UpdateIcon` aliased as `Loader` (`className="size-5 animate-spin text-muted-foreground"`), inside `animate-fade-up`. There is no eyebrow, no "Entering...", no ticket panel, no curtain.

The lockup is specific: `BrandWordmark` paints "Sn" + the sparkle A + "p" in foreground and "Cos" in `text-primary`, with `aria-label="SnapCos"`. The composition around it is a generic auth interstitial. For a screen that should disappear, skipping the split layout is the right restraint. Skipping the one status line is how it goes generic.

Root layout loads Plus Jakarta Sans and Fraunces. The wordmark forces `var(--font-sans)`. The design context names Host Grotesk and Source Sans 3. This page does not choose a second typeface; it inherits that site-level mismatch. Not scored as its own issue.

## Overall impression

A renter or vendor coming back from Google gets a quiet SnapCos mark and a small muted spinner, then a hard redirect. That is the right amount of chrome. It is the wrong amount of language. Password sign-in on `/login` says "Entering...". This return says nothing, then either opens `/` (renter), `/vendor` (any `vendor_status` other than `"NONE"`, including pending and rejected), or `/admin` (role `ADMIN`).

If `/api/auth/me` comes back empty, the page does not recover in place. It replaces to:

`/login?oauthError=Google sign-in could not be completed. Please try again.`

`/login` shows that string under the alert title **Google sign-in failed**, then strips `oauthError` from the URL. The sentence is good. The diagnosis is not: `refreshUser` already turns a failed `/me` into `null`, so a missing cookie, a 401, and a network error share one Google-failed message. The `.catch` on the page is the same replace, and it rarely runs because `refreshUser` swallows its own errors.

This was not viewed in a browser. Behavior above is what the source does, not what a rendered frame looked like.

## What's working

- **The catalog stays out of the way.** `ConditionalNavbar` treats `/oauth` like `/login` and `/register` and renders no storefront navbar, so the wait is not a search bar plus a spinner.
- **The failure sentence is human.** "Google sign-in could not be completed. Please try again." Names the provider and a next step. Log in repeats it in an alert titled "Google sign-in failed" and removes the query so the error does not stick in the address bar.
- **The handoff does not trust the query string.** `getDefaultPostLoginPath` only looks at `role` and `vendor_status`, and `router.replace` drops this URL from history. A crafted `next` on this route cannot send someone off-site. (That same choice is the return-path bug below.)

## Priority issues

### P1 — The wait is a logo and an unlabeled spinner

`OAuthCallbackPage` renders no heading, no status text, no `role="status"`, and no live region. `Loader` gets color, size, and `animate-spin` only. The mark images inside `BrandLogo` are `alt=""` and `aria-hidden`. The only accessible name on the cluster is the lockup's `aria-label="SnapCos"`.

Log in, for the same icon, writes "Entering..." next to it while `login-submit` is submitting. A Google return is the slower, less familiar wait and gets less explanation.

`globals.css` turns off `.paymongo-wait-rail` and a handful of other classes under `prefers-reduced-motion: reduce`. `.animate-fade-up` (18px `fadeUp`) and the spinner class are not in those blocks.

**Fix:** One line, in the house voice, in a polite live region: that Google brought them back and the house is opening. Respect reduced motion on both the fade and the spin. Keep the layout as sparse as it is.

### P1 — A renter's return path is thrown away

`GoogleAuthLink` builds `/api/auth/google?intent=login` or `intent=register`. It does not forward `next`. After Google, this page calls `getDefaultPostLoginPath`, not `resolvePostLoginPath`.

Email login does the other thing: `/login` reads `next` and `resolvePostLoginPath` keeps a safe internal path for a non-vendor, non-admin user. Costume pages, wishlist (`/login?next=/wishlist`), messages, notifications, and Pay by house (`/login?next=/reservations`) rely on that.

A renter who taps **Continue with Google** from one of those doors comes back to `/`. Their vendor counterpart is sent to `/vendor` whenever `vendor_status` is anything but `"NONE"`. Admins go to `/admin`. Public profile paths (`/users/`, `/vendors/`) are the only `next` values `resolvePostLoginPath` will prefer over a role home, and this page never reads them either.

**Fix:** Thread a sanitized `next` through the Google start link and honor it here with `resolvePostLoginPath`, so Google and email open the same door. Role homes can still win for admin and vendor when that is already the email rule.

### P2 — Failure is one sentence, always on Log in, and a stalled request never fails

Both the `!authUser` branch and the `.catch` branch replace to `/login` with the same `oauthError`. There is no retry on this screen and no path back to **Create account** / **Register with Google**.

That splits the product in two. Backend `getOAuthFailureRedirect` sends a register intent to `/register` and a login intent to `/login`. This page's session-miss path always opens **Log in** / **BACKSTAGE** / **Enter the house**, even if the person started on **Register with Google**.

`apiFetch` uses `fetch` with no `AbortSignal` and no timeout. If `/api/auth/me` hangs, the effect never reaches either `replace`. The user is left on the spinner with no control. Browser refresh is the only exit, and it is not designed.

**Fix:** If the session read fails, return to the intent they started (login or register) and say the session could not be confirmed, with the same "try again" step. If the request outlives a short bound, show that line on this page with a link to **Continue with Google** or **Enter the house**, instead of spinning without a limit.

## Persona red flags

People below are the two readers of this route: a renter finishing a rental, and a vendor coming back to a house. Names are labels for those jobs, not research participants.

### Renter, returning from Google to finish a rental

- Tapped **Continue with Google** from a costume, the wishlist, or **Pay by house**. Email sign-in would have kept `next`. This page sends them to `/`. The costume or the saved cart is no longer the thing on screen, and the callback never said it was taking them home.
- The wait does not say Google, "signing in", or "Entering...". On a slow phone the page can look like a logo that froze. There is no thumb-zone action because there is no action until the code decides to leave.
- If they background the tab and the request stalls, coming back still shows the spinner. Nothing offers **try again**.
- When it does fail, the alert on Log in is clear ("Google sign-in failed" / "Google sign-in could not be completed. Please try again."), but they still have to find the costume again themselves.

### Vendor, returning from Google to the house

- Any `vendor_status` other than `"NONE"` opens `/vendor`, including pending and rejected. The callback does not say "Front of house", "in review", or "application was not approved". House state shows up only after the jump, which cuts against "make vendor state visible" at the exact moment they re-enter.
- A vendor who started on **Register with Google** and then fails the session read lands on **Log in**, not **Create account**. The alert title still says "Google sign-in failed", which reads as a Google outage, not a session check.
- No confirmation that the Google account is the house account. The lockup says SnapCos. It does not say whose house is opening.
- Same unlabeled spinner and same reduced-motion gap as the renter. A vendor using a screen reader gets "SnapCos" and then, later, a new page, with no status announcement in between.

## All findings

| ID | Heuristic | Severity | Finding |
|----|-----------|----------|---------|
| H1 | Visibility of system status | P1 | Waiting UI is `BrandLogo` `size="lg"` plus `Loader` (`UpdateIcon`, `size-5`, `animate-spin`, `text-muted-foreground`). No status text, heading, or live region. Tab title stays "SnapCos - Premium Costume Rentals". |
| H1b | Visibility of system status | P3 | `.animate-fade-up` and `.animate-spin` are not covered by the `prefers-reduced-motion` blocks that already disable `.paymongo-wait-rail`. |
| H3 | User control and freedom | P2 | Happy path and error path both `router.replace` away. A hung `fetch` in `apiFetch` has no timeout, cancel, or link to **Enter the house**. |
| H4 | Consistency and standards | P1 | `/login` pairs this icon with "Entering..." inside `login-ticket-panel` under eyebrow **BACKSTAGE**. `/oauth/callback` uses `bg-background` and no words. Navbar suppression is the part that matches. |
| H6 | Recognition rather than recall | P1 | Destination is computed, not shown: `/` , `/vendor`, or `/admin`. Google is not named on the waiting view. |
| H6b | Recognition rather than recall | P1 | Renters lose `next`. Email login uses `resolvePostLoginPath`. This page uses `getDefaultPostLoginPath` only. `GoogleAuthLink` sends `intent` and no return path. |
| H8 | Aesthetic and minimalist design | — | Pass, with a gap. Two purposeful elements, navbar hidden, no card stack. The minimalism drops the one line that would make the wait make sense. Score 3. |
| H9 | Error recovery | P2 | Authored copy is "Google sign-in could not be completed. Please try again." Log in titles the alert "Google sign-in failed". `refreshUser` collapses every `/me` failure to `null`, so the sentence over-claims a Google failure. |
| H9b | Error recovery | P2 | This page always recovers to `/login`. Backend register-intent failures go to `/register`, where the same alert title exists above **Register with Google**. |
| CL | Cognitive load | — | 2 checklist failures (hierarchy, working memory). Moderate only because the wait is unlabeled. |
| n/a | Match to the real world | n/a | No in-page copy to score. Failure sentence scored under H9. |
| n/a | Error prevention | n/a | No user input. Ignoring `next` is H6b, not a visible guardrail. |
| n/a | Flexibility and efficiency | n/a | Automatic redirect. Accelerators do not apply. |
| n/a | Help and documentation | n/a | Docs would not fix this screen. Status copy is H1. |

## Questions skipped: delegated summary run
