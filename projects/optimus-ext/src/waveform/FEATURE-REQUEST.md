# Feature request: Waveform

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Slider` is a plain track and a handle. Audio and video players, voice-message lists and clip
editors seek on a waveform: the peaks of the sound drawn as bars, the played part highlighted,
shaded regions (a chorus, a selected range) and markers, in one control that is still a slider for
the keyboard and for screen readers. Optimus has nothing like it.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in:
- the audio player and its track list;
- the audio clip (a recording the viewer picks, drawn from measured peaks);
- the Widget Lab (`/widgets/components/waveform`).

## API

`<p-waveform>` here is `<ox-waveform>` (class `OxWaveform`, `optimus-ext/waveform`).

| Input | Type | Default | What |
|---|---|---|---|
| `peaks` | `number[]` | required | Bar heights, 0 to 1, left to right |
| `duration` | `number` | required | Seconds |
| `position` | `number` | `0` | Seconds |
| `regions` | `{ start, end, label }[]` | `[]` | Shaded stretches (seconds) with a label |
| `markers` | `{ time, label }[]` | `[]` | Dashed lines (seconds) with a label |
| `disabled` | `boolean` | `false` | No seeking, dimmed |
| `ariaLabel` | `string \| null` | the `oxWaveformLabel` text | The accessible name |
| `formatter` | `(seconds: number) => string` | `m:ss` | How a time reads in the spoken position |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Type | What |
|---|---|---|
| `seek` | `number` | The moment (seconds) asked for by click, drag or key; the owner sets `position` |

Peaks are the caller's: measuring audio is not this component's job.

**Keyboard:** arrows seek 5 s (Shift 15 s), Page Up and Down 30 s, Home and End the ends.

**Pass-through sections:** `host`, `root`, `surface`, `region`, `regionLabel`, `svg`, `bars`,
`barsPlayed`, `bar`, `marker`, `markerLabel`, `playhead`.

**Classes:** `ox-waveform` on the root, plus `-disabled`; `-surface`, `-region`, `-region-label`,
`-svg`, `-bars`, `-played`, `-bar`, `-marker`, `-marker-label` and `-playhead` on the parts.

**Tokens:** `oxwaveform.*`, in `../theme/waveform-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.height`, `root.fontSize`, `root.borderRadius`
- `label.height`, `label.color`
- `bar.color`, `bar.opacity`, `bar.played.color`
- `region.background`, `region.border.color`, `marker.color`
- `playhead.color`, `playhead.width`, `playhead.top`
- `disabled.opacity`, `focus.ring.*`

They point at semantic tokens only, which already follow the colour scheme.

## Accessibility

- The surface is `role="slider"`, focusable, with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and a spoken `aria-valuetext` ("1:05 of 1:40"); `aria-disabled` when disabled. The bars are hidden from screen readers.
- Its two texts are keys of `translation.aria`: `oxWaveformLabel` and `oxWaveformValueText` (`{position}` and `{duration}` filled in). They update when `setTranslation` is called.
- The focus ring uses the preset's focus-ring tokens.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/waveform`.
- 10 unit tests in headless Chromium: `waveform.test.ts`.

## Open questions for the maintainers

1. Are new media components welcome, and should this be an issue first, a discussion or an RFC?
2. The two aria texts: the `Translation` type has no catch-all key, so they're read with a cast.
   Should they be added to `Aria` (as `waveformLabel` and `waveformValueText`)?
3. Should it be a `Slider` mode (`<p-slider [peaks]>`) rather than its own component?
