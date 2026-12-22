# Feature request: AccountMenu

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Menu` draws rows from a model: a command, a link, a separator. The menu behind your name also has
a head (who you are), rows that show a setting's value now ("Appearance: Dark"), rows with a control
in them, and rows added by other parts of the app, loaded when it opens.

## Who needs it

Every app with a sign-in.

## API

`<p-account-menu>` here is `<ox-account-menu>` (class `OxAccountMenu`, `optimus-ext/account-menu`).

| Input | Type | Default | What |
|---|---|---|---|
| `name`, `detail` | `string` | | Who is signed in, and the line under it |
| `icon` | `string` | `'pi pi-cog'` | The button's icon |
| `open` | `boolean` | `false` | Two-way |
| `label` | `string` | | The spoken name |
| `iconOnly` | `boolean \| null` | `null` | Only the icon; by default on a phone |

**Rows**, on your own elements: `oxAccountMenuItem` on an `<a>` or `<button>` (`label`, `icon`,
`value`, `opens`), `oxAccountMenuGroup` (set off by a line), `oxAccountMenuRow` (holds a control).
**Templates:** `oxAccountMenuButton`, `oxAccountMenuHead`, also as inputs.
**Methods:** `show(focus?)`, `hide(focus?)`.
**Pass-through sections:** `host`, `root`, `button`, `name`, `icon`, `panel`, `head`, `detail`; per row `root`, `itemLabel`, `itemValue`, `itemMore`.
**Tokens:** `oxaccountmenu.*`: `button`, `panel`, `head`, `item`.
**Translation:** `aria.oxAccountMenuLabel` (`{name}`).

## Accessibility

- A menu button: `aria-haspopup`, `aria-expanded`; Down or Up opens it on the first or last row.
- Arrows, Home and End walk the rows; Escape closes and gives the focus back; a choice or a click
  elsewhere closes it, a control in a row does not.
- `opens="dialog"` is said as `aria-haspopup="dialog"`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/account-menu.ts`; unit tests in headless Chromium: `account-menu.test.ts`.

## Open questions for the maintainers

1. `MenuItem` could get `value` and a control template; is that enough to make this `Menu` with a head?
