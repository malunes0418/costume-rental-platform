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
| `PayPanel`, `MoneyRows` | Near-black panel for anything about money |
| `FourSnaps`, `SnapDialog`, `PhotoField` | Handoff photos |
| `StatusPill` | Coral needs you, gold is waiting, ink is good, grey is over |
| `Tabs`, `Choices` | Switching a list, and picking one short answer |
| `DisputeThread`, `NoteDialog`, `ProblemDialog` | Reporting and sorting out a problem |
| `EmptyState` | Says what goes here and gives one way forward |
| `components/ui/*` | Buttons, fields, dialogs and menus with the same shapes |

Shape rules: buttons and fields that hold one short answer are pills or 16px corners, panels are 24px, photos are 12px. No borders around cards and no shadows on things that don't float.

## 7. Movement

Movement comes from the snap. If something moves, it is because a snap landed, new costumes arrived or someone touched it.

- **The snap, on Explore:** the hand winds up the moment you ask and the spark goes out. When the photo is ready the hand lets go: the new print lands, the old one falls away behind it, the name comes in a word at a time and a ripple runs along the hem. It takes about half a second.
- **The hem** drops like a curtain when Explore opens. It stays still on other pages.
- **The rack** is dealt out in order, 30ms apart, for the first nine costumes in a batch. Don't hide costumes until someone scrolls to them.
- **Photos hang from their spark.** Pointing at a costume swings its photo 1 degree from that corner.
- **Phones** have no hero, so the hand in the tab bar snaps once when Explore opens.
- **The "Can't decide?" tile** snaps once when you reach it.
- The line under a chosen tab draws itself in. Buttons press in slightly. New content rises 8px.
- Nothing loops, and nothing makes someone wait before they can tap.
- With "reduce motion" on, all of it stops, delays included.

## 8. For everyone

- Focus is a 3px outline in the text colour.
- Things you tap are at least 44px, on phones and wide screens.
- Colour never carries a meaning alone: a booked day is struck through, a pill has words.
- Every photo button and icon button has a name a screen reader can say.
- Pages work from 360px wide with no sideways scrolling.

## 9. Data honesty

Show only what the API knows. No made-up ratings, sold counts, stock pressure or old prices with a line through them. If a shop skipped a detail, leave it out.
