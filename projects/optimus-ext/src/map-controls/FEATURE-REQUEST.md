# Feature request: MapControls, MapScale, MapCoordinates

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Optimus has no map;
these are the controls a map needs, built from `Button` and `Tooltip`, and they work with any map
that gives them a `MapController` (`optimus-ext/geo`), not only `ox-map`.

## The gap

Every map library ships its own zoom buttons, compass and scale, in its own look and its own words,
none of which follow the theme, the dark mode or the language of the app. A page that wants a
"my location" button or full screen builds them again, with the same three bugs: the compass that does
not turn, a location request that fires on load, and a full screen that takes the map without its
overlays.

## Who needs it

Any page with a map: a store locator, a fleet view, a trail map.

## API

`<ox-map-controls>`:

| Input | Type | Default | What |
|---|---|---|---|
| `map` | `MapController \| null` | the surrounding `ox-map` | A map to control from outside `ox-map` |
| `zoom`, `compass`, `fit`, `locate`, `fullscreen` | `boolean` | `true` | Each button can go. Fit shows only when the map has data to frame; locate and full screen only when the browser has them |
| `locateZoom` | `number` | `15` | The zoom "my location" goes to, at least |
| `fullscreenTarget` | `HTMLElement \| null` | closest `[data-map-frame]` | What goes full screen |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Stacked in a corner, or in a bar |
| `iconTemplate`, `extraTemplate` | `TemplateRef` | `null` | The slots below, as inputs for a wrapper |

| Output | Payload | When |
|---|---|---|
| `onLocate` | `DeviceFix` | "My location" moved the map there |
| `onLocateError` | `'denied' \| 'unavailable' \| 'timeout' \| 'unsupported'` | It did not work; the button says why in its tooltip |
| `onFullscreenChange` | `boolean` | The map went full screen or came back |

`<ox-map-scale>`: `map`, `maxWidth` (96 px), `units` (`'metric'` default, `'imperial'`, `'both'`).
`<ox-map-coordinates>`: `map`, `format` (`'decimal'`, `'dms'` or `(position, camera) => string`),
`decimals` (5), `showZoom` (`true`), `textTemplate`.

**Templates:** `oxMapControlsIcon` (a `MapControlView`: `key`, `label`, `icon`, `busy`, `failed`, `turn`),
`oxMapControlsExtra` (the map, a group of your own buttons), `oxMapCoordinatesText` (a `MapReadout`).
**Pure, exported:** `scaleBars`, `scaleLabel`, `coordinateText`, `bearingDegrees`, `locateZoom`; in `geo`
`scaleBarImperial`, `locateDevice`, `watchDevice`.
**Pass-through sections:** `host`, `root`, `group`, `button`, `icon` (controls); `host`, `root`, `bar`,
`rule`, `label` (scale); `host`, `root`, `text` (coordinates).
**Tokens:** `oxmapcontrols.*`: `root`, `card`, `button`, `failed`, `scale`.
**Translation:** `oxMapControls…` (button names and groups under `aria`, tooltips at the top),
`aria.oxMapScaleLabel`, `aria.oxMapCoordinatesPointer|Centre`.

## Accessibility

- Each group has a name and each button an accessible name; the compass says the bearing in its tooltip.
- "My location" asks the browser only when pressed, never on load, and says in words why it failed
  (blocked, not available, too slow, not supported) instead of failing silently.
- Every button is a real button with a visible focus ring; the compass icon turns with the map but its name stays "Reset north".
- The scale is an image with the distances as its name; the readout is a `status` that does not announce every pointer move (`aria-live="off"`).
- The compass stops turning smoothly with `prefers-reduced-motion`; moves made by the buttons are instant then.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above (the card is the overlay's surface and shadow).

## Demo

- Unit tests in headless Chromium: `map-controls.test.ts`.

## Open questions for the maintainers

1. One entry for three parts, or `Button`-like families (`MapControls`, `MapScale`) as separate packages?
2. Should the map interface (`MapController`) be an Optimus contract, so a map library adapter can be shipped by anyone?
