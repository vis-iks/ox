# Feature request: ItemPicker

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`MultiSelect` and `Select` are fields that show their own value. The sidebar of an issue shows its labels as tags and
has a small button beside the heading that opens the list. That is a `Button`, a `Popover` and a `Listbox` with a
filter, and every app wires the focus, the closing and "create what I typed" again.

## Who needs it

Issues, tasks and mails (labels, assignees, folders), dashboards (which series), any page that shows a value its own way.

## API

`<p-item-picker>` here is `<ox-item-picker>` (class `OxItemPicker`, `optimus-ext/item-picker`).

| Input | Type | Default | What |
|---|---|---|---|
| `label` | `string` | required | On the button, and the name of the list |
| `icon`, `iconOnly` | | a cog, `false` | The button |
| `items` | `{ id, label, detail?, icon?, color? }[]` | `[]` | |
| `selected` | `string[]` (model) | `[]` | Ids |
| `multiple`, `searchable`, `creatable`, `disabled` | `boolean` | `false`, `true`, `false`, `false` | |

**Outputs:** `onCreate` (the name that was typed). **Slots:** `oxPickerItem` draws an option, `oxPickerButton` the inside of the button.
**Pure, exported:** `canCreateItem`, `idsOf`.
**Tokens:** `oxitempicker.*`, in `item-picker-tokens.ts`.

## Accessibility

- The button says that it opens a dialog; the search field has the focus when it opens, and Escape gives it back to the button.
- The list is a `p-listbox`: arrows, Home, End, Enter and Space, and `aria-selected` on each option.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `item-picker.test.ts`.

## Open questions for the maintainers

1. Could `MultiSelect` take a button in place of its field?
