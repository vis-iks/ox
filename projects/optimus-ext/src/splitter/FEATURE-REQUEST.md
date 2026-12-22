# Feature request: Splitter, fold a pane away, a maximum per pane, stack on a phone

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-splitter` resizes panes between a minimum (`minSizes`, only the first two entries are read) and
whatever is left. Three things every workbench needs are missing:

1. **Fold a pane away and back.** A side panel (a schema tree, a file list) is hidden to give the
   editor room, and returns at the size it had. Today the user has to drag a gutter to the edge,
   and cannot get it back at its old size.
2. **A maximum per pane**, the counterpart of `minSizes`: a sidebar that may not grow past 40%.
3. **Stack on a narrow screen.** On a phone two side-by-side panes are unusable; they should sit one
   above the other, without gutters.

## Who needs it

The sample apps of the template that this extension kit belongs to have a workbench split (query
editor, file browser, mail reader) built on their own `app-split`, which does all three. `oxSplitter`
below is the same behaviour as a directive on `p-splitter`; the app's `app-split` stays as it is
(see "What it does not do").

## API

Added to `<p-splitter>`; here it is the directive `OxSplitter` (`optimus-ext/splitter`),
selector `p-splitter[oxCollapsible], p-splitter[oxMaxSizes], p-splitter[oxStackBelow]`.

| Input / output | Type | Default | What |
|---|---|---|---|
| `collapsible` (`oxCollapsible`) | `boolean \| number[]` | none | Which panes can fold: `true` (the bare attribute) for all, or their 0-based numbers |
| `maxSizes` (`oxMaxSizes`) | `number[]` | `[]` | The largest size of each pane in percent; `0` or a missing entry is no limit |
| `stackBelow` (`oxStackBelow`) | `number` | `0` | Below this many pixels of width a horizontal splitter stacks; `0` never |
| `texts` | `Partial<{ collapsed: string }>` | `{}` | The folded-pane text, already translated |
| `onCollapse` | `{ originalEvent, index, collapsed, sizes }` | | A pane folded or came back |

Methods: `collapse(index)`, `expand(index)`, `toggle(index)` (for a button of the app's own),
`collapsed()` (the folded pane numbers) and `stacked()` (signals).

Folding hides the pane and hands its size to the nearest pane that is showing; unfolding takes that
size back. Double-click a gutter, or press Enter on its handle, to fold the pane beside it (the one
in front first). Dragging a gutter next to a folded pane brings the pane back before the drag starts.

**Pass-through sections and tokens:** none of its own; it adds no markup or colours.

## Accessibility

- Enter on a focused handle does the same as the double-click, so a keyboard user can fold and unfold.
- A handle next to a folded pane gets `aria-valuetext` "Pane 1 folded away. Press Enter to bring it back.";
  the text is the key `oxSplitterCollapsed` of `translation.aria` (`{pane}` is 1-based).
- Stacked panes are in reading order and have no gutters to focus.
- No animation, so `prefers-reduced-motion` has nothing to respect.

## What it does not do, and why (what Optimus would do better inside)

These are the limits of driving `p-splitter` from outside; each is a reason to make it an option of
the component:

- **No fold button.** The gutter handle is rendered by the component's template; a directive cannot
  add a button into it without reaching into the DOM. Today the app supplies its own button and calls `toggle()`.
- **`validateResize` is wrapped on the instance** to read `maxSizes`; a drag stops at the limit
  (as it does for `minSizes`) instead of clamping to it, because Optimus's `onResize` only applies a
  size when `validateResize` accepts it. A real option would clamp.
- **`_panelSizes`, `flex-basis` and `display` are written directly.** `_panelSizes` is public in
  the type but is Optimus's working state, and the `panelSizes` setter overwrites `flex-basis` when
  the app changes `panelSizes` while a pane is folded.
- **A fold is not stored.** `stateKey` saves `_panelSizes` after a resize only; the directive does
  not save a fold (a saved size of 0 would not restore as a folded pane), so a reload shows every pane.
- **Stacking writes inline styles** on the root, the panels and the gutters, because the
  `layout` input is not a signal and cannot be switched without a change-detection pass.
- `aria-valuenow` on the handle is bound by the template and is not updated after a fold.

## Presets

No tokens: it uses Optimus's own classes.

## Demo

- The template's Widget Lab keeps showing `app-split`. A page for this directive is not made yet.
- Unit tests in headless Chromium: `splitter.test.ts` (fold, unfold, Enter, the maximum, stacking).

## Open questions for the maintainers

1. Should `collapsible`, `maxSizes` and `stackBelow` be inputs of `p-splitter` itself? An in-component
   version can add the fold button and clamp, which the directive cannot.
2. Should a folded pane be part of `stateKey` storage?
3. The text: the `Translation` type has no catch-all key, so it is read with a cast. Should it be
   added to `Aria` (as `splitterCollapsed`)?
