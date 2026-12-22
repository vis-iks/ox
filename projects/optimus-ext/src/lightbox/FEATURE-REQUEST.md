# Feature request: Lightbox

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Galleria`'s full screen shows a picture large but has no swipe-down to close, no zoom (wheel,
pinch, double click, 1:1, pan), no instant open (the small thumbnail at once, the full picture
fading in over it), no idle-fading chrome and no slideshow with a chosen interval. Its media and
caption are not slots a page can fill with an edited picture, a video player or its own metadata.
Every photo or document viewer writes the gestures, the zoom maths and the focus return again.

## Who needs it

The template's photo viewer and asset preview (`app-lightbox`, used by the photos and assets
pages); any gallery, document or image-review screen.

## API

`<p-lightbox>` here is `<ox-lightbox>` (class `OxLightbox`, `optimus-ext/lightbox`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `LightboxItem[]` | `[]` | `{ id, title, width, height, src?, thumb?, alt?, caption?, details?, playable?, preload?, data? }` |
| `index` | `number` | `0` | Two-way |
| `open` | `boolean` | `false` | Two-way |
| `infoOpen` | `boolean` | `true` | Two-way |
| `slideshow` | `boolean` | `false` | Two-way; stops when closed |
| `interval` | `number` | `5` | Seconds, two-way |
| `intervals` | `number[]` | `[3, 5, 10]` | What the interval button steps through |
| `maxZoom` | `number` | `8` | A multiple of the fit |
| `phoneQuery` | `string` | `(max-width: 47.99rem)` | Phone layout: edge to edge, actions at the bottom, info as a sheet |
| `darkClass` | `string \| null` | `null` | A class added to the viewer to darken Optimus controls inside it |

**Output:** `onClose`. **Methods:** `close()`, `advance()`, `go(by)`, `resetZoom()`.
**Templates:** `oxLightboxMedia` (inside the frame; context `LightboxMediaView`: `item`, `index`,
`loaded`, `markLoaded`), `oxLightboxPlayer` (for a `playable` item, in place of the picture),
`oxLightboxInfo` (the panel's content) and `oxLightboxActions` (the bar's end); also as the inputs
`mediaTemplate`, `playerTemplate`, `infoTemplate` and `actionsTemplate`.
**Pure, exported:** `clampZoom`, `zoomPercent`, `nativeZoom`, `pinchZoom`, `swipeOffset`,
`swipeFade`, `swipeOutcome`, `lightboxKey`, `advanceTo`, `nextInterval`.
**Pass-through sections:** `host`, `root`, `bar`, `button`, `title`, `counter`, `zoom`, `spacer`,
`actions`, `body`, `player`, `stage`, `frame`, `pictures`, `photo`, `nav`, `panel`, `info`,
`caption`, `keys`. **Tokens:** `oxlightbox.*` (`root`, `bar`, `title`, `muted`, `button`, `stage`,
`panel`). **Translation:** `aria.oxLightbox{Label,Close,Previous,Next,ZoomIn,ZoomOut,Details,
Slideshow,StopSlideshow,Interval,ToggleInfo}` and `oxLightbox{Position,Zoom,Seconds,Keys}`.

## Accessibility

- `role="dialog"`, `aria-modal`, named for the item; focus is trapped, moves in on open and returns
  to the element that had it on close.
- Everything a gesture does has a key (arrows, Home, End, + - 0 1, P, I, Escape) and a labelled
  button; the zoom percentage is a live region. Keys the viewer does not use go on to the page.
- The slideshow stops on Escape before the viewer closes; `prefers-reduced-motion` removes the
  transitions.

## Presets

Aura, Lara, Nora and Material, light and dark: the viewer is dark in all of them, from the token
set above.

## Demo

- The template's Widget Lab: `/widgets/components/lightbox`.
- Unit tests in headless Chromium: `lightbox.test.ts`.

## Open questions for the maintainers

- Should this extend `Galleria`'s full screen (a `zoomable` mode) rather than be its own component?
- Is the pointer-gesture code worth sharing with `Image`'s preview, which zooms but cannot swipe?
