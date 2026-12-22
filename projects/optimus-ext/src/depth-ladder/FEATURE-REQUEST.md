# Feature request: DepthLadder

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no way to show two sides of levels facing a gap. A `Table` shows rows, not a
cumulative total with a depth bar, a spread between two sides and a level you press. Every app
that shows a market, offers against requests, or the bids of an auction builds the same ladder by
hand.

## Who needs it

The sample apps of the template that this extension kit belongs to are a family of trading,
marketplace and auction apps:
- an order book next to a chart and a ticket (Markets): asks above, bids below, a click fills the price;
- offers against requests in a marketplace (supply above, demand below);
- the bids of an auction against the reserve.

## API

`<p-depth-ladder>` here is `<ox-depth-ladder>` (class `OxDepthLadder`, `optimus-ext/depth-ladder`).

| Input | Type | Default | What |
|---|---|---|---|
| `upper` | `{ value, size }[]` | `[]` | The side above the spread; the lowest value is nearest to it |
| `lower` | `{ value, size }[]` | `[]` | The side below; the highest value is nearest |
| `levels` | `number` | `8` | Levels shown per side |
| `selected` | `number \| null` | `null` | The pressed level's value |
| `upperSeverity`, `lowerSeverity` | Optimus severity | `'danger'`, `'success'` | The colour of a side's values and depth bars |
| `upperLabel`, `lowerLabel` | `string \| null` | translation | The side names in a row's spoken text (`Ask`, `Bid`) |
| `label`, `valueHeader`, `sizeHeader`, `totalHeader`, `emptyText` | `string \| null` | translation | Texts from the caller instead of the translation |
| `spreadNote` | `string \| null` | `null` | A small tag in the spread row (`Simulated`) |
| `rowLabel` | `(text) => string` | the translated template | A row's spoken text, built by the caller |
| `valueFormatter`, `sizeFormatter`, `ratioFormatter` | `(n) => string` | `Intl.NumberFormat` | How values, sizes and the spread ratio read |
| `locale` | `string` | the browser's | The default formatters' language |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Type | What |
|---|---|---|
| `onSelect` | `number` | A level was pressed: its value |

Levels without size are dropped. Totals run from the spread outwards; a depth bar's length is
the row's total over the deeper side's total, so both sides compare.

**Pass-through sections:** `host`, `root`, `table`, `header`, `row`, `valueCell`, `button`, `cell`, `spread`, `note`, `empty`.

**Classes:**
- `ox-depth-ladder` on the root;
- `-table`, `-header`, `-row` (plus `-row-selected` and the side's severity, `-danger`), `-value-cell`, `-button`, `-cell`, `-total`, `-spread`, `-note` and `-empty` on the parts.

**Tokens:** `oxdepthladder.*`, in `../theme/depth-ladder-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.minWidth`, `root.fontSize`
- `header.color`, `header.fontSize`, `cell.paddingX`, `cell.paddingY`, `total.color`
- `depth.opacity`, `row.hoverBackground`, `selected.background`, `selected.color`
- `spread.*`, `note.borderColor`, `empty.color`
- per colour scheme: `primary`, `secondary`, `success`, `warn`, `danger` (each `.color`)

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- A real `<table>` with `scope="col"` headers, named by `label`; the spread is a row of its own.
- Each level is a `<button>` with `aria-pressed` and a spoken text such as "Ask 101.85, size 380, total 380". A click anywhere on the row also selects, for the pointer; the keyboard uses the button.
- The depth bar is decoration: size and total are always printed as numbers.
- Colour is never the only signal: the side is in the spoken text and the position.
- Texts are keys of the translation. In `translation.aria`: `oxDepthLadderLabel`, `oxDepthLadderRow` (`{side}`, `{value}`, `{size}`, `{total}`), `oxDepthLadderUpper`, `oxDepthLadderLower`. Top level: `oxDepthLadderValue`, `oxDepthLadderSize`, `oxDepthLadderTotal`, `oxDepthLadderSpread` (`{spread}`, `{ratio}`), `oxDepthLadderNoSpread`, `oxDepthLadderEmpty`. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/order-book`.
- Unit tests in headless Chromium: `depth-ladder.test.ts`.

## Open questions for the maintainers

1. Are new display components welcome, and should this be an issue first, a discussion or an RFC?
2. The texts: the `Translation` type has no catch-all key, so they are read with a cast. Should
   they be added to the type (`depthLadderRow` in `Aria`, the visible ones top level)?
3. The name: `DepthLadder`, `DepthBook`, or `OrderBook` (narrower, but the best known)?
