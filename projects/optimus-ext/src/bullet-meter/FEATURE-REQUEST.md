# Feature request: BulletMeter

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`ProgressBar` shows progress to completion and `Meter`-like parts live in `MeterGroup` (parts of a
whole). Neither shows one value against a reference and a limit: an asking price against face value
and a resale cap, spend against budget, a score against a pass mark and a ceiling. A bullet meter is
a bar to the limit, a fill for the value and a mark for the reference, the fill coloured by which band
it falls in.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in the ticket resale
price (asking price against face value and the cap); budget and quota views have the same shape.

## API

`<p-bullet-meter>` here is `<ox-bullet-meter>` (class `OxBulletMeter`, `optimus-ext/bullet-meter`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `number \| null` | `null` | The measured value; `null` is 0 |
| `target` | `number \| null` | `null` | The mark (a goal, a face value); `null` shows none |
| `max` | `number` | `100` | The limit: the end of the bar |
| `severity` | `'primary' \| 'secondary' \| 'success' \| 'warn' \| 'danger' \| null` | `null` | The fill's severity; `null` takes the band's: up to `target` `success`, up to `max` `warn`, past `max` `danger` |
| `label` | `string \| null` | `null` | What it measures, already translated; else the `oxBulletMeterLabel` text |
| `valueText` | `string \| null` | `null` | The spoken value, already translated; else `oxBulletMeterValue` (`{value} of {max}`) |
| `formatter` | `(n: number) => string \| null` | `null` | How a number reads in the default value text |
| `locale` | `string` | browser's | The language of the default formatter |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

Numbers and sentences around the bar (scale, legend, advice) are the page's.

**Pass-through sections:** `host`, `root`, `meter`, `fill`, `mark`.

**Classes:**
- `ox-bullet-meter` on the root;
- `-meter`, `-fill` (plus `-fill-<severity>`) and `-mark` on the parts.

**Tokens:** `oxbulletmeter.*`, in `../theme/bullet-meter-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.height`, `root.transitionDuration`
- `track.background`, `track.borderRadius`, `fill.borderRadius`
- `mark.width`, `mark.overhang`, `mark.background`
- `primary.color`, `secondary.color`, `success.color`, `warn.color`, `danger.color`

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- `role="meter"` with `aria-valuemin="0"`, `aria-valuemax` (the limit), `aria-valuenow` and an `aria-label`.
- `aria-valuetext` is the caller's, else "72 of 78".
- The colour is never the only signal: the caller's sentence and the spoken value carry the band.
- The transition is off under `prefers-reduced-motion: reduce`.
- The texts are keys of `translation.aria`: `oxBulletMeterLabel` and `oxBulletMeterValue`. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/price-cap-meter` (through the app kit's wrapper).
- 7 unit tests in headless Chromium: `bullet-meter.test.ts`.

## Open questions for the maintainers

1. Should this be its own component, or a mode of `ProgressBar` (a `target` mark)?
2. The two aria texts: the `Translation` type has no catch-all key, so they're read with a cast.
   Should they be added to `Aria`?
3. Should the band thresholds be inputs (a list of `{upTo, severity}`) instead of target and max?
