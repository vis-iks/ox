# Feature request: AppShell

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Every app starts with the same frame: a drawer of apps or pages at the side, a bar on top, the page
in the rest. Optimus has the pieces that go over a page (`Drawer`, `Menubar`) but not the frame, so
each app writes again: a drawer that folds to icons, becomes an overlay on a phone, takes the focus
and gives it back; a page that fills the window exactly (a map) or scrolls (a text); a focus mode.

## Who needs it

Any app with more than one page. The template's 60 sample apps all stand in this one.

## API

`<p-app-shell>` here is `<ox-app-shell>` (class `OxAppShell`, `optimus-ext/app-shell`).
Two slots and the page: `[oxAppShellNav]` (usually `ox-nav-rail`), `[oxAppShellBar]` (usually
`ox-app-bar`), and everything else, such as your router outlet.

| Input | Type | Default | What |
|---|---|---|---|
| `collapsed` | `boolean` | `false` | Two-way. The drawer shows icons only |
| `navOpen` | `boolean` | `false` | Two-way. A phone's drawer is open over the page |
| `chrome` | `'full' \| 'quiet' \| 'none'` | `'full'` | The frame, faded out while someone writes, or the page alone |
| `content` | `'column' \| 'wide' \| 'bleed'` | `'column'` | A reading column, the whole width, or every pixel under the bar without scrolling |
| `phoneQuery`, `narrowQuery` | `string` | 40rem, 56rem | The media queries |

The parts find the frame by the token `APP_SHELL`, so a drawer or bar of your own can too; neither
knows the router. **CSS variable:** `--ox-app-height`, for a frame inside a frame.
**Pass-through sections:** `host`, `root`, `backdrop`, `body`, `content`.
**Tokens:** `oxappshell.*`: `root`, `content`, `backdrop`, `quiet`.

## Accessibility

- The page is the `main` landmark; the bar and the drawer bring `banner` and `navigation`.
- A phone's open drawer takes the focus on its current link, makes the page `inert`, and closes on
  Escape, the backdrop or a choice; the focus goes back to the button that opened it.
- Fading stands still with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/app-shell.ts`; unit tests in headless Chromium: `app-shell.test.ts`.

## Open questions for the maintainers

1. Should the skip link to `main` be the frame's, or stay the app's?
2. Are two breakpoints enough, or should they be container queries?
