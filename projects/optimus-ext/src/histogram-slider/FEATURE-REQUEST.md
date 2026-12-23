# Feature request: HistogramSlider

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A range `Slider` says nothing about where the values are, so people drag to an empty range. Shops
and booking sites draw a histogram over the slider. With `Slider` alone each app draws the bars,
lines them up with the track and works out which are inside the range. Its range handles also have
no `aria-valuenow` in 2.0.2, and it writes into the array it is given.

## Who needs it

The price, rating and duration filters of the template's shop, courses, recipes, classifieds and
stays, through `app-facet-panel`.

## API

`<p-histogram-slider>` here is `<ox-histogram-slider>` (class `OxHistogramSlider`,
`optimus-ext/histogram-slider`), built on `p-slider`.

| Input | Type | Default | What |
|---|---|---|---|
| `min`, `max` | `number` | `0`, `100` | The slider's ends |
| `bins` | `number[]` | `[]` | Counts of equal bins from `min` to `max`; none: only the slider |
| `value` | `[number \| null, number \| null]` | `[null, null]` | Two-way; `null` is open on that side |
| `step` | `number \| null` | from the width | |
| `format` | `(value) => string` | `String` | Numbers as shown and spoken |
| `ariaLabel` | `string \| null` | `null` | What the range is of |
| `showLabels`, `disabled` | `boolean` | `true`, `false` | |

**Pure, exported:** `histogramBars`, `histogramStep`.
**Pass-through sections:** `host`, `root`, `bars`, `bar`, `slider`, `labels`.
**Tokens:** `oxhistogramslider.*` (`transitionDuration`, `bars`, `bar`, `labels`).
**Translation:** `aria.oxHistogramSliderFrom`, `aria.oxHistogramSliderUntil` (`{label}`).

## Accessibility

Both handles are `role="slider"` with a name ("Price, from"), the value and the formatted text; the
bars are decorative (`aria-hidden`).

## Demo

- The template's Widget Lab: `/widgets/components/facet-panel`.
- Unit tests in headless Chromium: `histogram-slider.test.ts`.

## Open questions for the maintainers

1. A component, or a `bins` input and a background template on `Slider`?
2. Should `Slider` copy the array it is given, and set `aria-valuenow` on range handles itself?
