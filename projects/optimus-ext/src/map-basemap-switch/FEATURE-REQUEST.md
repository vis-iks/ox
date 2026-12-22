# Feature request: MapBasemapSwitch

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Optimus has no map;
this is the control a map with more than one background needs, built from `Popover` and `Tooltip`.

## The gap

Every map viewer has a way to swap the background: a thumbnail of the other basemap in a corner, or
a list of them. `SelectButton` and `Select` choose a value but draw no picture, and neither knows that
the value is a style URL, a tile server or a style object. A page builds the thumbnail button, the
"go back to the one before" rule and the panel each time.

## Who needs it

A map with a street and a satellite view, a dark style for night, or a handful of historic layers.

## API

`<ox-map-basemap-switch>` (class `OxMapBasemapSwitch`, `optimus-ext/map-basemap-switch`).

| Input | Type | Default | What |
|---|---|---|---|
| `options` | `{ value, label, basemap?, thumbnail?, toned? }[]` | `[]` | `basemap` is a style URL, one or more tile URLs, or a style object; fewer than two options draws nothing |
| `value` | `string \| null` | `null` | The chosen basemap; two-way |
| `layout` | `'auto' \| 'toggle' \| 'menu' \| 'panel'` | `'auto'` | A toggle for two, a panel (grid of thumbnails) for more; `menu` is a list |
| `thumbTemplate` | `TemplateRef` | `null` | The slot below, as an input for a wrapper |

| Output | Payload | When |
|---|---|---|
| `onChange` | the chosen option | A press chose a basemap (carries its `basemap`) |

A toggle swaps to the basemap used before, else the first other one. An option without a `thumbnail`
draws one of its own tiles when its basemap is tiles (the tile of the map's centre, when inside
`ox-map`), and a plain swatch otherwise; `toned` greys a street-map thumbnail so the switch does not shout.

**Templates:** `oxMapBasemapThumb` with a `MapBasemapView` (`option`, `thumbnail`, `current`).
**Pure, exported:** `resolveLayout`, `nextOption`, `basemapOf`, `tileThumbnail`.
**Pass-through sections:** `host`, `root`, `button`, `thumb`, `label`, `panel`, `option`.
**Tokens:** `oxmapbasemapswitch.*`: `button`, `thumb` (with a toned filter per colour scheme), `label`, `panel`, `option`.
**Translation:** `oxMapBasemapSwitchSwitchHint`, and under `aria` `oxMapBasemapSwitchSwitchTo|Trigger|Label`.

## Accessibility

- The toggle is a button named "Basemap: switch to Aerial"; the opener says which basemap is current.
- The panel is a `Popover` (focus moves in, Esc closes and returns focus); each basemap is a button with `aria-pressed`.
- The thumbnail is decoration: the name is always in words.

## Presets

Aura, Lara, Nora and Material, light and dark; the toned filter changes with the colour scheme.

## Demo

- Unit tests in headless Chromium: `map-basemap-switch.test.ts`.

## Open questions for the maintainers

1. Should the panel be a `Popover` or reuse `Listbox` with an item template?
2. Is the "other basemap" toggle common enough to be a mode of `ToggleButton`?
