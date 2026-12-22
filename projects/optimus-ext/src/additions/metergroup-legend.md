# Addition: MeterGroup, a legend whose entries link or emit

Status: already in Optimus; nothing goes in the extension kit. Checked against Optimus UI 2.0.2
(`openng-optimus-ui-metergroup.mjs`, selector `p-metergroup`).

## What the atom needs

`app-aging-bar` shows open money in five buckets (not due, 1-30, 31-60, 61-90, over 90 days) as one
stacked bar with a legend. Each legend entry is a link (to a filtered list) or a button that emits
the bucket, and one of them can be marked as the bucket the page shows. The buckets and their
colours are domain logic and stay in the app kit.

## What MeterGroup already has

- The `label` template replaces the whole legend: it receives the items as `$implicit` (plus
  `totalPercent` and `percentages`) and is rendered at `labelPosition` (`start` or `end`). Anything
  can be in it, so an entry can be an `<a routerLink>` or a `<button>`; there is no need for a
  directive or an `onSelect` output.
- The `meter` template replaces each segment (`$implicit` item, `class`, `size`, `index`), so
  segments can have their own classes and sizes.
- The `pt` sections `meters` and `meter` and the tokens `metergroup.meters.size`, `.gap` and
  `.border.radius` cover the bar's look.

## What changed in the app kit

`app-aging-bar` now draws its bar with `p-metergroup` and renders its legend in the `label`
template; the selector, inputs (`buckets`, `currency`, `active`, `bucketLink`) and the `selected`
output are as before. Two details the template route needs:

- Segment size: MeterGroup rounds a segment to a whole percent, so a small bucket would vanish; the
  `meter` template sizes segments with `flex-grow` from the amount and keeps the old 3px minimum.
- The 2px gap between segments and clipping to the rounded bar go through `pt.meters.style` (no token
  exists for them).

## Gaps worth a feature request (small)

- `MeterGroup` could take a `min-width` for non-zero segments, or not round `percentValue`.
- The default legend (`p-metergrouplabel`) could expose `routerLink`/`href` per item. Not needed
  here, because the template covers it.
