# Feature request: Countdown

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no timer card. A countdown (a cooking timer, a rest between sets, a session
timeout, an auction) needs the same few things each time: a name, the time left in a large face,
how much has gone, start/pause, a little more time, reset and remove, and a word when it is done
(colour alone is not enough). `ProgressBar` and `Knob` draw the progress, but the card around it
is rebuilt on every page.

## Who needs it

The sample apps of the template that this extension kit belongs to use it for kitchen timers in a
recipe (Recipes), several at once, and the same shape fits workout rests and exam clocks.

## API

`<p-countdown>` here is `<ox-countdown>` (class `OxCountdown`, `optimus-ext/countdown`).
It keeps no clock: the page owns the time and passes `remaining`, so a countdown goes on while its
card is off screen, and tests need no timers.

| Input | Type | Default | What |
|---|---|---|---|
| `label` | `string` | `''` | What it is for: the group's accessible name |
| `duration` | `number` | `0` | The whole time, in seconds |
| `remaining` | `number` | `0` | Seconds left; at `0` the card says it is done |
| `running` | `boolean` | `false` | Counting down now |
| `step` | `number` | `60` | Seconds the add button adds; `0` hides it |
| `dismissible` | `boolean` | `true` | Show the remove button |
| `formatter` | `(seconds: number) => string` | `1:15` / `1:01:40` | How the time reads |
| `locale` | `string` | the browser's | The language of the *Add 1 minute* label |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onToggle` | | Start or pause pressed (the page decides which, from `running`) |
| `onExtend` | `number` | The add button, with `step` |
| `onReset`, `onDismiss` | | |
| `onFinish` | | `remaining` reached zero (not when it starts there): the hook for a sound |

**Pass-through sections:** `host`, `root`, `head`, `label`, `state`, `row`, `face`, `actions`.

**Classes:** `ox-countdown` on the root, plus `-running` and `-done`; `-head`, `-label`, `-state`,
`-row`, `-face` and `-actions` on the parts. The ring is an `ox-progress-ring`, the buttons `p-button`.

**Tokens:** `oxcountdown.*`, in `../theme/countdown-tokens.ts`.
- `root.gap|padding|background|border.color|border.radius|color`
- `label.font.weight`, `state.color|font.size`, `face.font.size|font.weight`, `blink.duration`
- `running.border.color`, `done.border.color|background|color` (light and dark)

## Accessibility

- The host is a `group` named by `label`. The ring is a `progressbar` with the time left as its value text; the face is a `timer`.
- The state is a word (*Running*, *Paused*, *Time is up*), so a finished countdown is not told by colour alone.
- Spoken texts are keys of `translation.aria` (`oxCountdownStart`, `Pause`, `Extend` with `{time}`, `Reset`, `Dismiss`, `Left` with `{time}`); the visible ones are top-level (`oxCountdownRunning`, `Paused`, `Done`).
- The blinking face when done stops under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/cook-timer`.
- Unit tests in headless Chromium: `countdown.test.ts`.

## Open questions for the maintainers

1. Should it own the clock (a `running` model and a tick)? Here the page owns it, which keeps several timers in one store simple.
2. The texts: the `Translation` type has no catch-all key, so they are read with a cast.
