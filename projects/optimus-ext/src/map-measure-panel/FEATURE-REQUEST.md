# Feature request: MapMeasurePanel

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A measurement on a canvas is not enough: the numbers must be readable in the page, each leg must be
checkable, a wrong point must be removable without hitting it on the map. This is the optional list
that goes with `ox-map-measure`, kept in an entry of its own so an app that draws its own panel
does not download it.

## Who needs it

Any app that uses `ox-map-measure`, in a side panel or under the map.

## API

`<p-map-measure-panel>` here is `<ox-map-measure-panel>` (class `OxMapMeasurePanel`,
`optimus-ext/map-measure-panel`).

| Input | Type | Default | What |
|---|---|---|---|
| `measure` | `MeasureControl \| null` | `null` | `ox-map-measure` (a template variable), or anything with its shape; without it the panel only shows `value` |
| `value`, `line` | `MeasureValue`, `[lng, lat][] \| null` | empty, `null` | What to show when there is no `measure` |
| `locale` | `string` | browser | Language of the lengths and areas |

It shows Line or Area, the numbered points with the length of the leg to each (pointing at a row
highlights its leg on the map, × removes the point), the total (an area with its perimeter), undo,
redo, clear, and a hint of what to do next.
**Pass-through sections:** `host`, `root`, `kind`, `points`, `row`, `number`, `text`, `length`,
`remove`, `hint`, `totals`, `total`, `actions`, `button`.
**Tokens:** `oxmapmeasurepanel.*`: `root`, `row`, `number`, `hint`, `totals`.
**Translation:** `oxMapMeasurePanelLine|Area|Start|Length|Perimeter|Size|HintLine|HintArea|HintMoreLine|HintMoreArea|HintGoing|HintFinished`
and `aria.oxMapMeasurePanelKind|Points|Undo|Redo|Clear|Remove`.

## Accessibility

- The points are an ordered list with a name; every button has an accessible name, and × names its
  point (`Remove point 2`).
- The kind is a select button with a name; the hint is plain text, not a toast.
- Pointing at a row also highlights the leg on the map; nothing depends on it.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/map-measure-panel.ts`; unit tests in headless Chromium: `map-measure-panel.test.ts`.

## Open questions for the maintainers

1. Should the panel be a slot-less part like this, or should `ox-map-measure` take it as a template?
