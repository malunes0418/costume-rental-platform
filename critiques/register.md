⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/register`
- Page: `apps/web/src/app/register/page.tsx`
- Layout: `apps/web/src/app/layout.tsx`. `ConditionalNavbar` returns null when `pathname === "/register"`, so the storefront navbar is not rendered. The layout still wraps the page in `ThemeProvider` (`defaultTheme="system"`), `AuthProvider`, `Toaster` (`position="top-right"`), a fixed noise overlay, and `MessengerDock` (that dock returns null when there is no `user`). Display and body fonts on this route come from the layout: Fraunces as `--font-display`, Plus Jakarta Sans as `--font-sans`.

Direct components the page renders: `GoogleAuthLink`, `BrandLogo`, `Alert` / `AlertTitle` / `AlertDescription`, `Sparkle`, `Button`, `Input`, `Label`. Helpers used for behavior: `useAuth` (`register` only), `getDefaultPostLoginPath`, `ApiError`.

Compared with `apps/web/src/app/login/page.tsx` only for consistency. Both use `login-stage-shell`, curtains, `.login-ticket-panel`, `.costume-ticket-notch`, `.login-field`, and a coral `Button`. Register mirrors the rail to the right (`login-backstage--right`) and puts Google above the email fields.

## Design Health Score

Cognitive load is moderate: 3 of 8 checklist items fail. The three fields are one chunk, and Google versus email is one choice. Grouping fails because a failed `register` is announced from the layout toaster, outside `.login-ticket-panel` (F4). Hierarchy fails because the page carries three eyebrows, two "Create account" titles, and a rail line as large as the task title (F5, F15). Working memory fails because a `next` query is never read, so the way back to a costume is not on this page (F10).

| # | Heuristic | Score | Reason | Next point |
| --- | --- | --- | --- | --- |
| 1 | Visibility of system status | 2 | Submit swaps to `Loader` and "Creating account..."; Google failure uses an Alert; a bad email registration, an existing session, and success do not stay on the ticket. | F4, F11, F12, F17 |
| 2 | Match between system and real world | 2 | Curtains, notches, and genre tags are house language; the ticket says "Create account", "Casting call", "Act II", and "start renting". | F5, F6 |
| 3 | User control and freedom | 2 | "Log in" is a real exit; the SnapCos mark is not a link, and below `lg` it is not in the page at all. `next` is dropped. | F3, F10 |
| 4 | Consistency and standards | 2 | The stage classes match login; the eyebrow, CTA, Google order, fonts, and heading do not. | F5, F8, F9, F16 |
| 5 | Error prevention | 2 | `required`, `type="email"`, and a disabled submit block empty email or password; the 8-character line is not a constraint, and Google can be `href="#"`. | F7, F21 |
| 6 | Recognition rather than recall | 3 | Labels, the password hint, Google, and "Log in" are on the ticket; below `lg` there is no `h1`, and the hint is not tied to the field. | F9, F13, F19 |
| 7 | Flexibility and efficiency of use | 3 | `autoComplete` is set for name, email, and `new-password`, Enter submits, and Google is the first control; nothing is focused on arrival, and `next` is ignored. | F10, F23 |
| 8 | Aesthetic and minimalist design | 2 | The ticket and right rail are one SnapCos stage, and the side-stripe and gradient-text bans are clean; the CTA pair is about 3:1, labels are 10px, and "Create account" is repeated. | F1, F14, F15 |
| 9 | Recognize, diagnose, and recover from errors | 2 | The Google Alert has a plain title; email failure toasts "Registration failed" or `ApiError.message`, and the oauth string is copied through raw. | F4, F12 |
| 10 | Help and documentation | 2 | "Use at least 8 characters." sits under the password; Terms and Privacy are `href="#"`, so there is no document to open. | F2, F7, F19 |

**Total: 22/40 — Acceptable** (band 20–27). No heuristic is n/a, so the 40-point bands apply directly (55%). A 4 is not used. The next-point column names the findings that would earn the next point on that row.

## Design specificity

Split. The stage is authored for SnapCos. The ticket copy is interchangeable rental SaaS. Judged against `.impeccable.md` before the defects below:

The brief's login lock is a left `.login-backstage` rail, eyebrow `BACKSTAGE`, title `Log in`, CTA `Enter the house`, and "One account for renting and listing." Register keeps the stage system and breaks the voice. North star copy is "Snap Into Character". This page's emphasized word is "extraordinary."

What is SnapCos, and is not listed as a defect:

- `.login-stage-shell`, both `.hero-curtain` edges, `.login-stage-spotlight--right`, `.hero-stage-line`, `.hero-stage-glow`.
- `.login-ticket-panel` with `.costume-ticket-notch`.
- A right rail, `.login-backstage.login-backstage--right`, as a mirror of login's left rail. Genre chips use `.login-callboard-tag` ("Fantasy", "Theatrical", "Sci-Fi"). Perk marks use `.login-perk-icon--gold`.
- The submit control is a default `Button` (`bg-primary`, coral) plus `shadow-coral`, `shadow-coral-hover`, `hover-snap`, `h-12`, `rounded-xl`.

The interchangeable seams are the words "Create account", "you@example.com", "Your name", "or email", "No credit card required", and the layout typefaces. Those are findings.

Ban check on this page and the components it renders directly. This is source, not a screenshot:

- No side-stripe wider than 1px. `.login-backstage--right` is `border-left: 1px`. The Alert is a full border plus `border-destructive/40`. `.login-ticket-panel::before` is a 2px top hairline, not a side stripe.
- No gradient text. `.hero-character-word` is `rotate(-2deg)` and a gold `text-shadow`. The word "extraordinary." is solid `text-primary`. Nothing on this page sets `background-clip: text`.

## Overall impression

The right-hand rail, ticket notches, and coral button are already the other wing of login. The ticket then speaks a different product: three eyebrows, "Create account" as the title and the button, and a renter pitch that never mentions listing. Failure leaves that ticket for a top-right toast, the agreement links go nowhere, and the mark cannot return anyone to the catalog. The single biggest opportunity is to make this ticket the other half of the locked door: one house eyebrow, a readable coral verb, the rent-and-list promise, and an error that stays on the panel.

## What's working

- The primary control is the brand's coral shape. `Button` has no variant override, so it is `bg-primary`, with `shadow-coral`, `h-12`, `rounded-xl`, and `hover-snap`. While `isSubmitting` is true the label swaps to `Loader` (`animate-spin`) and "Creating account...". Empty email or password disables it.
- The fields are labeled and named for the browser. `Label htmlFor` matches `register-name`, `register-email`, and `register-password`. `autoComplete` is `name`, `email`, and `new-password`. The reveal button's `aria-label` switches between "Show password" and "Hide password". Google failure uses `Alert` (`role="alert"`) titled "Google sign-in failed".
- The rail is a deliberate mirror, not a second generic column. `login-backstage--right` moves the 1px rule to the left edge, the spotlight sits at `62% 42%`, and the callboard tags plus gold checks are SnapCos objects. Those tags and the curtain layers are `aria-hidden`. In DOM order, `main` (and its `h1`) comes before the rail `h2`.

## Priority issues

### F1 — P1 — Coral type on the submit control and the eyebrows

Token contrast, computed from `globals.css`, not measured on a rendered page. `--primary` is `oklch(0.68 0.16 28)` and `--primary-foreground` is `oklch(0.99 0.01 60)`. That pair is about 3.0:1. The submit label is `text-xs` (12px) uppercase cream on `bg-primary`. Those two tokens do not change under `.dark`, so the button pair stays about 3.0:1 in both themes. `.costume-act-label` sets `color: var(--primary)` at `0.625rem`. On the ticket's `--card` (`oklch(0.99 0.01 60)`) that is about 3.0:1 in light. In dark, primary on `--card` (`oklch(0.20 0.015 30)`) is about 5.9:1, so the eyebrows clear in dark and the button does not. `--brand-coral-hover` (`oklch(0.60 0.17 28)`) against the cream foreground is about 4.1:1, still under 4.5:1 for 12px text. The rail word "extraordinary." uses the same `text-primary` token; this note does not claim a separate measured ratio on the mixed rail fill.

It matters because the only submit label and every eyebrow ("Casting call", "Join the cast", "Act II — Curtain rises") are the words a new renter uses to know what this page is. The brand asks for coral CTAs, and this coral is too light for the type size on it.

Fix: keep a coral fill. Darken it to about `oklch(0.55 0.16 28)` (that step is about 5.1:1 against the cream foreground) for the submit button in both themes. Do not switch the fill to `--foreground`. For the 10px eyebrows in light, use that same darker coral or `--foreground`, not `--primary` on `--card`.

### F2 — P1 — Terms and Privacy go nowhere

Under the button, the line "By creating an account, you agree to our Terms of Service and Privacy Policy." wraps two `Link`s. Both are `href="#"`.

It matters because the brand asks trust to lead, and the sentence says the person agrees. The links do not open a document. `#` is also the in-page top.

Fix: point each link at a real route. Until those routes exist, remove the agreement sentence. Do not leave `href="#"`.

### F3 — P1 — No way back to the catalog

`ConditionalNavbar` returns null on `/register`. The only `BrandLogo` is in `.login-backstage-footer`, and `BrandLogo` renders a `span` (`aria-label="SnapCos"`), not a link. `.login-backstage` is `display: none` below `1024px`, so that mark is not in the mobile tree at all. The ticket has no logo. The in-page exits are Google, submit, the two `#` links, and `Link href="/login"`.

It matters because a renter who opened register from a costume cannot tap SnapCos to go back. On a phone the brand is absent. Browser back is the catalog exit.

Fix: put one `BrandLogo` in the ticket header, wrapped in `Link href="/"`, at every width. Keep the rail footer mark for `lg` and up.

### F4 — P1 — Registration failure leaves the ticket

`onSubmit` catches with `toast.error(e instanceof ApiError ? e.message : "Registration failed")`. `ApiError.message` is the server JSON `message`, or "Request failed" when the body has none (`api.ts`). The inputs stay filled. None receives `aria-invalid` or `aria-describedby`. The layout toaster is `position="top-right"`. `setIsSubmitting(false)` runs only in that catch.

It matters because a taken email and a short password surface in the corner, away from Full name, Email, and Password. The ticket still looks ready.

Fix: reuse the destructive `Alert` inside the form, above the button. Keep the typed values. Say what failed in plain language and what to do next (use the email field, use Google, or open "Log in").

### F5 — P2 — The ticket is not the other half of login

`.impeccable.md` locks login as `BACKSTAGE` / `Log in` / `Enter the house`, with "One account for renting and listing." Register never uses those strings.

- Below `lg`, outside the ticket: eyebrow "Casting call", a `p` reading "Create account", then "Join SnapCos and start renting extraordinary costumes."
- From `lg`, inside the ticket: eyebrow "Join the cast", `h1` "Create account", then "Start renting extraordinary costumes today."
- Rail: eyebrow "Act II — Curtain rises", `h2` "Wear something" / "extraordinary."
- Button label: "Create account". `.costume-act-label` and the button's `uppercase` class render those eyebrows and the button in small caps.

`TRUST_POINTS` (F6) continues the same break: "Browse free" / "No credit card required to explore the collection", "Save anything" / "Wishlist costumes and come back when you're ready", "Book fast" / "Reserve in minutes — cancel anytime before delivery". Login's perks name saved costumes, reservations, and vendor tools. This rail never says the account can list a look.

It matters because a house owner who followed login's "Create an account" lands on a renter brochure, and a first-time renter meets three different act names plus a title that is also the button.

Fix: one eyebrow at both widths, `Join the cast`, and make that the only `h1`. Label the button `Enter the house` so the verb matches the other door. Set the rail accent to "character." so it pairs with login. Set the subtitle to "One account for renting and listing." Rewrite `TRUST_POINTS` to saved looks, reservations, and listing from the same account. Drop the credit-card and cancel lines unless a real policy page is linked (F2).

## Persona red flags

### Renter, phone

Below `1024px`, `.login-backstage` is `display: none`. The rail's "Wear something extraordinary.", the three perks, the callboard tags, and the footer mark never appear. The primary action is the ticket: Google, then Full name, Email, Password, then the button.

What holds: Google is the first control (`GoogleAuthLink` `intent="register"`), the fields have labels, and the hidden rail does not push the form down the page.

What fails them:

- There is no SnapCos mark and no navbar, so nothing returns them to the catalog (F3).
- The visible title is a `p` ("Create account"), not an `h1`. The eyebrow is "Casting call", which the desktop ticket does not use (F5, F9).
- Labels are `text-[0.625rem]` uppercase `tracking-[0.18em]` `text-muted-foreground` (F14). The reveal control is a `size-4` icon with no padding (F13).
- "Use at least 8 characters." does not set `minLength`. A short password can submit (F7). The catch calls `toast.error` at the top-right (F4).
- Terms of Service and Privacy Policy are `href="#"` (F2).
- Typed values live in `useState`. A refresh clears them (F24).

### House owner, desktop

The rail is on the right: `.login-backstage--right`, "Act II — Curtain rises", "Wear something extraordinary.", then `TRUST_POINTS`. They use the same "Create account" button as a renter. The brief's users are boutique owners preparing a collection. Login told them this is one account for renting and listing.

What fails them:

- Nothing on the ticket or the rail says listing, a house, or an audition. The perks are browse, wishlist, and book (F5, F6).
- The eyebrows disagree with each other and with `BACKSTAGE` (F5). The display face is Fraunces, not Host Grotesk (F8).
- The button and the light-theme eyebrows use `--primary` at about 3.0:1 (F1).
- `useAuth` is destructured as `register` only. A session that is already open still mounts the full ticket. There is no `isAuthLoading` gate (F11).
- Success toasts "Account created — welcome to SnapCos." and then calls `getDefaultPostLoginPath`. That helper sends `ADMIN` to `/admin`, a `vendor_status` other than `NONE` to `/vendor`, and everyone else to `/`. It never reads `next`. The button never says which door is opening (F10, F17).

### Keyboard-only renter

Labels are wired, the reveal control has an `aria-label`, the Google mark is `aria-hidden`, and the Google Alert has `role="alert"`. From `lg` up, the `h1` is in `main` before the rail `h2` in DOM order. That part holds.

What fails them:

- Below `lg` the `h1` block is `hidden lg:block`, and the rail `h2` is inside `.login-backstage` (`display: none`). The visible "Create account" is a `p`. There is no heading (F9).
- The reveal control does not use `.login-field:focus-visible` or the `Button` `focus-visible:ring-3` (F13).
- The password hint is not `aria-describedby` on `#register-password`. A failed submit does not set `aria-invalid` (F4, F19).
- `oauthError` is copied into `AlertDescription` and also passed to `toast.error`. The URL param is then deleted. The alert has no dismiss and no next step (F12).
- `.animate-fade-up` on `.login-ticket-panel` and on perk rows `i > 0` sits outside the `prefers-reduced-motion` block that already stops `.hero-float-tag`, `.hero-spotlight-sweep`, and `.hero-sparkle-a` / `.hero-sparkle-b` (F18).

## All findings

| ID | P | H | Where | What | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | P1 | 8 | Submit `Button`; `.costume-act-label` | Cream `--primary-foreground` on `--primary` is about 3.0:1 in light and dark. The label is `text-xs` uppercase. Light eyebrows are `--primary` on `--card` at `0.625rem`, also about 3.0:1. Dark eyebrows clear. Hover coral is about 4.1:1, still short of 4.5:1 for 12px. Token math from `globals.css`, not a screenshot. | Darken the coral fill to about `oklch(0.55 0.16 28)` for the button. Use that darker coral or `--foreground` for light eyebrows. |
| F2 | P1 | 10 | Agreement line under the button | "Terms of Service" and "Privacy Policy" are `Link href="#"`. | Real routes, or delete the sentence. |
| F3 | P1 | 3 | `BrandLogo` in `.login-backstage-footer`; `ConditionalNavbar` | The only mark is a `span`. The navbar returns null. Below `lg` the rail is `display: none`, so the mark is absent. | `Link` the ticket `BrandLogo` to `/` at every width. |
| F4 | P1 | 9 | `onSubmit` catch, `toast.error` | Email and password failures use the top-right toaster. Fallback copy is "Registration failed". `ApiError` text is the server `message` or "Request failed". Fields are not `aria-invalid`. Values are kept. | Destructive `Alert` in the form, with a next step, values kept. |
| F5 | P2 | 2 | Mobile header, ticket header, rail `h2`, submit label | Eyebrows are "Casting call", "Join the cast", and "Act II — Curtain rises". Titles and the button say "Create account". The rail accent is "extraordinary." Subcopy says "start renting". Login's lock is `BACKSTAGE` / `Enter the house`. | One eyebrow and one `h1`: "Join the cast". Button: "Enter the house". Rail accent: "character." Subtitle: "One account for renting and listing." |
| F6 | P2 | 2 | `TRUST_POINTS` | "Browse free", "Save anything", and "Book fast" promise no credit card and cancel-anytime, and never mention listing. The rail is `display: none` below `lg`. | Three house lines: saved looks, reservations, listing. Drop policy claims that are not linked. |
| F7 | P2 | 5 | Password `Input` and the hint under it | The hint says "Use at least 8 characters." The input has no `minLength`. Submit disables only when `password.trim()` is empty. | `minLength={8}` and disable submit until that length is met. |
| F8 | P2 | 4 | `layout.tsx` font loaders | Fraunces and Plus Jakarta Sans feed `--font-display` and `--font-sans`. The brief locks Host Grotesk and Source Sans 3. The `h1`, the mobile title, and the rail `h2` use `font-display`. | Swap the two `next/font` imports. This page already consumes the variables. |
| F9 | P2 | 6 | Ticket header | The `h1` "Create account" is `hidden lg:block`. Below `lg` the title is a `p.font-display`. The rail `h2` is not displayed below `lg`. | One `h1` that is present at every width. |
| F10 | P2 | 3 | `onSubmit` success; login's register `Link` | Success uses `getDefaultPostLoginPath` only. `next` is never read. Login links here with `href="/register"` and does not append `next`. | Read a sanitized `next` the way `resolvePostLoginPath` does, and pass it through from login. |
| F11 | P2 | 1 | `useAuth()` on this page | The page takes `register` and ignores `user` and `isLoading`. A signed-in visit still mounts the ticket. Login redirects once `user` is set. | While `isLoading` or `user` is set, show one status line and do not mount the form. |
| F12 | P2 | 9 | Oauth `useEffect` and the `Alert` | `oauthError` is stored, passed to `toast.error`, and rendered in `AlertDescription`. The param is then stripped. No dismiss and no next step. Login does not toast this error. | One in-ticket `Alert`. Map known strings to a sentence plus "Log in" or the email fields. Add a dismiss. |
| F13 | P2 | 6 | Password reveal `button` | The icon is `size-4` with no padding. The class list is position and color only. The `aria-label` is present. | 44px target and the same focus ring as `.login-field`. |
| F14 | P2 | 8 | Full name, Email, and Password `Label` | `text-[0.625rem]`, uppercase, `tracking-[0.18em]`, `text-muted-foreground`. Muted foreground on `--card` is about 6.4:1, so this is size, not a failed contrast pair. `.costume-act-label` is the same 10px size. | Labels at `text-sm`. Leave 10px uppercase for a single eyebrow. |
| F15 | P2 | 8 | Mobile header, `h1`, button, both subtitles | "Create account" is the mobile `p`, the `h1`, and the button. Both subtitles say "start renting extraordinary costumes". | One title. A button verb that is not the title. One subtitle. |
| F16 | P3 | 4 | `GoogleAuthLink` and the "or email" rule | Register leads with Google, label "Register with Google", divider "or email". Login leads with the form, divider "or", label "Continue with Google". | Same order and the same Google label as login. |
| F17 | P3 | 1 | `onSubmit` success | `toast.success("Account created — welcome to SnapCos.")` then `router.replace` in the same turn. `isSubmitting` stays true. Login waits 400ms before replace. The toast is not an on-ticket confirmation. | Keep a one-line status in the ticket until replace. Use the house verb, not "welcome to SnapCos." |
| F18 | P3 | 4 | `.animate-fade-up` on the ticket and on perks after the first | `fadeUp` is 400ms from `opacity: 0` (`animation-fill-mode: both`). The reduced-motion block does not include `.animate-fade-up` or `.hover-snap`. The `Button` also sets `hover:scale-[1.02]`. | Add `.animate-fade-up` and `.hover-snap` to that reduced-motion block. |
| F19 | P3 | 6 | Password hint | The hint is a sibling `p`, not `aria-describedby` on `#register-password`. | Point `aria-describedby` at the hint. |
| F20 | P3 | 4 | Email and Password labels; Full name label | Email and Password include a `text-destructive` asterisk. Login's required fields do not. Full name has no "optional", and blank name is sent as `undefined`. | Mark Full name "optional". Drop the asterisks or use them on login too. |
| F21 | P3 | 5 | `GoogleAuthLink` | Empty `NEXT_PUBLIC_API_URL` sets `href` to `#` while the label stays "Register with Google". | Disable the control and say Google sign-up is unavailable. |
| F22 | P3 | 1 | `GoogleAuthLink` anchor | The control is a plain navigation. The ticket shows no waiting label after the press. The email path does, via `isSubmitting`. | On press, set the label to a waiting line and block a second press. |
| F23 | P3 | 7 | First field | No `autoFocus`. The first control is Google, then Full name. | Focus Full name when the ticket mounts and Google is not the error state. |
| F24 | P3 | 3 | `useState` for name, email, password | A refresh or a killed tab drops the typed values. Nothing is written to storage. | Acceptable for a password. If name and email should survive a reload, keep those two outside the password field only. |

## Questions skipped

Delegated summary run. Detect CLI and live browser were not used. No ratings, screenshots, or runtime behavior are claimed beyond what these files specify. Contrast figures are OKLCH token arithmetic from `apps/web/src/app/globals.css`, not a measured screenshot.
