# Feature request: SelectionBar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Table` has row selection but no bar for what to do with it: "3 of 120 selected", the actions for
those rows, "Select all 120" and "Clear selection", shown only while something is selected and
announced to screen readers. `Toolbar` groups buttons but knows nothing of a selection.

## Who needs it

The sample apps of the template that this extension kit belongs to use it above lists and tables
in Tracker, Drive, Bookmarks, Photos and Atlas, in the flow or floating over a list.

## API

`<p-selection-bar>` here is `<ox-selection-bar>` (class `OxSelectionBar`, `optimus-ext/selection-bar`),
built on `p-toolbar` and `p-button`. Projected content (the actions, usually `p-button`s) goes between the count and the right-hand buttons.

| Input | Type | Default | What |
|---|---|---|---|
| `count` | `number` | `0` | How many are selected; nothing is drawn at 0 |
| `total` | `number \| null` | `null` | How many there are: "3 of 120 selected" |
| `selectAllVisible` | `boolean` | `false` | Offer "Select all N" (while `count < total`) |
| `floating` | `boolean` | `false` | A pill over the bottom edge of the nearest positioned ancestor |
| `regionLabel`, `countLabel`, `selectAllLabel`, `clearLabel` | `string \| null` | `null` | Already-translated replacements for the default texts |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | When |
|---|---|
| `onClear` | "Clear selection" was pressed |
| `onSelectAll` | "Select all N" was pressed |

It holds no selection: the caller does, and passes `count`.

**Pass-through sections:** `host`, `root`, `toolbar`, `start`, `count`, `actions`, `end`.

**Classes:** `ox-selection-bar` on the root, plus `-floating`; `-toolbar`, `-start`, `-count`, `-actions`, `-end`.

**Tokens:** `oxselectionbar.*`, in `../theme/selection-bar-tokens.ts`.
- `root.gap|padding|borderRadius|borderColor|borderMix|background|backgroundMix|surface`
- `count.fontWeight`
- `floating.inset|padding|borderRadius|borderColor|background|shadow|zIndex|duration`

The bar is a tint of the primary colour over `content.background`, so it reads in light and dark.
The floating entrance is skipped under `prefers-reduced-motion`.

## Accessibility

- The root is `role="region"` named "Bulk actions"; the actions are a `role="group"` of the same name.
- The count is `role="status"` (a polite live region).
- The buttons are `p-button`s, in the page's tab order.
- Texts: `translation.aria.oxSelectionBarRegion`, and the top-level `oxSelectionBarSelected`
  (`{count}`), `oxSelectionBarSelectedOf` (`{count}`, `{total}`), `oxSelectionBarSelectAll` (`{total}`),
  `oxSelectionBarClear`. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: the bulk-actions story.
- Unit tests in headless Chromium: `selection-bar.test.ts`.

## Open questions for the maintainers

1. Should this be a `selection` template of `Table`, rather than its own component?
2. Visible texts under the top level of `translation`: the `Translation` type has no catch-all key, so they are read with a cast.
