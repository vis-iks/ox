# Feature request: MediaScrubber

Draft for an issue in `openng-org/optimus-ui`, the seek bar `Slider` is not made for. Checked against Optimus UI 2.0.2.

## The gap

`Slider` sets a value; a player's seek bar also shows the played part, stretches on the bar (events,
chapters), a part that cannot be reached yet (the future of a live recording), a thin and a thick
look, and tells its owner when a drag is under way so the clock does not fight the pointer. A
`Slider` with a `pt` bends to some of this, not to the hatched future or the spans.

## Who needs it

`ox-video-player`, and through it a photo app. With a clock and buttons around it (`ox-frame-player`): a weather radar,
a replay of a day of traffic, a camera archive, anything that steps through snapshots in time.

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

### The frame player

`<ox-frame-player>` (class `OxFramePlayer`) puts previous, play, next, a clock and a loop toggle around the bar, for a
series of timed frames. The caller draws the frames; the player owns the index, the clock and the timer.

| Input | Type | Default | What |
|---|---|---|---|
| `frames` | `{ id, time, future? }[]` | `[]` | The frames; `time` is epoch ms, `future` marks those after "now" |
| `index` | `number` (two-way) | `0` | The frame on show |
| `playing` | `boolean` (two-way) | `false` | Advancing on its own |
| `loop` | `boolean` (two-way) | `true` | Back to the first frame after the last |
| `interval`, `endPause` | `number` | `600`, `1400` | Milliseconds per frame, and extra on the last before a loop |
| `now` | `number \| null` | the last frame not marked `future` | The instant offsets are counted from |
| `utcOffsetSeconds` | `number \| null` | the browser's zone | Show a place's own time |
| `locale` | `string` | the browser's | Language of the clock |
| `timeFormatter` | `(time) => string` | the time in `locale`; the date when frames are days apart | Build the clock text |
| `globalKeys` | `boolean` | `false` | Space and the arrows work anywhere on the page |
| `ariaLabel` | `string \| null` | translation | The group's name |
| `texts` | `Partial<FramePlayerTexts>` | translation | Texts from the caller |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

The caller draws the frames; the player only owns the index, the clock and the timer. While
playing it stops on the last frame without loop and plays from the start when pressed there.
Moving by hand (a button, the scrubber) pauses.

**Pass-through sections:** `host`, `root`, `group`, `buttons`, `button`, `time`, `clock`, `relative`, `track`, `slider`, `ticks`, `tick`, `scale`, `scaleNow`.

**Pure, exported:** `frameTimeFormat`, `frameDistance`.

**Classes:** `ox-frame-player` on the root, `-group`, `-buttons`, `-button`, `-play`, `-loop`, `-icon`, `-time`, `-clock`, `-relative` (`-relative-future`), `-track`, `-ticks`, `-tick` (`-tick-future`, `-tick-now`, `-tick-active`), `-scale`, `-scale-now`.

**Tokens:** `oxframeplayer.*`, in `frame-player-tokens.ts`: `root.gap`, `button.*`, `play.*`, `loop.*`, `time.*`, `relative.*`, `track.*`, `handle.*`, `tick.*` (the notches, the "now" mark and how pale the part ahead is), `scale.*`. They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material, light and dark.

## Accessibility

- A `role="slider"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and, when given, `aria-valuetext`; one tab stop.
- Arrows, Page Up and Down, Home and End move it; a handled key stops there, so a viewer's own arrows wait until focus leaves the bar.
- `aria-disabled` when disabled. Spans and the hatched part are decoration: say them in `valueText` or beside the bar.

The frame player:

- A `role="group"` named by `ariaLabel`; every button has a name and a tooltip that names its key.
- Its bar is `ox-media-scrubber`, named, with the frame's time as `aria-valuetext`.
- Loop is a toggle (`aria-pressed`). Ticks and scale are decoration (`aria-hidden`); the time is printed.
- Keys: Space plays or pauses, left and right step. Typing, buttons, sliders, dialogs and menus keep their own keys.
- Animation is the caller's: the player draws no motion itself, so `prefers-reduced-motion` is the caller's to honour when it picks `playing`.
- Texts are keys of the translation. In `translation.aria`: `oxFramePlayerLabel`, `Previous`, `Next`, `Play`, `Pause`, `Loop`, `Scrub`, `PreviousHint`, `NextHint`, `PlayHint`. Top level: `oxFramePlayerNow`, `oxFramePlayerAgo` and `oxFramePlayerAhead` (`{minutes}`), `oxFramePlayerEmpty`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set. The thin variant on a dark picture
is set by overriding `--p-oxmediascrubber-line-track-background` (see `ox-video-player`).

## Demo

- `demos/media-scrubber.ts`; unit tests in headless Chromium: `media-scrubber.test.ts`, `frame-player.test.ts`.

## Open questions for the maintainers

1. Should this be a `variant` of `Slider` (spans, a limit, a hatched part) instead?
2. Should `limit` be a general `Slider` feature (a value range a thumb may reach)?
