# Feature request: Panorama viewer

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no viewer for 360° pictures. `Image` shows a flat picture (with preview and zoom);
a street-level photo needs to be looked around in. This one draws an equirectangular panorama
with a single WebGL fragment shader: no three.js, no other library.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on 2 pages:
- the Atlas explorer's street-level pictures (Panoramax);
- the tour walk page's picture of a stop.

## API

`<p-panorama-viewer>` here is `<ox-panorama-viewer>` (class `OxPanoramaViewer`, `optimus-ext/panorama-viewer`).

| Input | Type | Default | What |
|---|---|---|---|
| `src` | `string \| null` | required | The image (object URL or same-origin path); `null` while it loads |
| `alt` | `string` | required | What the picture shows; the start of the spoken label |
| `panorama` | `boolean` | `true` | A 360° picture; a flat photo is shown whole |
| `azimuth` | `number` | `0` | Compass direction of the image's centre, degrees |
| `heading` | `number \| null` | `null` | Where to start looking, degrees from north; the image's centre when `null` |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Type | What |
|---|---|---|
| `headingChange` | `number` | Where the viewer looks (degrees from north) as they turn, e.g. for a view cone on a map |

Look around by dragging, with the arrow keys (Shift for bigger steps), and zoom with the wheel or
`+` / `-`. Pitch is limited to ±85°, the field of view to 30–100°. Where WebGL is missing, or
`panorama` is false, the picture is shown flat in an `<img>`.

**Pass-through sections:** `host`, `root`, `canvas`, `image`, `compass`.

**Classes:**
- `ox-panorama-viewer` on the root, plus `ox-panorama-viewer-flat` while it shows a flat picture;
- `-canvas`, `-image` and `-compass` on the parts.

**Tokens:** `oxpanoramaviewer.*`, in `../theme/panorama-viewer-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.minHeight`, `root.borderRadius`
- `compass.offset`, `compass.padding`, `compass.borderRadius`, `compass.fontSize`
- per colour scheme: `root.background`, `compass.background`, `compass.color`

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- The canvas is focusable (`tabindex="0"`), `role="img"`, labelled "{alt} — {hint}" and has the hint as its `title`.
- It works from the keyboard alone: arrows look around, `+` / `-` zoom. Handled keys don't bubble.
- The compass badge is `aria-hidden`; the heading is reported through `headingChange`.
- The hint is a key of `translation.aria`: `oxPanoramaViewerHint`. It updates when `setTranslation` is called.
- The focus ring uses Optimus's `focus.ring.*` tokens.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/panorama-viewer`.
- Unit tests in headless Chromium: `panorama-viewer.test.ts`. The drawing itself needs a GPU, so
  the tests use a stand-in WebGL context and cover the semantics, keyboard, outputs, strings,
  classes, `pt` and the fallback where WebGL is missing.

## Open questions for the maintainers

1. Are new display components welcome, and should this be an issue first, a discussion or an RFC?
2. The aria text: the `Translation` type has no catch-all key, so it is read with a cast.
   Should it be added to `Aria` (as `panoramaViewerHint`)?
3. Should this be a mode of `Image` (`<p-image [panorama]="true">`) instead of a component?
