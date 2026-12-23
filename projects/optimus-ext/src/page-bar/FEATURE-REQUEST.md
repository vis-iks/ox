# Feature request: PaneBar and PageToolbar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `p-toolbar`: a padded card with three slots (`start`, `center`, `end`). An app page needs
two plainer bars, edge to edge: one over a pane, with a title and small buttons, and one over the
page's body, with a search, filters and a view switch. Every page otherwise writes that flex row
again, each a few pixels off, and on a phone a row of eight controls becomes a tower.

## Who needs it

The template has about 190 pane bars and 100 toolbars; the departures page, Stock and Usage use these.

## API

Attributes on elements of your own, from `optimus-ext/page-bar` (`OX_PAGE_BAR_IMPORTS`).

| Attribute | On | What |
|---|---|---|
| `oxPaneBar` | any element, a `<header>` | The bar over a pane; it wraps when it does not fit |
| `oxPageToolbar` | any element | The bar over a page's body |
| `oxBarTitle` | a heading | One size at every level, one line |
| `oxBarIcon`, `oxBarCount`, `oxBarNote` | an `<i>`, a `<span>` | A quiet icon, a number, a few quiet words |
| `oxBarSpacer` | an empty `<span>` | Takes the room that is left |
| `oxBarActions` | a `<div>` | Buttons that stay together, at the end |
| `oxBarSearch` | a search field | One width on every page; on a phone the room that is left |
| `oxBarSlot` | an empty element | Filled by something else (a table's own controls); gone while empty |

| Input | Type | Default | What |
|---|---|---|---|
| `narrow` of `oxPageToolbar` | `'scroll' \| 'wrap'` | `'scroll'` | When it does not fit: one row that scrolls sideways, its edge fading, or as many rows as needed |

They are an entry of their own and no part of `ox-page-layout`: most pane bars are in a card or a
panel, on pages without that layout, and the bars bring their own style for that.

**Classes:** `ox-pane-bar`, `ox-page-toolbar`, `ox-page-bar-title`, `-icon`, `-count`, `-note`,
`-spacer`, `-actions`, `-search`, `-slot`.

**Tokens:** `oxpagebar.*`: `root.gap|borderColor`, `pane.minHeight|padding`,
`toolbar.minHeight|padding|fadeSize`, `title.fontSize|fontWeight`, `icon.color`,
`count.padding|borderRadius|background|color`, `note.color|fontSize`, `actions.gap`,
`search.width|narrowWidth`.

## Accessibility

- The bars are layout: they add no role. `role="toolbar"` promises that the arrow keys walk the controls, which a search field or a select in the bar breaks.
- The title is your own heading, at the level that fits the page; the size does not depend on it.
- Nothing is hidden on a phone: the row scrolls, and a control that takes the focus scrolls into view.
- The icon is decoration: give it `aria-hidden="true"`.

## Demo

- Departures, Stock and Usage in the template.
- 5 unit tests in headless Chromium: `page-bar.test.ts`.

## Open questions for the maintainers

1. Could this be a plain variant of `p-toolbar` (no card, one slot)? The parts would stay the same.
2. The phone width (48rem) is in the CSS; `ox-page-layout` takes a media query as an input. Is one needed here?
