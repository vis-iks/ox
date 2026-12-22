# Feature request: RowList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Listbox` picks values and `DataView` draws cards. A side list of things to open (files, people,
saved views) is a list of links with an icon, a name that is cut, a quiet second line and something
at the end, at one of two fixed heights, so lists line up across an app.

## Who needs it

Every page with a list at the side. About 90 templates here.

## API

Attributes on your own elements (`optimus-ext/row-list`): `ul[oxRowList]` and
`a[oxRow]` / `button[oxRow]` (class `OxRow`).

| `oxRow` | Type | Default | What |
|---|---|---|---|
| `name` | `string` | | Cut when it does not fit |
| `meta` | `string` | | One quiet line under it |
| `icon` | `string` | | Classes; or your own `oxRowStart` (an avatar) |
| `selected` | `boolean` | `false` | The open one |
| `dense` | `boolean` | `false` | A little lower |

What you put inside stands at the row's end. **Pass-through sections:** `root`, `icon`, `main`, `name`, `meta`.
**Tokens:** `oxrowlist.*`: `row`, `name`, `meta`.

## Accessibility

- Real links and buttons in a real list; the open one has `aria-current="true"`.
- The `list` role is set, since Safari drops it from a list without bullets.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/row-list.ts`; unit tests in headless Chromium: `row-list.test.ts`.

## Open questions for the maintainers

1. Or a `p-listbox` whose options are links?
