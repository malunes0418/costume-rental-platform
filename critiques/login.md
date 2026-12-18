⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/login`
- Page: `apps/web/src/app/login/page.tsx`
- Layout: `apps/web/src/app/layout.tsx`. `ConditionalNavbar` returns null when `pathname === "/login"`, so the storefront navbar is not rendered. The layout still wraps the page in `ThemeProvider` (`defaultTheme="system"`), `AuthProvider`, `Toaster` (`position="top-right"`), a fixed noise overlay, and `MessengerDock` (that dock returns null when there is no `user`). Display and body fonts on this route come from the layout: Fraunces as `--font-display`, Plus Jakarta Sans as `--font-sans`.

Direct components the page renders: `BrandLogo`, `Sparkle`, `Alert` / `AlertTitle` / `AlertDescription`, `Label`, `Input`, `Button`, `GoogleAuthLink`. Helpers used for behavior: `useAuth`, `resolvePostLoginPath`, `ApiError`.

## Design Health Score

Cognitive load is low: 1 of 8 checklist items fails. Email, password, and the three actions are chunked and the primary decision is one submit. Grouping fails because a bad password is announced from the layout toaster, outside `.login-ticket-panel` (F1).

| # | Heuristic | Score | Reason | Next point |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Submit shows `Loader` and "Entering..."; Google failure uses an Alert; auth-resolve and a bad password do not change the ticket. | F1, F2 |
| 2 | Match between system and real world | 3 | `BACKSTAGE`, `Log in`, and `Enter the house` are house language; the subtitle, two perk lines, and "Welcome back." are product-generic. | F3, F4, F5 |
| 3 | User control and freedom | 2 | "Create an account" and the show-password control are exits; the SnapCos mark is not a link, and a forgotten password has nowhere to go. | F6, F7 |
| 4 | Consistency and standards | 2 | The locked strings match the brief; the layout fonts, three error surfaces, and the register link do not. | F8, F11 |
| 5 | Error prevention | 2 | `required`, `type="email"`, trim, and a disabled submit catch the common misses; Google can still be an active `href="#"`. | F9, F24 |
| 6 | Recognition rather than recall | 3 | Labels, Google, and register are on the ticket, and `next` is stored for later; the password has no retrieval path and the reveal control does not use the field focus ring. | F7, F14 |
| 7 | Flexibility and efficiency of use | 2 | Enter submits and autocomplete is set; success waits 400ms, and an existing session still paints the full ticket. | F2, F10 |
| 8 | Aesthetic and minimalist design | 3 | One ticket, one coral CTA, and the side-stripe and gradient-text bans are clean; a second logo and 10px labels add noise. | F12, F19 |
| 9 | Recognize, diagnose, and recover from errors | 2 | The Google Alert is plain language; a bad password toasts "Invalid credentials" or "Login failed" and offers no next step. | F1, F7 |
| 10 | Help and documentation | 1 | The subtitle is the only always-visible orientation; below `lg` the rail is `display: none` and a failed sign-in has no task help. | F21 |

**Total: 22/40 — Acceptable** (band 20–27). No heuristic is n/a, so the 40-point bands apply directly (55%).

## Design specificity

Authored for SnapCos. The locked login copy is present before any defect below is counted:

- The left rail uses `.login-backstage` (hidden below `1024px`, `width: 44%` from that breakpoint, `border-right: 1px`).
- The form eyebrow is `BACKSTAGE` (`.costume-act-label`).
- The title is the `h1` `Log in`.
- The submit label is `Enter the house` on a default `Button`, which is `bg-primary` (coral).

The stage around that trio is also SnapCos: `.login-ticket-panel` with `.costume-ticket-notch`, a gold `Sparkle` rule, `BrandLogo`, and the rail line "Snap into / character." (`.hero-character-word`, solid `text-primary`). The interchangeable seams are the layout typefaces, the subtitle, two perk lines, the success toast, and "Create an account". Those are listed as findings after this check. They sit inside a SnapCos frame.

Ban check on this page and the components it renders directly:

- No side-stripe wider than 1px. `.login-backstage` is `border-right: 1px`. The Alert is a full border plus `border-destructive/40`. `.login-ticket-panel::before` is a 2px top hairline, not a side stripe.
- No gradient text. `.hero-character-word` does not use `background-clip: text`.
- No identical card grid. `BACKSTAGE_PERKS` is a `ul` of three text pairs. `.login-perk` and `.login-perk-icon` exist in CSS and this page does not use them.

## Overall impression

The ticket already speaks SnapCos: backstage rail, notches, and a coral "Enter the house". The sign-in dies in a generic corner. A wrong password, a Google-only account, and a forgotten password all leave the panel without a next step, and the SnapCos mark cannot take anyone back to the catalog. The single biggest opportunity is to keep failure on the ticket: an in-panel error, a recovery link, and a logo that returns home.

## What's working

- The locked trio is in the right places, and the primary control is coral: `Button` default variant plus `shadow-coral`, `h-12`, and `hover-snap`, with the label `Enter the house` swapping to `Loader` and "Entering..." while `isSubmitting` is true.
- The form is labeled and named for the browser: `Label htmlFor` on `login-email` and `login-password`, `autoComplete="email"` and `autoComplete="current-password"`, and a show/hide button whose `aria-label` switches between "Show password" and "Hide password". Google failure uses `Alert` (`role="alert"`) with the title "Google sign-in failed".
- The rail and ticket are a SnapCos stage. Curtains, spotlight, and notches are `aria-hidden`. The word "character." is solid coral with a gold text-shadow.

## Priority issues

### F1 — P1 — Credential failure leaves the ticket

`onSubmit` catches with `toast.error(e instanceof ApiError ? e.message : "Login failed")`. `AuthService.login` throws `Invalid credentials` both when the password does not match and when `password_hash` is missing, and `failFromError` sends that string as `{ message }`. The inputs stay filled, and neither gets `aria-invalid` or `aria-describedby`. The layout toaster is `top-right`, away from the fields.

It matters because a renter who mistyped and a Google-only account get the same corner line, with "Continue with Google" sitting underneath unlabeled as the way through.

Fix: reuse the existing destructive `Alert` under the password field. Keep the typed values. For `Invalid credentials`, say the password did not match and point at `Continue with Google`.

### F7 — P1 — No way back from a forgotten password

The password block is a label, an input, and the reveal button. There is no recovery control. A search of `apps/web` finds no forgot-password or reset route.

It matters because the primary task ends for anyone who does not remember the password. Google and "Create an account" open a different account.

Fix: add a text link on the password label row, in house language, aimed at a recovery route. Until that route exists, the dead end is the defect.

### F6 — P1 — The mark is not a way out

`ConditionalNavbar` returns null on `/login`. Both `BrandLogo` instances are `span`s (`aria-label="SnapCos"`). The in-page exits are submit, `GoogleAuthLink`, and `Link href="/register"`.

It matters because a renter who opened login from a costume cannot tap the brand to go back. Browser back is the only return to the catalog.

Fix: make the ticket `BrandLogo` a link to `/`.

### F2 — P2 — A known session still paints the form

`isAuthLoading` only gates the redirect effect. The ticket always renders. When `user` is already set, `router.replace(resolvePostLoginPath(user, next))` runs after paint. `MessengerDock` in the layout keys off `user`, so a signed-in visit is still the login page until that replace.

It matters because the house owner who is already in sees "Log in" and "Enter the house" before the console.

Fix: while `isAuthLoading` or `user` is set, render one status line in `.login-stage-shell` ("Checking the house…") and do not mount the ticket.

### F8 — P2 — The typefaces fight the brief

`layout.tsx` loads `Fraunces` into `--font-display` and `Plus_Jakarta_Sans` into `--font-sans`. `.impeccable.md` locks Host Grotesk for display and Source Sans 3 for UI body. The rail line and the `h1` use `font-display`, so this route shows Fraunces. Both loaded families are the reflex faces the design skill rejects.

It matters because the locked words are SnapCos and the letters are a generic editorial pair.

Fix: change the two `next/font` imports in the layout. This page already consumes the variables.

## Persona red flags

### Renter, phone, `next` set

Below `1024px`, `.login-backstage` is `display: none`, so the rail perks never appear. The renter gets the ticket only.

The primary action is visible: `h1` "Log in", then Email, Password, and "Enter the house". That part holds.

What fails them:

- The header `BrandLogo` is a `span`. With the navbar gone, nothing returns them to the costume they came from (F6).
- Labels are `text-[0.625rem]` uppercase `tracking-[0.18em]` `text-muted-foreground` (F19).
- `main` is `items-center justify-center`, so the ticket sits in the middle of the column (F22).
- A wrong password calls `toast.error` at the layout's top-right. The button re-enables. There is no in-ticket message and no forgot link (F1, F7).
- `resolvePostLoginPath` will send a non-vendor user to the sanitized `next`, but the ticket never says so. The subtitle stays "One account for renting and listing." (F3, F23).

### House owner, desktop

The rail is the brief's left column: `.login-backstage`, "Snap into / character.", the `Sparkle` rule, then `BACKSTAGE_PERKS`. They submit the same "Enter the house" as a renter.

What fails them:

- The perk aimed at them is labeled "Vendor tools". The line under "Saved costumes" is "Wishlist and favorites, synced across devices" (F4).
- Success toasts "Welcome back." and then waits 400ms (F5, F10). If `vendor_status` is set and not `NONE`, `resolvePostLoginPath` ignores `next` and returns `/vendor`. The button label never changes to say the house console is opening (F23).
- Google on an email that already has a password renders the server string in `AlertDescription`: "This email already has a password account. Sign in with your password, then link Google from account settings." Account settings is not on this page, and the alert has no dismiss (F20).

### Keyboard-only renter

Labels are wired, the reveal control has an `aria-label`, and the Google Alert has `role="alert"`. The lockup images are `alt=""` and `aria-hidden`, with `aria-label="SnapCos"` on the lockup.

What fails them:

- From `lg` up, the rail `h2` "Snap into character." comes before the `h1` "Log in" (F13). The aside's accessible name is "Welcome" (F16).
- The reveal control is a raw `button` with a `size-4` icon and no padding, and it does not use `.login-field:focus-visible` or the `Button` `focus-visible:ring-3` (F14).
- A bad password does not set `aria-invalid` on either input. The message is the sonner toaster in the layout (F1).
- `.animate-fade-up` on `.login-ticket-panel` is outside the `prefers-reduced-motion` block that already stops `.hero-spotlight-sweep` (F15).

## All findings

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 9 | `onSubmit` catch, `toast.error` | Bad password and a missing `password_hash` both become `Invalid credentials` in the top-right toaster. Fallback copy is "Login failed". Fields are not marked `aria-invalid`. | Put a destructive `Alert` under the password field and point `Invalid credentials` at "Continue with Google". |
| F2 | P2 | 1 | `isAuthLoading` effect; layout `MessengerDock` | The ticket renders while auth is resolving. A `user` already set still shows "Log in" until `router.replace`. The dock keys off `user`. | Replace the ticket with one status line until the session check finishes with no user. |
| F3 | P2 | 2 | Subtitle under the `h1` | "One account for renting and listing." sits under the locked "Log in". | One house line in the same voice as `BACKSTAGE` and "Enter the house". |
| F4 | P2 | 2 | `BACKSTAGE_PERKS` | "Wishlist and favorites, synced across devices" and the label "Vendor tools" sit next to "Saved costumes", "Reservations", and "List looks and manage your house from the same account". | Rewrite those two strings in looks and house language. Drop the device-sync claim. |
| F5 | P3 | 2 | `toast.success("Welcome back.")` | Success copy is a generic greeting. The control the user pressed says "Enter the house". | Toast the same voice, such as "You're in." |
| F6 | P1 | 3 | Ticket and rail `BrandLogo`; `ConditionalNavbar` | Both logos are non-links. The navbar returns null on `/login`. | Make the ticket `BrandLogo` a link to `/`. |
| F7 | P1 | 9 | Password block | No recovery control. `apps/web` has no reset route. | Text link on the password label row, once a recovery route exists. |
| F8 | P2 | 4 | `layout.tsx` font loaders | Fraunces and Plus Jakarta Sans feed `--font-display` and `--font-sans`. The brief locks Host Grotesk and Source Sans 3. | Swap the two `next/font` imports. |
| F9 | P2 | 5 | `GoogleAuthLink` | Empty `NEXT_PUBLIC_API_URL` sets `href` to `#` while the label stays "Continue with Google" and the class stays `login-google-btn`. | Disable the control and say Google sign-in is unavailable. |
| F10 | P3 | 7 | `onSubmit` success path | `setTimeout` of 400ms runs after the toast and before `router.replace`. `isSubmitting` stays true, so the label stays "Entering...". | Call `router.replace` as soon as `login` resolves. |
| F11 | P2 | 4 | `required` inputs, toaster, oauth `Alert` | Empty submit uses the browser bubble, a bad password uses sonner, and Google uses `Alert variant="destructive"`. | Use the ticket `Alert` for empty, invalid, and Google failures. |
| F12 | P3 | 8 | Ticket header and `.login-backstage-footer` | From `lg` up, two `BrandLogo size="sm"` render. Below `lg` the rail is hidden, so only the ticket mark shows. | Keep the rail footer mark and drop the ticket mark from `lg` up. |
| F13 | P2 | 6 | Rail `h2`, then `main` `h1` | On `lg`, "Snap into character." is an `h2` that precedes the `h1` "Log in". | Make the rail line a `p.font-display`. Leave a single `h1`. |
| F14 | P2 | 6 | Password reveal `button` | The icon is `size-4` with no padding. The class list is position and color only, unlike `.login-field:focus-visible` and `Button`'s `focus-visible:ring-3`. The `aria-label` is present. | 44px target and the same focus ring as `.login-field`. |
| F15 | P3 | 4 | `.animate-fade-up` on `.login-ticket-panel` | `prefers-reduced-motion` stops `.hero-spotlight-sweep` and does not stop `fadeUp`. `.hover-snap` still scales the CTA. The `Button` primitive also sets `hover:scale-[1.02]`. | Add `.animate-fade-up` and `.hover-snap` to that reduced-motion block. |
| F16 | P3 | 2 | `aside` `aria-label="Welcome"` | The accessible name does not match "Snap into character." or `BACKSTAGE`. | `aria-label="Backstage"`. |
| F17 | P3 | 4 | `Link` to `/register` | The link reads "Create an account". Register's eyebrow is "Join the cast" and its title is "Create account". | Use "Join the cast". |
| F18 | P3 | 4 | Rail headline | The rail says "Snap into" / "character." with a period and `rotate(-2deg)`. The storefront lock is "Snap Into Character". The login lock does not include this line. | Use the storefront casing, without the period. |
| F19 | P2 | 8 | Email and Password `Label` | `text-[0.625rem]`, uppercase, `tracking-[0.18em]`, `text-muted-foreground`. `.costume-act-label` is the same 10px size, reserved there for the eyebrow. | Labels at `text-sm`. Leave 10px uppercase on `BACKSTAGE` only. |
| F20 | P2 | 9 | Oauth `AlertDescription` | Renders `oauthError` verbatim, then strips it from the URL and leaves it on screen with no dismiss. Known strings include "No account found for this Google email. Please register first." and "This email already has a password account. Sign in with your password, then link Google from account settings." | Map those two strings to a short line plus a register link or a pointer at the password field. Add a dismiss. |
| F21 | P2 | 10 | Ticket, under the password field | Nothing explains a failed or Google-only account. The perk list, the only extra explanation, is inside the rail that is `display: none` below `lg`. | One sentence under the password field: password and Google are separate ways in. |
| F22 | P3 | 7 | `main` classes `items-center justify-center` | The ticket is centered in the column. The submit row is not pinned to the bottom of a short screen. | On small viewports, align the column to the start so Email leads and the CTA follows in document order. |
| F23 | P2 | 1 | Submit label vs `resolvePostLoginPath` | The label is always "Enter the house". After `login` returns, a user with `vendor_status` other than `NONE` goes to `/vendor` and a non-admin renter goes to sanitized `next` or `/`. Admins go to `/admin`. The ticket does not say which. | During the handoff, set the button label from the resolved path: house console, catalog, or the saved `next`. |
| F24 | P3 | 5 | Password `Input` | No caps-lock note. A held Caps Lock fails as `Invalid credentials` with no warning on the field. | When `getModifierState("CapsLock")` is true, one line under the field. |

## Questions skipped

Delegated summary run. Detect CLI and live browser were not used. No ratings, screenshots, or runtime behavior are claimed beyond what these files specify.
