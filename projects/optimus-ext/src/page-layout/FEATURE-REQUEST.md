# Feature request: PageLayout

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Inside an app's frame most pages are the same three columns: a list at the side, the open item, the
main part, each scrolling by itself. In a narrow window they must stack, show one at a time with a
way back, or put the main part first. `Splitter` sizes panes but does not change with the window.

## Who needs it

Mail, admin screens, maps, anything with a list and a detail. About 135 templates here.

## API

`<p-page-layout>` here is `<ox-page-layout>` (class `OxPageLayout`, `optimus-ext/page-layout`).

| Input | Type | Default | What |
|---|---|---|---|
| `side` | `'normal' \| 'wide'` | `'normal'` | The side column's width |
| `sideHidden` | `boolean` | `false` | Takes it away |
| `narrow` | `'stack' \| 'one' \| 'main-first'` | `'stack'` | What happens in a narrow window |
| `view` | `'side' \| 'main'` | `'side'` | Two-way. With `one`: the part on screen |
| `narrowQuery` | `string` | 62rem | The media query |

**Parts**, attributes on your own elements: `oxPageSide`, `oxPageDetail`, `oxPageMain` (`flush`),
`oxPageBack` (only shows where the parts show one at a time).
**Pass-through sections:** `host`, `root`. **Tokens:** `oxpagelayout.*`.

## Accessibility

- The elements, and so the landmarks (`aside`, `section`), are yours; the order in the page is the
  reading order in every layout.
- A part that is not shown is not in the tab order.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/page-layout.ts`; unit tests in headless Chromium: `page-layout.test.ts`.

## Open questions for the maintainers

1. Should a user be able to drag the columns (with `Splitter` inside)?
