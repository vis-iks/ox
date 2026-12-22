# Feature request: PanZoomMinimap

See `../pan-zoom/FEATURE-REQUEST.md`: the overview is a part of the pan and zoom surface, an entry of its own.

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no surface the viewer pans and zooms. `ImageCropper`-style zoom, `Galleria` and the
charts each carry their own wheel and drag code, and a diagram, a graph, a floor plan or a big
image has nowhere to turn to. The pieces are always the same: drag the background to pan, the
wheel to zoom about the pointer, a pinch with two fingers, `+` `-` `0` `F` and the arrow keys, a
small toolbar, and an overview with the visible area framed. Written again in each place, the keys
and the touch behaviour are the first things left out.

## Who needs it

The template's force graph and node editor (both on it), the DAG and network graph (through the
same state), any diagram, map-like picture or canvas.

## API

`<p-pan-zoom>` here is `<ox-pan-zoom>` (class `OxPanZoom`, `optimus-ext/pan-zoom`); the
overview is `<ox-pan-zoom-minimap>` (`optimus-ext/pan-zoom-minimap`), an entry of its own so
a surface without it does not carry it.

| Input | Type | Default | What |
|---|---|---|---|
| `panZoom` | `PanZoomController \| null` | its own | The state to drive the surface with; a host that draws its own world (an SVG) gives its own |
| `minZoom`, `maxZoom` | `number` | `0.2`, `3` | The scale range |
| `readableZoom` | `number` | `0.6` | The smallest scale the automatic fit goes to |
| `controls` | `boolean` | `true` | The toolbar |
| `wheelZoom` | `boolean` | `true` | The wheel zooms about the pointer |
| `focusable` | `boolean` | `false` | A tab stop; the arrow keys then pan |
| `panIgnore` | `string` | `''` | CSS selector of what a press must leave alone (a node the host drags) |
| `ariaLabel` | `string \| null` | `null` | The surface's name |

**Outputs:** `onViewChange` (the `Viewport`), `onSurfaceClick` (a press and release on the background).
**Templates:** `oxPanZoomControls` (the toolbar, given the controller, the percentage and the button
names) and `oxPanZoomOverview` (what sits above the toolbar), also as `controlsTemplate` and
`overviewTemplate`; `ox-pan-zoom-minimap` can also be projected inside.
**Minimap:** `items` (rectangles in world coordinates, a colour each), `panZoom` (outside the
surface). It adds a button to the toolbar that hides it.
**Pure, exported:** `zoomAt`, `zoomCentered`, `panBy`, `panByKey`, `pinchView`, `fitBounds`,
`centerOn`, `revealBounds`, `visibleWorld`, `boundsOf`, `wheelFactor`, `minimapWorld`,
`minimapPoint`, and `PanZoomController`, the state with its pointer, wheel, pinch and key handling.
**Pass-through sections:** `host`, `root`, `world`, `dock`, `toolbar`, `button`, `zoom`; the minimap:
`host`, `root`, `item`, `frame`, `toggle`.
**Tokens:** `oxpanzoom.*` (`root`, `dock`, `card`, `button`, `zoom`, `focusRing`) and
`oxpanzoomminimap.*` (`root`, `item`, `frame`).
**Translation (all under `aria`):** `oxPanZoomLabel|ZoomIn|ZoomOut|Fit|Reset`,
`oxPanZoomMinimapLabel` (`{count}`), `oxPanZoomMinimapShow|Hide`.

## Accessibility

- The toolbar is a `role="toolbar"` with a name; each button has a name and a tooltip with its key.
- The zoom percentage is a polite live region.
- `+` `-` `0` `F` work from anything focused inside the surface (not a field, which keeps its keys);
  with `focusable` the surface is a tab stop and the arrow keys pan.
- The minimap is pointer only (`role="img"` with a name); the toolbar and keys are the keyboard path.
- The wheel can be switched off so the page still scrolls.
- Touch: `touch-action: none` on the surface, a pinch zooms and pans together.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/force-graph` and `/widgets/components/node-editor`.
- Unit tests in headless Chromium: `pan-zoom.test.ts`, `pan-zoom-minimap.test.ts`.

## Open questions for the maintainers

1. A component with a world layer (as here), or a directive on any element that publishes the view?
2. Should the minimap be part of the same entry, as a `p-pan-zoom-minimap` sibling?
