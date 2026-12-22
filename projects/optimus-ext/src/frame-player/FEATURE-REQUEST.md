# Feature request: FramePlayer

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has a `Slider` and a `Button`, but nothing that plays a sequence of timed frames: previous,
play or pause, next, a scrubber with a tick per frame, the time of the frame on show and how far
it is from "now", loop on or off. Every replay, timelapse or forecast animation builds the same
bar by hand, with its own timer and keyboard handling.

## Who needs it

The template's weather radar (past frames, then a forecast after "now"), transit replays and any
screen that steps through snapshots in time: a deployment timeline, a camera archive, a
simulation.

## API

`<p-frame-player>` here is `<ox-frame-player>` (class `OxFramePlayer`, `optimus-ext/frame-player`).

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
| `timeFormatter` | `(time) => string` | hours and minutes in `locale` | Build the clock text |
| `globalKeys` | `boolean` | `false` | Space and the arrows work anywhere on the page |
| `ariaLabel` | `string \| null` | translation | The group's name |
| `texts` | `Partial<FramePlayerTexts>` | translation | Texts from the caller |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

The caller draws the frames; the player only owns the index, the clock and the timer. While
playing it stops on the last frame without loop and plays from the start when pressed there.
Moving by hand (a button, the scrubber) pauses.

**Pass-through sections:** `host`, `root`, `group`, `buttons`, `button`, `time`, `clock`, `relative`, `track`, `slider`, `ticks`, `tick`, `scale`, `scaleNow`.

**Classes:** `ox-frame-player` on the root, `-group`, `-buttons`, `-time`, `-clock`, `-relative` (`-relative-future`), `-track`, `-ticks`, `-tick` (`-tick-future`, `-tick-now`, `-tick-active`), `-scale`, `-scale-now`.

**Tokens:** `oxframeplayer.*`, in `../theme/frame-player-tokens.ts`: `root.gap`, `time.*`, `relative.*`, `tick.*` (colours and the opacity of forecast ticks), `scale.*`. They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material, light and dark.

## Accessibility

- A `role="group"` named by `ariaLabel`; every button has a name and a tooltip that names its key.
- The scrubber is `p-slider` (role `slider`), named, with the frame's time as `aria-valuetext`.
- Loop is a toggle (`aria-pressed`). Ticks and scale are decoration (`aria-hidden`); the time is printed.
- Keys: Space plays or pauses, left and right step. Typing, buttons, sliders, dialogs and menus keep their own keys.
- Animation is the caller's: the player draws no motion itself, so `prefers-reduced-motion` is the caller's to honour when it picks `playing`.
- Texts are keys of the translation. In `translation.aria`: `oxFramePlayerLabel`, `Previous`, `Next`, `Play`, `Pause`, `Loop`, `Scrub`, `PreviousHint`, `NextHint`, `PlayHint`. Top level: `oxFramePlayerNow`, `oxFramePlayerAgo` and `oxFramePlayerAhead` (`{minutes}`), `oxFramePlayerEmpty`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/frame-player`.
- Unit tests in headless Chromium: `frame-player.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. The texts: the `Translation` type has no catch-all key, so they are read with a cast.
3. Should playback respect `prefers-reduced-motion` itself (start paused), or is that the caller's choice?
