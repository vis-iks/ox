# Feature request: MapHints

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Optimus has no map;
this is the way a map says why it shows nothing, built from `Button`.

## The gap

A map layer that has nothing to show at this zoom, or has failed, has to say so on the map itself: a
toast leaves, a banner above the map moves the layout, and `Message` is a block with no notion of
"several, from different parts of the page, in a stable order". Each page builds chips with an icon, a
tone, an optional button, and forgets that a screen reader hears nothing when they appear.

## Who needs it

Any map with layers that depend on zoom or on a server: places, vehicles, traffic.

## API

`<ox-map-hints>` (class `OxMapHints`, `optimus-ext/map-hints`).

| Input | Type | Default | What |
|---|---|---|---|
| `hints` | `MapHint[]` | `[]` | `{ id, text, tone?, action?, minZoom?, zoomIn? }`; one per `id` (the source), stacked in order of `id` |
| `map` | `MapController \| null` | the surrounding `ox-map` | Whose zoom decides the hints with a `minZoom` |
| `hintTemplate` | `TemplateRef` | `null` | The slot below, as an input for a wrapper |

| Output | Payload | When |
|---|---|---|
| `onAction` | `{ hint, action }` | A hint's button was pressed: `action` is the id of its `action`, or `zoom` for the built-in "Zoom in" |

A hint with `minZoom` shows only while the map is zoomed out below it; with `zoomIn` it has a "Zoom in"
button that moves the map to `minZoom`. The text is already translated.

**Templates:** `oxMapHint` with a `MapHintView` (`hint`, `tone`, `icon`, `actionLabel`).
**Pure, exported:** `stackHints`, `visibleHints`, `hintIcon`; `MapHintSources` (a signal holder: each part of a page sets its own hint, or `null`).
**Pass-through sections:** `host`, `root`, `hint`, `icon`, `text`, `action`.
**Tokens:** `oxmaphints.*`: `root`, `hint`, `info`, `warn` (with a colour per scheme).
**Translation:** `oxMapHintsZoomIn`, and under `aria` `oxMapHintsLabel|Warning`.

## Accessibility

- The list is `role="status"` with `aria-live="polite"` and a name: a hint appearing is announced without moving focus.
- A warning is also said in a word ("Warning: ..."), not only by colour and icon.
- Buttons are real buttons; the stack keeps its order while the viewer zooms, so it does not jump under the pointer.

## Presets

Aura, Lara, Nora and Material, light and dark; the warning tone has its own colour per scheme.

## Demo

- Unit tests in headless Chromium: `map-hints.test.ts`.

## Open questions for the maintainers

1. Should this be a `Message` mode (`stack`, `source`) rather than a component?
2. Does the `minZoom` rule belong in the component, or in whoever supplies the hints?
