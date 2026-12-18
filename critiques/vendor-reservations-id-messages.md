⚠️ DEGRADED: single-context (delegated source critique; detect CLI and live browser skipped)

## Target

- Route: `/vendor/reservations/[id]/messages`
- Page: `apps/web/src/app/vendor/reservations/[id]/messages/page.tsx`
- Layout read: `apps/web/src/app/vendor/layout.tsx`
- Destination skimmed, not critiqued as this screen: `apps/web/src/app/vendor/messages/page.tsx`
- Context: `.impeccable.md` (vendor workspace: theatrical, playful, premium, trustworthy; coral, gold, curtain black; operational clarity)

This file is a server redirect alias. It awaits `params.id` and throws Next.js `redirect()` to `/vendor/messages?reservation=${id}`. It returns no element. There is no sibling `loading.tsx`. The vendor layout is the parent of this route, but this page never paints children, so the layout chrome is not a screen belonging to this file. The messages page is a one-line client mount of `ConversationInbox` with `basePath="/vendor/messages"`. That inbox reads a `reservation` search param. Its UI is a different route and is not described here.

```tsx
const { id } = await params;
redirect(`/vendor/messages?reservation=${id}`);
```

`redirect()` in this Next.js build throws a temporary redirect (307). Outside a server action the redirect type defaults to `replace`.

## Design Health Score

**n/a.** The rubric scores a visible interface. This route has none: no layout, type, color, spacing, copy, control, focus order, or status text. Averaging the ten heuristics would invent a screen.

| Check | Score |
| --- | --- |
| Cognitive load (8-item checklist) | n/a — no interface to load |
| 1. Visibility of system status | n/a |
| 2. Match between system and the real world | n/a |
| 3. User control and freedom | n/a |
| 4. Consistency and standards | n/a |
| 5. Error prevention | n/a as UI; see finding F1 for the URL contract |
| 6. Recognition rather than recall | n/a |
| 7. Flexibility and efficiency of use | n/a |
| 8. Aesthetic and minimalist design | n/a |
| 9. Error recognition, diagnosis, and recovery | n/a as UI; see finding F2 |
| 10. Help and documentation | n/a |

Brand checks from `.impeccable.md` (coral primary CTA, Host Grotesk, house-status visibility, trustworthy next step) do not apply. The file contains no markup.

## Design specificity

**n/a.** Specificity needs visual and verbal choices. This file makes one product choice: keep the booking id and leave. It does not attempt a vendor surface, and it does not show a generic stand-in screen. There is no AI-slop pattern to cite and no brand craft to credit.

## Overall impression

A vendor who opens a booking thread at this URL never gets a page from this file. The server replaces the reservation-scoped address with the vendor inbox and passes the id as `reservation`. That matches the messenger spec’s compatibility alias (the old full-page thread was removed; this URL only forwards). The signed-in handoff is coherent: the query key is the one the inbox reads. The route itself cannot show which booking, renter, or costume is opening, and it cannot recover when the id is unusable or the session is gone.

## Strengths

- The alias is only a redirect. It does not rebuild a second reservation-thread page, so this URL cannot drift from the inbox.
- The booking id survives the hop under the query key `reservation`, which `ConversationInbox` reads via `searchParams.get("reservation")` when `basePath` is `/vendor/messages`.
- Status and chrome are not faked. There is no empty main, spinner copy, or client `useEffect` hop in this file. The redirect is thrown on the server with replace semantics, so this URL is not a second history entry the vendor must back out of.

## Priority issues

### F1 — P2 — Unusable ids are still forwarded, unencoded

`id` is interpolated into the query string with no `encodeURIComponent` and no check that it is a positive integer. A path segment is decoded before it is passed as `params`. An id containing `&`, `=`, `#`, `?`, or a space changes the destination query. A non-numeric id is forwarded anyway. This file has no unavailable state, so a mistyped or stale booking link does not fail here.

### F2 — P2 — A signed-out vendor loses the booking on the way to login

This page does not attach a return path. It always sends the browser to `/vendor/messages?reservation=:id`, which is still under `apps/web/src/app/vendor/layout.tsx`. When there is no user, that layout runs `router.replace("/login")` and does not pass `next` or the reservation id. After sign-in, the booking thread URL is gone. The messenger spec notes vendor layout auth as login without `next`; the gap is still the one that blocks this route’s job.

## Persona red flags

Job under test: a vendor opens this URL to reach the renter thread for one booking. No screen was walked in a browser. Red flags are limited to what these files do.

- **House vendor** (boutique owner, from `.impeccable.md`): needs the booking to be obvious and the next step trustworthy. This route shows neither the booking nor a confirmation that the thread is opening. Trust is entirely deferred to the next URL.
- **Alex** (impatient operator): there is no control to focus, shortcut, or skip. The only path is the unconditional hop. Alex cannot tell from this route whether the thread opened.
- **Jordan** (first-time vendor): the address says this reservation’s messages, then it is replaced. This file has no plain-language sentence such as which booking is opening, and no help link.
- **Sam** (keyboard and screen reader): no heading, link, button, live region, or focus target is authored here. Contrast, target size, and focus rings are n/a. The redirect boundary itself announces nothing; the next document is the only announcement.
- **Riley** (edge cases): refreshes re-run the redirect; this file stores nothing. Non-numeric ids and ids with query-reserved characters are still sent onward (F1). There is no broken-state UI because there is no UI.
- **Casey** (phone, interrupted): no thumb-zone or input loss on this route. Cost is one 307 before any thread. If the session is dead, leaving for login drops the booking id (F2), so coming back later does not restore the thread.

## All findings

| ID | Severity | Heuristic | Finding | Evidence |
| --- | --- | --- | --- | --- |
| F1 | P2 | Error prevention | Booking id is copied raw into `reservation` and never rejected. | `page.tsx` interpolates `` `/vendor/messages?reservation=${id}` ``. No encode, no numeric guard, no fallback UI. |
| F2 | P2 | User control and freedom; error recovery | Signed-out open of a booking thread does not survive login. | Redirect target is `/vendor/messages?reservation=:id`. `vendor/layout.tsx` uses `router.replace("/login")` with no `next`. |

Visual, cognitive-load, and aesthetic findings: none. Scoring them would require a screen this file does not render.

## Questions skipped

Questions skipped: delegated summary run.
