# Feature request: NavRail

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`PanelMenu` and `Menu` take a model and draw their own links. An app's main navigation needs real
links on the app's own router, unread counts, a folded state where only icons show but the names
stay readable, and a phone's drawer. None of Optimus's menus folds to icons.

## Who needs it

Any app with five or more places to go: mail, admin consoles, the template's app drawer.

## API

`<p-nav-rail>` here is `<ox-nav-rail>` (class `OxNavRail`, `optimus-ext/nav-rail`), with
the attribute component `oxNavItem` on your own `<a>` or `<button>` (any router works).

| `ox-nav-rail` | Type | Default | What |
|---|---|---|---|
| `label` | `string` | `'Apps'` | The list's spoken name |
| `collapsed` | `boolean` | `false` | Two-way. Icons only; inside `ox-app-shell` the frame's counts |
| `collapsible` | `boolean` | `true` | Offers the fold button |
| `drawerMode` | `boolean \| null` | `null` | Over the page instead of beside it; a phone's by default |
| `open` | `boolean` | `false` | Two-way. The drawer is open |

| `oxNavItem` | Type | What |
|---|---|---|
| `label` | `string` | The name |
| `icon` | `string` | Classes; or your own `oxNavItemIcon` |
| `active` | `boolean` | The page on screen |
| `badge`, `badgeLabel` | `string \| number` | A count, and what is spoken for it |

**Slots:** `oxNavRailBrand` (logo and name; `ox-nav-rail-hide` goes when folded), `oxNavRailFoot`.
**Pass-through sections:** `host`, `root`, `list`, `foot`, `toggle`; per item `root`, `itemIcon`, `itemLabel`, `itemBadge`.
**Tokens:** `oxnavrail.*`: `root`, `brand`, `list`, `foot`, `item`, `badge`.
**Translation:** `aria.oxNavRailLabel|Collapse|Expand`.

## Accessibility

- A `navigation` landmark of real links; the current one has `aria-current="page"`.
- Folded, the names stay the links' accessible names and show as tooltips (`title`).
- A count is hidden from screen readers; `badgeLabel` ("12 unread") is read instead.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/nav-rail.ts`; unit tests in headless Chromium: `nav-rail.test.ts`.

## Open questions for the maintainers

1. Nested items: here, or is that `PanelMenu`?
2. An addition to `Menu` (`collapsed`) instead of a component?
