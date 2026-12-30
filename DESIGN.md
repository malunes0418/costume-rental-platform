---
name: SnapCos
description: A playful costume rental site built from its own logo. Coral for renters, near-black for shops, gold for the snap.
colors:
  coral: "#f36b5a"
  coral-hover: "#ff8676"
  coral-text: "#b5382a"
  ink: "#17151a"
  ink-soft: "#322e38"
  on-ink: "#c9c3d0"
  gold: "#ffc857"
  cream: "#fff0d2"
  near: "#ffe9bd"
  tile: "#f1eff3"
  tile-hover: "#e3dfe7"
  line: "#ddd9e1"
  danger: "#b3261e"
typography:
  display:
    fontFamily: "\"Tilt Warp\", \"Red Hat Text\", system-ui, sans-serif"
    fontWeight: 400
  body:
    fontFamily: "\"Red Hat Text\", system-ui, sans-serif"
    fontSize: "16px"
rounded:
  photo: "12px"
  panel: "24px"
  pill: "9999px"
layout:
  shell: "1360px"
  shell-narrow: "1280px"
components:
  button-primary:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  pay-panel:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    rounded: "{rounded.panel}"
---

# Design System: SnapCos

## 1. The idea

**"Snap into character."** The logo is a coral dress form, a snapping hand and a gold spark. The site is made of those three things. You should know it is SnapCos with the logo covered.

Four things carry that:

1. **The coloured top.** Every page starts with a solid block of colour that holds the header and the page title, and ends in a curved gold hem. Coral means you are renting. Near-black means you are running a shop or on the team.
2. **The snapping hand.** It holds up the featured costume, sits in the middle of the phone tab bar and turns up when something is done.
3. **The day.** Everything starts from "what day will you wear it?" It arrives the day before and goes back the day after.
4. **Four snaps.** Packed, arrived, sent back, checked. The same four photos show up for the renter, the shop and the team.

## 2. Colours

Tokens live in `apps/web/src/app/globals.css`. Light only: there is no dark theme.

| Token | Use |
|---|---|
| `coral` | Renter page tops and the main button. Text on it is ink, never white |
| `coral-text` | Coral words on white. `coral` itself is too light to read there |
| `ink` | Text, shop and team page tops, the pay panel |
| `on-ink` | Quiet text on ink |
| `gold` | The hem, the spark, the chosen day on ink, "waiting" pills |
| `cream`, `near` | Notes and gentle highlights, the courier days in the calendar |
| `tile` | Fields, quiet buttons, empty photo spots |
| `danger` | Errors and destructive actions. Never mix it up with coral |

**One main button.** A screen has one coral button (ink on a coral top). Everything else is paper, tile or an underlined link.

## 3. Type

- **Tilt Warp** for headings, prices and tabs. It has one weight, so never make it bold.
- **Red Hat Text** for everything else, 16px and up. Small print stops at 13px.
- Page titles are big and tight: `clamp()` sizes with a line height just under 1.

## 4. Words

- Plain, short and friendly. Sentence case everywhere.
- Say what happens next: "It ships once they say yes."
- Buttons name the action: "Send it back", "I sent it". A done message matches its button.
- No long dashes, no "…" and no all-caps labels.
- "Shop", not vendor. "Rental", not reservation. "Costume" or "look", not item.

## 5. Photos

Shops post whatever their phone took, so the design has to work with small, dark, sideways and square photos.

- `CostumePhoto` always shows the whole costume. If the photo doesn't fit the frame, a softened copy of the same photo fills the gap.
- In the uneven grid, only photos at least 1000px wide get a double-size spot. Wide photos get the wide spot.
- Never blow up part of a photo to fill a gap. A costume with one photo shows it large, with the size check beside it.
- A costume with no photo gets the hand, never a stock picture.
- Shops are guided to four photos: front, back, close-up, everything in the box. The form warns about dark or small ones before they are listed.

## 6. Building blocks

In `apps/web/src/components/snap/` unless noted.

| Piece | What it is for |
|---|---|
| `SnapHeader`, `Stage`, `CurvedHem` | The coloured top of every page |
| `PhoneTabBar` | Bottom tabs on phones, with the hand in the middle |
| `SnapHand`, `Sparkle`, `SnapRays` (`art.tsx`) | The logo's parts, drawn in code |
| `CostumeTile`, `CostumeRack`, `CostumePhoto` | The uneven grid of costumes |
| `WearCalendar`, `WearPicker`, `DateTrio` | Picking the day, and "arrives, wear it, goes back" |
| `BookingPanel` (`components/costume`) | Shows the three dates, the cost and the button. The calendar opens in place when nobody has picked a day or they tap "Change", and shuts on their answer. Keep it short enough to fit a laptop screen |
| `JobCard` (`components/shop`) | One thing to do. Only the first card gets the coral button, the rest are ink |
| `TeamRow` (`components/admin`) | One line in a team list. An action people rarely need is a text link, not a pill |
| `PayPanel`, `MoneyRows` | Near-black panel for anything about money |
| `FourSnaps`, `SnapDialog`, `PhotoField` | Handoff photos |
| `StatusPill` | Coral needs you, gold is waiting, ink is good, grey is over |
| `Tabs`, `Choices` | Switching a list, and picking one short answer |
| `DisputeThread`, `NoteDialog`, `ProblemDialog` | Reporting and sorting out a problem |
| `EmptyState` | Says what goes here and gives one way forward |
| `ConfirmButton`, `ConfirmDialog` (`components/ui`) | Asks once before something that can't be taken back |
| `KeptPanels` | Settings tabs that keep what you typed when you switch |
| `BrokenPage` (`components/feedback`) | The page for a crash |
| `components/ui/*` | Buttons, fields, dialogs and menus with the same shapes |

Shape rules: buttons and fields that hold one short answer are pills or 16px corners, panels are 24px, photos are 12px. No borders around cards and no shadows on things that don't float.

## 7. Movement

The idea: the spark opens a new look.

- **The snap.** The hand winds back when you ask. Once the photo is ready it snaps, and a gold-rimmed spark grows from the fingertips with the next costume inside it. The name follows, word by word. About 0.65 seconds.
- **The door, on phones.** The hand button in the tab bar opens the same spark across the whole screen and grows into the big hand. Close sends it back into the button, faster than it opened.
- **The curtain.** On the first load only, the solid coral screen lifts to the gold hem. The first snap waits for it.
- **"It worked".** Three moments get the hand and the spark too. They play once, only after the server says yes, and nothing waits for them.
  - *In the cart.* The way to pay opens through a gold spark, over the button that was pressed. If the count in the header goes up, it throws one spark.
  - *Paid.* The hand winds back while we check with PayMongo and snaps when the money is in. With a receipt, the gold card is the spark: it opens from the hand's fingertips, and the page goes to it first if it's out of sight.
  - *Snap saved.* The photo opens out of its gold slot. The message at the top holds up the photo as well, because the slot can be further down or on another page. Bad news, such as damage or no rider, stays plain.
- **Small answers.** Buttons press in slightly. The tab underline draws itself, a saved spark pops, new content rises 8px. On phones the tab bar hand snaps once per visit.
- Nothing loops, and nothing moves out of the way when a longer name lands: the home page and the phone snap page keep room for a three-line name.
- With "reduce motion" on, nothing travels. A new look, the three answers, the curtain and the door change with a short fade.

Only the opening spark (`.spark-iris`) uses `clip-path`, and it stays inside the thing it opens except for the door. Something that opens sets `--spark-x`, `--spark-y`, `--spark-to` and `--spark-trail` in its style. If the shape stays on afterwards, `--spark-to` has to reach past the far corner at every width.

## 8. For everyone

- Focus is a 3px outline, white on near-black and ink on everything else. It comes from `--focus`, which a `bg-ink` or `bg-ink-soft` box sets for what is inside it, so a new dark box needs one of those classes. In a strip or list that scrolls, draw it inside with a negative offset so its edge isn't cut off.
- Every page names itself in the browser tab, with `pageTitle` from `lib/pageTitle.ts` in the route's `layout.tsx`: "Your cart | SnapCos", "Earnings | SnapCos shop", "Refunds | SnapCos team".
- Things you tap are at least 44px, on phones and wide screens. A short word or a small tick box keeps its look and gets the extra room around it.
- Colour never carries a meaning alone: a booked day is struck through, a pill has words.
- Every photo button and icon button has a name a screen reader can say.
- Pages work from 360px wide with no sideways scrolling.

## 9. When things go wrong

- A save that worked is never shown as failed. If only the refresh after it failed, use `sayPageIsStale` from `lib/stalePage.ts`.
- "Nothing here" and "This didn't load" are different screens. Only say it's empty when the API said so.
- If we can't show where to pay, say not to send money yet.
- Keep what people typed when a send fails, a tab changes or they leave a costume half done.
- Only a real "you're signed out" answer signs someone out. A lost connection doesn't.
- Ask first when the team moves money or changes the fee.
- Names can be one very long word. Text wraps, and a one-column grid needs `grid-cols-1` so it can't grow wider than the phone.

## 10. Data honesty

Show only what the API knows. No made-up ratings, sold counts, stock pressure or old prices with a line through them. If a shop skipped a detail, leave it out.
