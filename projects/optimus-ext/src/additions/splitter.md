# Addition: Splitter, fold a pane, a maximum per pane, stack on a phone

Status: directive built (`optimus-ext/splitter`, `OxSplitter`); the app kit's `app-split`
stays as it is. Checked against Optimus UI 2.0.2 (`openng-optimus-ui-splitter.mjs`, `p-splitter`).

## What the atom needs

`app-split` folds a collapsible pane (Enter or double-click on its handle) and restores its last
size, bounds each pane with `paneMin`/`paneMax`, stacks below `stackBelow` pixels, and keeps sizes
and folds in `localStorage`.

## What Splitter has

Resizing between `minSizes` (only the first two entries are read), `stateKey` storage of the sizes,
and `onResizeStart`/`onResizeEnd`. No fold, no maximum, no stacking.

## Why `app-split` is not rebuilt on it

`app-split` is its own component, not a wrapper of `p-splitter`: its handles are `role="separator"`
with `aria-valuenow/min/max` and translated names, it drags with pointer capture, steps with
arrows (Shift for larger), Home/End, stores sizes in percent under its own key (with folds) and its
panes are `ng-template appSplitPane` with per-pane limits. `p-splitter` differs on each (mouse and
touch listeners, a `tabindex` handle without a role, a step in pixels, session storage, `minSizes`
for two panes). Porting would change keys, storage and accessibility that pages rely on, so the
deliverable is the directive and its feature request; `FEATURE-REQUEST.md` lists what cannot be
done from outside (a fold button in the handle, a clamping maximum, stored folds).
