# Feature request: LevelMeter

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`MeterGroup` shows parts of a whole (storage used by type), not a live level. A level meter shows
one value that moves: a microphone check, a speaking indicator on a call tile. It needs a
`role="meter"`, a fast and small animation, and that animation must stop under
`prefers-reduced-motion`.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in the call tiles
(who is speaking) and for a microphone check.

## API

`<p-level-meter>` here is `<ox-level-meter>` (class `OxLevelMeter`, `optimus-ext/level-meter`).

| Input | Type | Default | What |
|---|---|---|---|
| `level` | `number \| null` | `null` | The level, 0 to 1; clamped |
| `muted` | `boolean` | `false` | Shows it flat and says "Muted" |
| `variant` | `'bar' \| 'dots'` | `'bar'` | A row of segments, or three bouncing bars |
| `segments` | `number` | `12` | How many segments a `bar` has |
| `label` | `string \| null` | `null` | What it measures, already translated; else the `oxLevelMeterLabel` text |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

It reads no device; the page passes the level in.

**Pass-through sections:** `host`, `root`, `meter`, `segment`, `dot`.

**Classes:**
- `ox-level-meter` on the root, plus `-dots` and `-muted`;
- `-meter`, `-segment` (plus `-segment-lit`) and `-dot` on the parts.

**Tokens:** `oxlevelmeter.*`, in `../theme/level-meter-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.height`, `root.gap`
- `segment.minWidth`, `segment.borderRadius`, `segment.transitionDuration`
- `dots.size`, `dots.gap`, `dots.width`, `dots.borderRadius`, `dots.transitionDuration`
- per colour scheme: `segment.background`, `segment.litBackground`, `segment.mutedBackground`

They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- `role="meter"` with `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` in per cent and an `aria-label`.
- `aria-valuetext` is "46 %", or "Muted" while muted.
- The transitions are off under `prefers-reduced-motion: reduce`.
- The two texts are keys of `translation.aria`: `oxLevelMeterLabel` and `oxLevelMeterMuted`. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/level-meter`.
- 9 unit tests in headless Chromium: `level-meter.test.ts`.

## Open questions for the maintainers

1. Should this be its own component, or a mode of `MeterGroup`?
2. The two aria texts: the `Translation` type has no catch-all key, so they're read with a cast.
   Should they be added to `Aria` (as `levelMeterLabel` and `levelMeterMuted`)?
3. The name: `LevelMeter`, or `VuMeter`?
