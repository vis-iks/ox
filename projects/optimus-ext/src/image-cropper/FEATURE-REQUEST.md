# Feature request: ImageCropper

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `FileUpload` and `Image` but nothing to choose which part of a picture to keep. A
profile picture, a banner or a thumbnail needs a window you drag over the picture, a zoom (wheel,
slider, keys), and the chosen rectangle handed back so the app can draw it on a canvas. Every
avatar upload builds the same pointer handling by hand, and most forget the keyboard.

## Who needs it

The template's profile and story editors (a round portrait), a cover or banner picker (a wide
rectangle), any form that stores a small image.

## API

`<p-image-cropper>` here is `<ox-image-cropper>` (class `OxImageCropper`, `optimus-ext/image-cropper`).

| Input | Type | Default | What |
|---|---|---|---|
| `src` | `string \| null` | `null` | The picture's URL (object URL or `data:`) |
| `image` | `HTMLImageElement \| null` | `null` | The same picture, decoded: its size sets the window; a new one starts over |
| `shape` | `'circle' \| 'rect'` | `'circle'` | A circle dims the picture around it; a rectangle is the window itself |
| `aspect` | `number` | `1` | The window's width over height (a circle is always 1) |
| `viewSize` | `number` | `224` | The window's longer side, CSS px |
| `maxZoom` | `number` | `6` | 1 shows the largest window that fits the picture |
| `zoom` | `number` (two-way) | `1` | The zoom |
| `label`, `zoomLabel` | `string \| null` | translation | The window's and the slider's names |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output / member | Type | What |
|---|---|---|
| `onChange` | `{ x, y, width, height }` | The window moved or zoomed |
| `rect()` | signal of the same | The window in the picture's own pixels, for `drawImage` |

Also exported, pure: `imageCropRect(width, height, zoom, centre, aspect?, maxZoom?)` and
`imageCropCentre(rect)`. The window never leaves the picture, so it is always full. Encoding the
result (canvas, size budget) is the app's: `rect()` is all it needs.

**Pass-through sections:** `host`, `root`, `view`, `image`, `mask`, `zoom`, `slider`.

**Classes:** `ox-image-cropper` (with `-circle`) on the root, `-view`, `-image`, `-mask`, `-zoom`, `-slider`.

**Tokens:** `oximagecropper.*`, in `../theme/image-cropper-tokens.ts`: `root.gap`, `view.background`, `view.borderRadius`, `view.focusRing.color`, `mask.*`, `zoom.*`. Semantic tokens only, so Aura, Lara, Nora and Material fit, light and dark.

## Accessibility

- The window is a focusable `role="group"` with a name that says how to use it. Arrow keys pan, `+` and `-` zoom; the wheel and a drag work for the pointer, with `touch-action: none`.
- Zoom is also a labelled `p-slider`, a second keyboard and screen reader path.
- The dimmed outside is decoration (`aria-hidden`). Nothing animates, so `prefers-reduced-motion` has nothing to turn off.
- Texts are keys of `translation.aria`: `oxImageCropperLabel`, `oxImageCropperZoom`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/portrait-cropper`.
- Unit tests in headless Chromium: `image-cropper.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. Should the component also draw the result (an `toBlob`/`toDataURL` helper), or stay a rect source as here?
3. The texts: the `Translation` type has no catch-all key, so they are read with a cast.
