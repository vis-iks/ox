# Feature request: DeparturesBoard

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A departures board can be made with `Table`, but not one that works in a side pane: a table does not turn its
rows into two lines by its own width. The delay, the changed platform and the cancelled ride are drawn by hand each time.

## Who needs it

Station and stop pages, screens in lobbies and offices, a map's panel about a stop.

## API

`<p-departures-board>` here is `<ox-departures-board>` (class `OxDeparturesBoard`, `optimus-ext/departures-board`).

| Input | Type | Default | What |
|---|---|---|---|
| `departures` | `Departure[]` | `[]` | `id`, `time`, `mode`, `destination`, and `line`, `color`, `textColor`, `platform`, `plannedPlatform`, `cancelled`, `note`, `crowding`, `href`, `data` |
| `selectable` | `boolean` | `false` | Every row is a button |
| `ariaLabel` | `string \| null` | `null` | The board's name |

**Outputs:** `onSelect` (`{ originalEvent, departure }`).
**Templates:** `oxDeparturesBoardNote` (what comes after the destination), also `noteTemplate`.
**Pass-through sections:** `host`, `root`, `table`, `head`, `heading`, `row`, `cell`, `name`, `off`, `note`, `empty`.
**Tokens:** `oxdeparturesboard.*`, with the cells, rows and headings of DataTable.
**Translation:** `oxDeparturesBoardTime`, `oxDeparturesBoardLine`, `oxDeparturesBoardDestination`,
`oxDeparturesBoardPlatform`, `oxDeparturesBoardCancelled`, `oxDeparturesBoardEmpty`; under `aria`: `oxDeparturesBoardLabel`.

## Accessibility

- `table`, `row`, `columnheader` and `cell` roles. In a narrow place the headings are not drawn.
- The button or link of a row is its destination, and covers the row for the pointer; its focus ring is around the row.
- "Cancelled" is a word, delays and changed platforms are read in full (`transit-line`).

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- `demos/departures-board.ts`; tests: `departures-board.test.ts`.

## Open questions for the maintainers

1. Could `Table` get a layout that stacks by container width, so that this becomes a set of cell templates?
