# Feature request: MapToolBar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Optimus has no map;
this is the bar an editor shows for the tool in hand, built from `Button` and `Tooltip`.

## The gap

`Toolbar` is a row of slots with no opinion; `Toolbar` plus `Button` can be made into this, but every
map editor then rebuilds the same details: the bar names the active tool, shows only that tool's
options, has Done, and Cancel while a shape is half drawn, undo and redo, and answers Esc, Enter and
Ctrl+Z. The keys are the part that goes wrong: Esc closing the tool while the viewer was typing in a
field of its options, or Ctrl+Z undoing a point instead of text.

## Who needs it

Any map where the viewer draws or measures: a route editor, a geofence, a measuring tool.

## API

`<ox-map-tool-bar>` (class `OxMapToolBar`, `optimus-ext/map-tool-bar`).

| Input | Type | Default | What |
|---|---|---|---|
| `title` | `string` | `''` | The tool's name; also the toolbar's accessible name |
| `icon` | `string \| null` | `null` | A PrimeIcons class (`pi-pencil`) before the name |
| `hint` | `string \| null` | `null` | What to do next, under the name, in a polite live region |
| `position` | `'none' \| 'top-center' \| 'bottom-center'` | `'none'` | Floating inside the map, or placed by its parent (`oxCorner="top"`) |
| `cancelable` | `boolean` | `false` | Something is being drawn: Cancel shows, Esc cancels it and Enter finishes it |
| `history` | `boolean` | `false` | Shows undo and redo |
| `canUndo`, `canRedo` | `boolean` | `false` | Whether they do something now |
| `keys` | `boolean` | `true` | Answers Esc, Enter, Ctrl+Z on the page; leave off when your page binds them |
| `titleTemplate`, `hintTemplate` | `TemplateRef` | `null` | The slots below, as inputs for a wrapper |

| Output | When |
|---|---|
| `onDone`, `onCancel`, `onUndo`, `onRedo` | The button, or its key |

The content of the element is the tool's options; `<span class="ox-map-tool-bar-separator">` divides groups.

**Templates:** `oxMapToolBarTitle` (`title`, `icon`), `oxMapToolBarHint` (the text).
**Pure, exported:** `toolBarKeyAction(event, state)`, `isTyping`, `isPressable`, `dialogOpen`.
**Pass-through sections:** `host`, `root`, `card`, `row`, `icon`, `heading`, `title`, `options`, `history`, `actions`, `button`, `hint`.
**Tokens:** `oxmaptoolbar.*`: `card`, `row`, `heading`, `icon`, `title`, `button`, `hint`.
**Translation:** `oxMapToolBar{Undo,Redo,Cancel,Done}Hint` (and `FinishHint`) for the tooltips, `aria.oxMapToolBar{Undo,Redo,Cancel,Done}` for the names.

## Accessibility

- A `toolbar` named after the tool; the hint is `aria-live="polite"`, so the next instruction is heard when it changes.
- Keys are never taken while the viewer types (a field, a select, an editable element), while a modal dialog is open, with Alt or an unexpected modifier, or when the event was already handled; Enter is left to a focused button.
- The tooltips name the keys ("Done (Esc)"); the buttons are real buttons with names and visible focus.
- Undo and redo are disabled, not hidden, when there is nothing to do.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- Unit tests in headless Chromium: `map-tool-bar.test.ts`.

## Open questions for the maintainers

1. Should the key handling be a directive (`oxToolKeys`) usable on any `Toolbar`?
2. Is a `Toolbar` variant with a hint line and a Done group better than a component?
