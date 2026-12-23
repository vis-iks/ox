# Feature request: Crowding

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

How full a train will be is shown as three figures with some of them filled in. `Rating` is an input with stars
and `MeterGroup` a bar with a legend; neither is a small word with a picture that fits in a table row.

## Who needs it

Journey planners and departure boards; also gyms, museums, offices with bookable desks.

## API

`<p-crowding>` here is `<ox-crowding>` (class `OxCrowding`, `optimus-ext/crowding`).

| Input | Type | Default | What |
|---|---|---|---|
| `level` | `1 \| 2 \| 3` | required | Quiet, busy, very busy |
| `hideLabel` | `boolean` | `false` | The figures alone; the word is still read aloud |

**Pass-through sections:** `host`, `root`, `figures`, `figure`, `label`.
**Tokens:** `oxcrowding.*`: `root`, `figure`, and a `color` for `quiet`, `busy` and `full`. Only the last one warns.
**Translation:** `oxCrowdingQuiet`, `oxCrowdingBusy`, `oxCrowdingFull`.

## Accessibility

- The figures are hidden and the word is text, visible or not, so it is read in its place in the row.
- The number of filled figures says the same as the colour.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- `demos/crowding.ts`; tests: `crowding.test.ts`.

## Open questions for the maintainers

1. Three levels are what operators publish. Is a free number of levels worth the extra input?
