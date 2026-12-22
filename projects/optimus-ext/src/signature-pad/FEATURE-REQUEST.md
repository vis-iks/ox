# Feature request: SignaturePad

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no way to capture a handwritten mark. Signing flows (a contract, a delivery, a
consent form) each draw their own canvas, usually with mouse and touch only, so someone who
cannot use a pointer has no way in.

## Who needs it

The template's sample apps use it in the signing flow of Papers (signature and initials). The
typed-name and upload alternatives are not part of this request: they are a `SelectButton`, an
`InputText` and a `FileUpload` around it.

## API

`<p-signature-pad>` here is `<ox-signature-pad>` (class `OxSignaturePad`,
`optimus-ext/signature-pad`). A form control like every Optimus input (`ngModel`,
`formControl`, `disabled` from `BaseEditableHolder`). The value is a PNG data URL in ink on a
transparent background, trimmed to the ink, or `null` while empty.

| Input | Type | Default | What |
|---|---|---|---|
| `compact` | `boolean` | `false` | A shorter surface (initials) |
| `ink` | `string` | the `ink.color` token | The ink of the PNG, any CSS colour (paper ink does not follow dark mode) |
| `penWidth` | `number` | `2.25` | In CSS pixels |
| `exportScale` | `number` | `2` | The PNG's size against the surface's |
| `label` | `string` | | What is drawn; starts the surface's spoken name |
| `hint` | `string` | `Draw here` | Shown while empty |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ originalEvent, value }` | A stroke was added, undone, or the pad cleared |

Methods: `undo()`, `clear()`; `strokes` is a readonly signal. A value written from outside cannot
be turned back into strokes: `null` clears the pad, an image is kept as the value until the next stroke.

`trimCanvas(canvas, margin)` is exported too (a canvas to a trimmed PNG).

**Pass-through sections:** `host`, `root`, `surface`, `canvas`, `line`, `x`, `hint`, `actions`, `undo`, `clear`.

**Classes:** `ox-signature-pad` on the root (`-compact`, `p-disabled`), `-surface`, `-canvas`, `-line`,
`-x`, `-hint`, `-actions`.

**Tokens:** `oxsignaturepad.*`, in `../theme/signature-pad-tokens.ts`: `root.gap`,
`surface.height|background|borderColor|borderRadius|focusRing.*`, `compact.height|maxWidth`,
`ink.color`, `line.color`, `hint.color|fontSize`, `actions.gap`. Semantic tokens only.

## Accessibility

- The surface is one tab stop. Enter or Space puts the pen down and lifts it; the arrow keys move it (Shift for larger steps) and draw while it is down; Backspace or Ctrl+Z undoes a stroke; Escape lifts the pen. A ring shows where the pen is.
- A polite status line says `Pen down`, `Pen up`, and the stroke count; undo and clear are buttons.
- The surface is named by `label` plus the keyboard instructions.
- Drawing is never the only way to sign: offer a typed name next to it (the template does).
- Strings: `oxSignaturePadHint`, `oxSignaturePadUndo`, `oxSignaturePadClear` (visible, top-level keys of `translation`); `oxSignaturePadSurface`, `oxSignaturePadPenDown`, `oxSignaturePadPenUp`, `oxSignaturePadStrokes` (`{count}`), `oxSignaturePadEmpty` (under `translation.aria`).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/signature-pad`.
- 8 unit tests in headless Chromium: `signature-pad.test.ts` (pointer, keyboard, undo and clear, forms, disabled, translation).

## Open questions for the maintainers

1. Should smoothing (Bezier curves between points) and a pressure-sensitive width be options?
2. Should a PNG or an SVG path list be the value, or an `outputFormat` input?
