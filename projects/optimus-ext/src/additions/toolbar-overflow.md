# Addition: Toolbar, collapse actions into an overflow menu

Status: write-up only. `app-action-toolbar` stays in the app kit; `p-toolbar[oxFloating]` is a
different thing and does not help. Checked against Optimus UI 2.0.2 (`openng-optimus-ui-toolbar.mjs`).

## What the molecule needs

`app-action-toolbar` is a row of a page's actions from a typed list (label, icon, group, disabled
with a reason, danger, primary, icon only). When the row is too narrow the actions that do not fit
move, from the end, into a "More" menu; the width is measured with a `ResizeObserver`, so it follows
the pane and not the window. `role="toolbar"`, arrow keys and Home/End move between the buttons.

## What Toolbar has

`p-toolbar` is a bar with three projected areas, `start`, `center` and `end` (templates), wrapping
its content with `flex-wrap`. It has `role="toolbar"` and `ariaLabelledBy`. It has no list of items,
no overflow, no arrow-key movement.

## Check against `oxFloating`

`oxFloating` (`src/floating-toolbar/`) only places a toolbar over a surface (a card, a shadow, a
position). It reads nothing about its content and moves nothing, so there is nothing to share.

## Could it be built from outside?

Only half. A directive `p-toolbar[oxOverflow]` can measure its projected children and hide the ones
that do not fit (`ResizeObserver` plus `visibility`/`hidden`). It cannot build the menu: the content
is arbitrary markup, so the directive has no label, icon, disabled reason or handler for the hidden
ones. It could expose `oxOverflowHidden` (the hidden elements) and leave the menu to the page, but
then every page writes the menu from its own list, which is what `app-action-toolbar` already does
from one list. The part worth sharing is the list model and the menu, not the toolbar.

## The roadmap row is wrong

The row calls this an addition to Toolbar. It is a new component, wave A: an `ox-action-bar` built
from `p-button`, `p-menu` (or `p-tieredmenu` popup) and `p-toolbar`, with a typed `actions` input,
the measuring, arrow keys and an `onAction` output, like `ox-selection-bar` (#40). Its strings (the
"More" label and the aria label) would become `ox` translation keys; the actions' words stay the
caller's. It is worth moving the row, not building it as a directive.

## Proposed option, if Optimus wants it

`overflow` on `Toolbar` (boolean) with an `items` model like `Menubar`'s, so the toolbar can build
its own "More" menu; or, more simply, an `overflow` template that gets the hidden items. Strings:
`aria.moreActions`. Accessibility: the toolbar's roving tabindex (separate request) and a menu button
with `aria-haspopup="menu"` and `aria-expanded`; hidden items must be removed from the tab order.
