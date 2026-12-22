# Feature request: Date scrubber

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI's `Slider` is a number on a line. A long, dated list (a photo timeline, a log, an
archive) is steered better by a rail drawn as years and months, as in Google Photos and Immich:
the years where they start, a dot per month, a line where the view is, and a bubble with the month
under the pointer. Drag or click jumps there; it is still a slider for a screen reader and the keyboard.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on 1 page:
- the photo timeline beside a justified grid (Photos).

## API

`<p-date-scrubber>` here is `<ox-date-scrubber>` (class `OxDateScrubber`, `optimus-ext/date-scrubber`).

| Input / output | Type | Default | What |
|---|---|---|---|
| `marks` | `{ key: 'YYYY-MM'; at: number; top: number }[]` | required | The months, top down: `at` is a time in it (epoch ms), `top` where it starts in the content (px) |
| `scrollTop` | `number` | `0` | The list's scroll position (px) |
| `viewportHeight` | `number` | `0` | The list's visible height (px) |
| `contentHeight` | `number` | `0` | The list's full height (px) |
| `locale` | `string` | the browser's | The language of the month names (`Intl.DateTimeFormat`) |
| `seek` (output) | `number` | | Where to scroll the list (px of its content), on click, drag and keys |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

Year labels that would collide with the one above are left out.

**Pass-through sections:** `host`, `root`, `rail`, `dot`, `year`, `now`, `bubble`.

**Classes:**
- `ox-date-scrubber` on the root;
- `-rail`, `-dot`, `-year`, `-now` and `-bubble` on the parts.

**Tokens:** `oxdatescrubber.*`, in `../theme/date-scrubber-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.width`, `root.gap`
- `dot.size`, `dot.color`, `dot.opacity`, `dot.offset`
- `year.color`, `year.font.size`, `year.offset`
- `now.color`, `now.width`, `now.height`
- `bubble.background`, `bubble.color`, `bubble.padding`, `bubble.border.radius`, `bubble.font.size`
- `focus.ring.width`, `focus.ring.offset`, `focus.ring.color`, `focus.ring.border.radius`

They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material, light and dark
(no `colorScheme` is needed).

## Accessibility

- The rail is `role="slider"` and focusable (`tabindex="0"`): `aria-valuemin` 0, `aria-valuemax` the last month, `aria-valuenow` the current month's index and `aria-valuetext` its name ("Nov 2025").
- Keys: Arrow Up / Left a month back, Arrow Down / Right a month on, Page Up / Page Down a year, Home / End the ends.
- The label is a key of `translation.aria`: `oxDateScrubberLabel` ("Jump to a date"). It updates when `setTranslation` is called.
- Pointer use needs a pointing device; the keys give the same moves.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/date-scrubber`.
- 12 unit tests in headless Chromium: `date-scrubber.test.ts`.

## Open questions for the maintainers

1. Are new display/input components welcome, and should this be an issue first, a discussion or an RFC?
2. The label: the `Translation` type has no catch-all key, so it is read with a cast. Should it be added to `Aria` (as `dateScrubber`)?
3. The name: `DateScrubber`, or a `Slider` mode that takes labelled stops?
