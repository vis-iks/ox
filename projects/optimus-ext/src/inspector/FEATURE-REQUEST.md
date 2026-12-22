# Feature request: Inspector

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Drawer` is an overlay: it covers the page, traps focus and is closed to go on. A list, a board, a
map or a table has a **details pane** that sits beside the content, follows the selection (previous
and next walk the list), stays open while you work in the rest, and on a phone is the same pane as
a bottom sheet that rests at its header, half the window or nearly all of it. `Splitter` can place
a panel, but it has no selection, header, landmark or sheet. Each app writes the header, the
Escape rule (a dialog or menu takes Escape first), the drag handling and the phone layout again.

## Who needs it

Every master/detail screen: the template's tracker, inbox, directory, stock, vault and map pages,
through `app-inspector`.

## API

`<p-inspector>` here is `<ox-inspector>` (class `OxInspector`, `optimus-ext/inspector`);
a folding part of it is `<ox-inspector-section>` (`optimus-ext/inspector-section`, its own
entry, so a pane without sections does not download it).

| Input | Type | Default | What |
|---|---|---|---|
| `title` | `string` | `''` | The heading and the landmark's name |
| `subtitle` | `string \| null` | `null` | An id or kind under the title |
| `ariaLabel` | `string \| null` | `null` | The landmark's name when it differs from the title |
| `navigable` | `boolean` | `true` | Shows previous and next |
| `hasPrevious`, `hasNext` | `boolean` | `false` | Whether they can be pressed |
| `loading` | `boolean` | `false` | `aria-busy` |
| `width` | `string \| null` | token | The column's width, any CSS length |
| `closeOnEscape` | `boolean` | `true` | Escape closes it |
| `escapeYieldsTo` | `string` | `INSPECTOR_OVERLAYS` | Selector of the overlays that take Escape first |
| `overlayQuery` | `string` | `(max-width: 1023.98px)` | Under it the pane overlays its parent's right edge |
| `phoneQuery` | `string` | `(max-width: 767.98px)` | Under it the pane is a bottom sheet |
| `size` | `'peek' \| 'half' \| 'full'` | `'half'` | Two-way: how far up the sheet reaches |

**Outputs:** `onClose`, `onPrevious`, `onNext`, `onSheetHeight` (px of the window the sheet covers).
**Templates:** `oxInspectorHeader`, `oxInspectorStatus`, `oxInspectorTools`, `oxInspectorActions`,
`oxInspectorFoot`, each with an `InspectorView` (`title`, `subtitle`, `phone`, `size`); also as the
inputs `headerTemplate`, `statusTemplate`, `toolsTemplate`, `actionsTemplate`, `footTemplate`.
`ox-inspector-section`: `heading`, `collapsed` (two-way), `count`, the template
`oxInspectorSectionHeading`.
**Pure, exported:** `sizeHeight`, `sizeCss`, `dragHeight`, `settleSize`, `toggledSize`.
**Pass-through sections:** `host`, `root`, `header`, `grabber`, `heading`, `title`, `subtitle`,
`status`, `nav`, `button`, `actions`, `body`, `foot`; the section's: `host`, `root`, `heading`,
`toggle`, `icon`, `label`, `count`, `body`.
**Tokens:** `oxinspector.*` (`root`, `header`, `title`, `subtitle`, `actions`, `sheet`, `grabber`)
and `oxinspectorsection.*`.
**Translation:** `aria.oxInspectorClose|Previous|Next|Expand|Collapse`.

## Accessibility

- A `complementary` landmark named after its title.
- Escape closes it when focus is inside, and from elsewhere unless a dialog, menu or popover is open.
- The handle on a phone is a button with `aria-expanded`; a drag is a pointer shortcut for it.
- The section's heading is a button with `aria-expanded` and `aria-controls`.
- The sheet's height change does not animate with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/inspector`.
- Unit tests in headless Chromium: `inspector.test.ts`, `inspector-section.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a mode of `Splitter` (a panel that becomes a sheet on a phone)?
2. Should the sheet be fixed to the window, or to a positioned frame as `ox-side-sheet` is? The
   sheet here is fixed, so it also covers a fixed footer.
