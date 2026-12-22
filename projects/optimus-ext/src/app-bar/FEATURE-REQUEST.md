# Feature request: AppBar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Toolbar` has a start, centre and end and stops there. A page's top bar holds a title, tabs and
actions beside what the app always shows (search, bell, account), and must decide what gives way:
tabs that do not fit take a second row (and only go back once there is room, or they flicker), on a
phone the title makes room for the tabs and buttons fold to icons.

## Who needs it

Every app; 88 page templates of this repo fill this bar.

## API

`<p-app-bar>` here is `<ox-app-bar>` (class `OxAppBar`, `optimus-ext/app-bar`).

| Input | Type | Default | What |
|---|---|---|---|
| `menuButton` | `boolean \| null` | `null` | The drawer's button; by default on a phone inside `ox-app-shell` |
| `phone` | `boolean \| null` | `null` | A phone's bar whatever the screen |

**Output:** `onMenu`. **Method:** `recheck()`.
**Parts**, attributes on your own elements: `oxAppBarTitle`, `oxAppBarTabs` (plain links),
`oxAppBarSections` and `oxAppBarSectionsMenu` (an app's own parts, one button on a phone),
`oxAppBarActions` (`dense` for editors), `oxAppBarNote`, `oxAppBarEnd`, and
`oxAppBarButton` (`icon`, `badge`, `active`) on an `<a>` or `<button>`. Each part is one class
(`ox-app-bar-title` …), so content that comes through a portal can use the class alone.
**Pure, exported:** `edgeFades`, `scrollToShow`, `nextRows`.
**Pass-through sections:** `host`, `root`, `menu`, `page`, `end`; per button `root`, `buttonBadge`.
**Tokens:** `oxappbar.*`: `root`, `page`, `end`, `title`, `tabs`, `actions`, `button`, `badge`.
**Translation:** `aria.oxAppBarOpenMenu|CloseMenu`.

## Accessibility

- The bar is the `banner`; tabs are links in your own `nav`, not ARIA tabs, since they change the page.
- The title a phone has no room for, and the words of folded buttons, stay for screen readers.
- The menu button says whether the drawer is open (`aria-expanded`).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/app-bar.ts`; unit tests in headless Chromium: `app-bar.test.ts`.

## Open questions for the maintainers

1. An extension of `Toolbar`, or a component beside it?
2. Should `Tabs` learn the second row, so that it is not only the bar's?
