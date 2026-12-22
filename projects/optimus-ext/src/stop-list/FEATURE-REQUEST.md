# Feature request: StopList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Timeline` (events with a marker and an opposite side) and `Stepper` (a wizard), but
nothing for a short list of stops that each hold a live control: a ring at the start, small rings on
the way, a pin at the end, a dotted line between them, and an action centred on the line when there
are two (swap). A `Timeline` content slot cannot share one grid with the controls under it, and it
does not flag the first and the last stop.

## Who needs it

Journey and route planners (from, via, to), delivery and itinerary forms, any "from / to" pair
(a transfer between accounts, a date range drawn as two ends) where a swap belongs between them.

## API

`<p-stop-list>` here is `<ox-stop-list>` (class `OxStopList`, `optimus-ext/stop-list`).

| Input | Type | Default | What |
|---|---|---|---|
| `stops` | `T[]` | `[]` | One row per entry |
| `startIcon`, `viaIcon`, `endIcon` | icon class | `pi pi-circle`, `pi pi-circle`, `pi pi-map-marker` | The marks; a single stop gets the start mark |
| `actionLabel` | `string` | `''` | The action button's name; the button shows for exactly two stops and a label |
| `actionIcon`, `actionHint` | | `pi pi-sort-alt`, the label | Its icon and tooltip |
| `swappable` | `boolean` | `false` | A swap button between every two stops, however many there are; with two stops and an `actionLabel` the action button takes its place |
| `startLabel`, `endLabel` | `string \| null` | translation | The spoken names of the first and last stop |
| `template` | `TemplateRef<OxStopContext<T>>` | the projected `<ng-template #stop>` | Content per stop (for a wrapper that cannot project it) |

| Output | Type | What |
|---|---|---|
| `onAction` | `void` | The action button was pressed |
| `onSwap` | `number` | A swap button was pressed: the index of the first of the two stops |

A stop's template gets `$implicit` (the stop), `index`, `first` and `last`.

One grid, so every stop's content shares the same two edges. Controls under the list use the same
columns: the mark column is `--ox-stop-list-mark-width` (token `mark.width`, `1rem`) and the action
column `--ox-stop-list-action-width` (token `action.width`), set on the host or an ancestor to line
up a form with an app's own control height.

**Pass-through sections:** `host`, `root`, `mark`, `way`, `stop`, `action`, `swap`, `hidden`.

**Classes:** `ox-stop-list` (`-has-action`), `-mark` (`-mark-via`, `-mark-end`), `-way`, `-stop`, `-action`, `-swap`, `-hidden`.

**Tokens:** `oxstoplist.*`, in `../theme/stop-list-tokens.ts`: `root.columnGap`, `root.rowGap`, `mark.*`, `way.*`, `action.width`, and per colour scheme `end.color` (the pin). Semantic and primitive tokens only: Aura, Lara, Nora and Material, light and dark.

## Accessibility

- Marks and the dotted line are decoration (`aria-hidden`); the first and last stop get a visually hidden "Start" / "End" before their content (keys `oxStopListStart`, `oxStopListEnd` in `translation.aria`).
- The action is a `p-button` with a name and a tooltip. Nothing animates.
- A swap button is named after its two stops (key `oxStopListSwap`).
- The stop content is the caller's, so labels and focus order are theirs; the DOM order is the visual order.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/route-stops`.
- Unit tests in headless Chromium: `stop-list.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. Should the list be a real `<ol>`? Its stops hold controls laid out on one grid with the action button, so a list role would put a button among the items.
3. The texts: the `Translation` type has no catch-all key, so they are read with a cast.
