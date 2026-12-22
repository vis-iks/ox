# Feature request: HexView

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Looking at raw bytes (a payload, a file header, a token) needs three columns that move together:
the offset, the bytes in hex and the same bytes as text, with one selection that shows in both and a
copy of it as hex. No Optimus component does this; a `<pre>` has no selection by byte and a `Table`
with a cell per byte is not a grid a screen reader can follow.

## Who needs it

The template's Widget Lab through `app-hex-view` (a raw payload with a text and JSON view);
any debugging or support screen that shows a binary value: a log entry's body, a token, a file header.

## API

`<p-hex-view>` here is `<ox-hex-view>` (class `OxHexView`, `optimus-ext/hex-view`).

| Input | Type | Default | What |
|---|---|---|---|
| `data` | `string \| Uint8Array` | empty | A string is shown as its UTF-8 bytes |
| `bytesPerRow` | `number \| null` | `null` | 16, or 8 below `narrowBelow` |
| `limit` | `number` | `4096` | Bytes drawn; a note says how many were left out |
| `narrowBelow` | `number` | `520` | Width in pixels |
| `selection` | `{ anchor, cursor } \| null` | `null` | Two-way |
| `showSize` | `boolean` | `true` | "12 bytes" above the dump |
| `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onCopy` (`{ text, copied }`).
**Templates:** `oxHexByte` (the text of a byte: `HexByteView` with `byte`, `offset`, `hex`, `char`,
`selected`) and `oxHexOffset` (a row's offset and its hex form); also as the inputs `byteTemplate`
and `offsetTemplate`, for a wrapper.
**Pure, exported:** `toBytes`, `hexRows`, `hexByte`, `hexOffset`, `asciiChar`, `selectionRange`,
`hexText`, `moveCursor`.
**Pass-through sections:** `host`, `root`, `size`, `grid`, `head`, `row`, `offset`, `bytes`, `byte`,
`ascii`, `char`, `note`, `selection`, `hint`, `copy`.
**Tokens:** `oxhexview.*`: surface, `maxHeight`, `head`, `offset`, `nonPrintable`, `selected`, `cursor`, `status`.
**Translation:** `oxHexViewHeadOffset|HeadHex|HeadAscii|Size|Empty|Truncated|Selection|Hint|Copied|CopyFailed`
and `aria.oxHexViewLabel|Copy|Byte`.

## Accessibility

- A read-only multi-selectable `grid`, one tab stop, with `aria-activedescendant` on the byte under the cursor; that byte is named "Offset 0000001A: 6C, l".
- Arrows move by byte and row, Home and End to the row's ends (with Ctrl to the dump's), Shift extends, Escape clears.
- The selection and the copy result are a live status; the ASCII column is hidden from assistive technology (it repeats the bytes).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/hex-view`.
- Unit tests in headless Chromium: `hex-view.test.ts`.

## Open questions for the maintainers

1. A component of its own, or an `Editor`/`Textarea` mode?
2. Should a very large input be virtualized (the way `ox-log-viewer` is) instead of truncated at `limit`?
