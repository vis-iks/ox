# Feature request: SideSheet

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Drawer` is an overlay: it covers the page, traps focus and is closed to go on. A map, a mail client
or a file manager has a panel that sits **beside** its content, stays open while you work in the
rest, folds away and back, and on a phone is the same panel as a **bottom sheet** that rests at
its title, half the screen or nearly all of it, dragged or stepped with the keyboard. Nothing in
Optimus does that; each app writes the drag handling, the snaps and the focus again.

## Who needs it

Any app with a content area and a panel: a map's places and tools, the details of a picked row, a filter panel.
The template's map page (`ox-map-shell` uses it twice, left and right) and Maps.

## API

`<p-side-sheet>` here is `<ox-side-sheet>` (class `OxSideSheet`, `optimus-ext/side-sheet`).

| Input | Type | Default | What |
|---|---|---|---|
| `title` | `string` | `''` | Already translated: the heading and the region's name |
| `phone` | `boolean` | `false` | A bottom sheet over its frame instead of a panel beside it |
| `foldable` | `boolean` | `true` | The fold button in the head |
| `folded` | `boolean` | `false` | Two-way. On a desktop the panel slides shut; on a phone only the handle and head show |
| `open` | `'half' \| 'full'` | `'half'` | Two-way. How far up an unfolded phone sheet reaches |
| `side` | `'start' \| 'end'` | `'start'` | `end` is the right-hand panel: no fold button, a little wider |
| `closable` | `boolean` | `false` | Offers Close, for a detail view that goes back; Escape inside the panel closes it too |
| `showing` | `string \| null` | `null` | The id of what it shows: something new starts at its top, going back finds the earlier one where you left it |
| `frameHeight` | `number` | `0` | The height the snaps are shares of, px; the element's parent's by default |

**Outputs:** `onClose`, `onHeight` (the phone sheet's height in px, `0` when it is not a sheet, so
what floats above it can sit higher).
**Templates:** `oxSideSheetHead` (what is in the head instead of the title, with a `SideSheetView`),
also as the input `headTemplate`, for a wrapper.
**Methods:** `focusTitle()`, `step(by)`.
**Pure, exported:** `snapHeight`, `nearestSnap`, `stepSnap`, `dragHeight`, `closesSheet`, `isTyping`, `inMenu`.
**Pass-through sections:** `host`, `root`, `grip`, `gripBar`, `head`, `title`, `actions`, `button`, `body`.
**Tokens:** `oxsidesheet.*`: `root`, `head`, `title`, `body`, `grip`, `sheet`.
**Translation:** `aria.oxSideSheetClose|Fold|Expand|Collapse`.

## Accessibility

- A region named by its title; the title takes focus on request (`tabindex="-1"`), or the panel itself
  under a head of your own.
- The handle is a button: a tap or the up and down arrows step through the snaps, and a drag
  settles on the nearest one. `aria-expanded` says whether it is folded.
- Escape inside a `closable` panel asks to close it, except while typing in a field or in an open menu.
- A folded phone sheet's body is `inert`, so Tab never reaches what is hidden.
- The sheet's movement stands still with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/side-sheet.ts`, and the whole page in `templates/orders.ts`; unit tests in headless Chromium: `side-sheet.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a `mode` of `Drawer` that does not overlay (`modal="false"` plus a docked position)?
2. Should the snaps be configurable (`snaps="[72, 0.5, 0.92]"`), or are three enough?
