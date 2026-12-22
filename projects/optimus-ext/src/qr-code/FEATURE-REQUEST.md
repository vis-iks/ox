# Feature request: QR code

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

There is no QR code in Optimus UI. Showing a link for a phone to scan (an invite, a published
page, a pairing code) takes a third-party library and a canvas. This one is a dependency-free
encoder (ISO/IEC 18004, model 2, byte mode, levels L and M, versions 1-40) drawn as one SVG path:
no library, no canvas, no request.

## Who needs it

The sample apps of the template that this extension kit belongs to use it to share a published
canvas link, and in the Widget Lab.

## API

`<p-qr-code>` here is `<ox-qr-code>` (class `OxQrCode`, `optimus-ext/qr-code`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `string` | required | What the code holds; nothing is drawn while it is empty or too long |
| `label` | `string` | required | The accessible name |
| `level` | `'L' \| 'M'` | `'M'` | Error correction: 15 % or 7 % (a smaller code) |
| `size` | `string \| null` | the `root.width` token | The width, a CSS length; the code stays square |
| `quietZone` | `number` | `4` | The light border around the modules, in modules |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

`encodeQr(text, level)` is exported too and returns the matrix of modules, for another renderer.

**Pass-through sections:** `host`, `root`, `svg`, `light`, `dark`.

**Classes:** `ox-qr-code` on the root; `-svg`, `-light` and `-dark` on the parts.

**Tokens:** `oxqrcode.*`, in `../theme/qr-code-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.width`
- `modules.color`, `background.color`
- `border.width`, `border.color`, `border.radius`

They point at semantic and primitive tokens only. The colours are the same in both colour schemes:
the code is always dark on light, because phone cameras read light-on-dark codes badly.

## Accessibility

- The SVG is `role="img"` named by the required `label`. It isn't focusable and has no interaction.
- It has no texts of its own, so nothing to put in `translation.aria`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/qr-code`.
- Unit tests in headless Chromium: `qr-code.test.ts`, including the encoder.

## Open questions for the maintainers

1. Are new display components welcome, and should this be an issue first, a discussion or an RFC?
2. Is a QR encoder acceptable inside Optimus, or should it take one as a dependency?
3. The name: `QrCode` (`p-qr-code`).
