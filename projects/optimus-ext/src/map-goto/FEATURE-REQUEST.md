# Feature request: MapGoto

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Optimus has no map;
this is the "go to" field a map needs, built from `InputText` and `Button`.

## The gap

Every map ends up with a coordinate box that takes `52.37, 4.89` and nothing else, and says nothing
when it fails. People paste degrees-minutes-seconds, put longitude first, use a decimal comma, or type
a place name; the map then does nothing, or goes to the wrong ocean, or puts the place under the panel.

## Who needs it

Any map for professionals (surveying, logistics, utilities, emergency services) that gets positions
from emails, reports and radios in whatever format they were written.

## API

`<ox-map-goto>` (class `OxMapGoto`, `optimus-ext/map-goto`), inside `ox-map`, or with `[map]`.

| Input | Type | Default | What |
|---|---|---|---|
| `places` | `GotoPlace[]` | `[]` | Places to find by name: `{id, label, detail?, target}`; suggestions as you type |
| `target` | `GotoTarget \| null` | `null` | Set by your page: a point (`{position, zoom?}`), an area (`{box}`) or a saved view (`{view}`); the map moves there when it changes |
| `text` | `string` | `''` | Two-way: what is typed |
| `order` | `'lat-lon' \| 'lon-lat'` | `'lat-lon'` | Which comes first when the numbers do not say |
| `pointZoom`, `maxZoom` | `number` | `15`, `17` | The zoom a point goes to, and the deepest an area is fitted to |
| `inset` | `MapInset` | none | Pixels covered by panels; the target goes in the middle of the rest |
| `placeTemplate` | `TemplateRef` | `null` | The slot below, as an input for a wrapper |

| Output | Payload | When |
|---|---|---|
| `onGo` | `MapGo` (`kind`, `target`, `position?`, `place?`, `text`) | The map was sent somewhere by typing or choosing (not by `target`) |
| `onInvalid` | `GotoProblem` | The text is not somewhere to go |

**Templates:** `oxMapGotoPlace` (a `GotoPlaceView`: `place`, `active`).
**Pure, exported:** `resolveGoto(text, places, order, pointZoom)`, `matchPlaces`, `frameOfTarget`, `plain`; in
`geo` `parseCoordinates(text, order)`.
**Pass-through sections:** `host`, `root`, `field`, `icon`, `input`, `button`, `list`, `option`, `detail`, `message`.
**Tokens:** `oxmapgoto.*`: `root`, `field`, `button`, `list`, `option`, `message`.
**Translation:** `oxMapGotoPlaceholder`, the reasons `oxMapGotoEmpty|Format|Axes|Minutes|Latitude|Longitude|NoPlace`, `oxMapGotoAssumedLatLon|LonLat`, and under `aria` `oxMapGotoLabel|Go|Places`.

What it reads: decimal (`52.37, 4.89`, `52,37 4,89`), degrees-minutes-seconds with marks (`52°22′12″N 4°53′E`),
letters before or after, signs, separators `,` `;` `/` or space. A number above 90 can only be longitude,
which settles the order; otherwise `order` is used, and after the go the field says "Read as latitude,
longitude" so a wrong guess is seen.

## Accessibility

- A combobox with `aria-expanded`, `aria-controls`, `aria-activedescendant`, `aria-autocomplete="list"` and a listbox of options with `aria-selected`; Arrow keys move, Enter chooses, Escape closes the list.
- The reason a text was refused is a visible sentence in a `status` region, tied to the field with `aria-describedby`, and the field is `aria-invalid`: not colour alone.
- The button has a name ("Go"); Enter in the field does the same.
- The camera move is the map's own, so `prefers-reduced-motion` is respected.

## Presets

Aura, Lara, Nora and Material, light and dark: tokens only from semantic and primitive ones.

## Demo

- Unit tests in headless Chromium: `map-goto.test.ts`; the parser is tested without a map in `geo/coordinates.test.ts`.

## Open questions for the maintainers

1. Should place search by a server (geocoding) be an `onSearch` input in the field, or stay outside it?
2. Is the parser worth a home in a shared `@openng` geo package?
