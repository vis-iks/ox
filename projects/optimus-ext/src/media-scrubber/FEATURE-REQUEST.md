# Feature request: MediaScrubber

Draft for an issue in `openng-org/optimus-ui`, the seek bar `Slider` is not made for. Checked against Optimus UI 2.0.2.

## The gap

`Slider` sets a value; a player's seek bar also shows the played part, stretches on the bar (events,
chapters), a part that cannot be reached yet (the future of a live recording), a thin and a thick
look, and tells its owner when a drag is under way so the clock does not fight the pointer. A
`Slider` with a `pt` bends to some of this, not to the hatched future or the spans.

## Who needs it

`ox-video-player`; the template's Photos app
through them.

## API

`<p-media-scrubber>` here is `<ox-media-scrubber>` (class `OxMediaScrubber`, `optimus-ext/media-scrubber`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `number` | `0` | The position |
| `min`, `max` | `number` | `0`, required | The span |
| `step`, `largeStep`, `pageStep` | `number` | `1`, `step`, ten steps | What arrows, Shift+arrows and Page Up and Down move |
| `round` | `number` | `0` | A pointer lands on a multiple of this |
| `limit` | `number \| null` | `max` | The furthest the position may go |
| `variant` | `'bar' \| 'line'` | `'bar'` | Thick with a marker line, or thin with a round knob |
| `spans` | `ScrubberSpan[]` | `[]` | Stretches `{ id, from, to, color? }` |
| `unavailableFrom` | `number \| null` | `null` | Where the hatched part starts |
| `disabled` | `boolean` | `false` | Shown, not seekable |
| `ariaLabel`, `valueText` | `string \| null` | label text, none | The name and the spoken position |
| `scrubbing` | `boolean` (model) | `false` | A drag is under way |

**Output:** `onSeek` (the value asked for). **Pure, exported:** `scrubberKey`, `scrubberFraction`, `scrubberValue`.
**Pass-through sections:** `host`, `root`, `surface`, `track`, `played`, `span`, `future`, `thumb`.
**Tokens:** `oxmediascrubber.*`.
**Translation:** `aria.oxMediaScrubberLabel`.

## Accessibility

- A `role="slider"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and, when given, `aria-valuetext`; one tab stop.
- Arrows, Page Up and Down, Home and End move it; a handled key stops there, so a viewer's own arrows wait until focus leaves the bar.
- `aria-disabled` when disabled. Spans and the hatched part are decoration: say them in `valueText` or beside the bar.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set. The thin variant on a dark picture
is set by overriding `--p-oxmediascrubber-line-track-background` (see `ox-video-player`).

## Demo

- `demos/media-scrubber.ts`; unit tests in headless Chromium: `media-scrubber.test.ts`.

## Open questions for the maintainers

1. Should this be a `variant` of `Slider` (spans, a limit, a hatched part) instead?
2. Should `limit` be a general `Slider` feature (a value range a thumb may reach)?
