# Feature request: ActionBar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Toolbar` is three projected areas with `flex-wrap`: it has no list of actions, no overflow and no
arrow-key movement. A page's action row ("New, Edit, Export, Delete") that meets a narrow pane has
two bad choices today: wrap onto a second line, or clip. The usual answer is a *More actions* menu
that takes the buttons that do not fit. `Menubar` collapses to a hamburger at a breakpoint, not per
item and not by the width of its own container. An addition to `Toolbar` cannot do it: the content is
arbitrary markup, so a directive has no label, icon or handler for the ones it hides (see
`../additions/toolbar-overflow.md`). It needs a typed list, so it is a component.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on a page's header row
(tickets, tracker, files) and in panes that are resized by the user.

## API

`<p-actionbar>` here is `<ox-action-bar>` (class `OxActionBar`, `optimus-ext/action-bar`).

| Input | Type | Default | What |
|---|---|---|---|
| `actions` | `OxAction[]` | `[]` | The actions, in order |
| `ariaLabel` | `string \| null` | `null` | The toolbar's name; Optimus's `translation.aria` otherwise |
| `moreLabel` | `string \| null` | `null` | The name of the overflow button and menu |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

`OxAction`: `id`, `label`, `icon?` (a class, as `p-button` takes it), `group?` (a divider where it
changes), `disabled?`, `disabledReason?`, `hint?`, `severity?` (Optimus's names), `filled?`,
`iconOnly?`.

| Output | Event |
|---|---|
| `onAction` | `{ originalEvent, id, action }`, from the bar or from the menu |

It is built from `p-button`, `p-menu` (a popup, `appendTo="body"`) and `pTooltip`.

**Pass-through sections:** `host`, `root`, `item`, `divider`, `more`.

**Classes:** `ox-action-bar`, `-measure`, `-item`, `-disabled`, `-divider`, `-more`, `-danger` (on a
danger item of the menu).

**Tokens:** `oxactionbar.*`, in `../theme/action-bar-tokens.ts`.
- `root.gap`
- `divider.width`, `divider.height`, `divider.color`
- `disabled.border.radius`, `disabled.focus.ring.*`
- per colour scheme: `danger.color` (the menu's danger entries)

## Behaviour

- The width is measured with a `ResizeObserver` against a hidden copy of every action, so it follows
  the container (a pane), not the window. Actions that do not fit go to the menu from the end, in
  order, with their group dividers.
- A disabled action stays focusable (`aria-disabled`) so its reason can be read; it is disabled in the menu.

## Accessibility

- `role="toolbar"`, `aria-orientation="horizontal"`, an accessible name.
- One tab stop (the last button focused, else the first); ArrowLeft, ArrowRight (mirrored in RTL), Home and End move between the buttons.
- The overflow button has the name "More actions" and opens a `p-menu`; an icon-only action is named by its label.
- Two texts are keys of `translation.aria`: `oxActionBarLabel` ("Actions") and `oxActionBarMore` ("More actions").

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/action-toolbar`.
- 7 unit tests in headless Chromium: `action-bar.test.ts`.

## Open questions for the maintainers

1. A new component, or `overflow` on `Toolbar` with an `items` model (as `Menubar` has)?
2. Should the roving tab stop be Toolbar's own (a separate request), so this component reuses it?
3. The two aria texts: add `actionBarLabel` and `actionBarMore` to `Aria`?
