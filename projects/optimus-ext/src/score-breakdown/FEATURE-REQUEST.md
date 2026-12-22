# Feature request: ScoreBreakdown

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has `Rating` (stars you pick) and `MeterGroup` (one bar split into parts), but nothing
that shows a score and what it is made of: an overall number with its verdict, and a bar per
category out of a maximum, the best one marked. Review sites, rubrics and quality reports all
build this by hand.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on the stay page of the
booking family (guest review scores by staff, cleanliness, location). The same shape fits
grading rubrics and audit scores.

## API

`<p-score-breakdown>` here is `<ox-score-breakdown>` (class `OxScoreBreakdown`, `optimus-ext/score-breakdown`).

| Input | Type | Default | What |
|---|---|---|---|
| `score` | `number` | `0` | The overall score, out of `max` |
| `max` | `number` | `10` | What a full bar is |
| `categories` | `{ label: string; value: number }[]` | `[]` | One bar each |
| `scoreLabel` | `string` | `''` | The verdict next to the score, from the caller |
| `caption` | `string` | `''` | The muted line under it, from the caller |
| `highlightTop` | `boolean` | `true` | Mark the highest bar(s) |
| `formatter` | `(value: number) => string` | `Intl.NumberFormat`, one decimal | How a number reads |
| `locale` | `string` | the browser's | The default formatter's language |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

**Pass-through sections:** `host`, `root`, `header`, `score`, `text`, `label`, `caption`, `list`,
`item`, `itemLabel`, `value`, `bar`, `fill`.

**Classes:** `ox-score-breakdown` on the root; `-header`, `-score`, `-text`, `-label`, `-caption`,
`-list`, `-item`, `-item-label`, `-value`, `-bar`, `-fill` on the parts, `-fill-top` on the highest.

**Tokens:** `oxscorebreakdown.*`, in `../theme/score-breakdown-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package): `root.gap`, `header.gap`,
`score.*` (size, padding, borderRadius, background, color, fontSize, fontWeight), `label`,
`caption`, `list.*`, `item.*`, `value`, `bar.*`, `fill.background`, `fill.top.background`. They
point at semantic and primitive tokens only.

## Accessibility

- Each bar is `role="meter"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-valuetext`
  (the formatted value) and `aria-label` (the category).
- It has no texts of its own, so there is nothing to add to `translation.aria`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/review-breakdown`.
- 7 unit tests in headless Chromium: `score-breakdown.test.ts`.

## Open questions for the maintainers

1. Is this a new component, or a mode of `MeterGroup`?
2. Should the highest-bar mark be generic (`highlight`) or tied to a success colour?
3. The name: `ScoreBreakdown`, or `RatingBreakdown`?
