# Feature request: SettingsLayout

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Every product has a settings page: a navigation of grouped sections on one side and the chosen
section on the other, with a header that stays while the rows scroll, and a navigation that goes
above the content when the space is narrow. `Tabs` has no groups and no panel header, `PanelMenu` is
a tree that opens in place, `Splitter` has no navigation. Each app builds this layout again; the
narrow case is usually a window media query that breaks when the page sits in a narrow pane.

## Who needs it

The template's CRM settings page, through `app-settings-layout` and `app-setting-row`; any settings,
admin or profile page.

## API

`<p-settings-layout>` here is `<ox-settings-layout>` (class `OxSettingsLayout`,
`optimus-ext/settings-layout`), with `<ox-setting-row>` for one setting.

| Input | Type | Default | What |
|---|---|---|---|
| `groups` | `{ label?, items: { id, label, icon?, href? }[] }[]` | `[]` | The navigation |
| `active` | `string \| null` | `null` | The shown section, two-way; the first when it is not one of them |
| `label` | `string` | `''` | The navigation's accessible name |

`ox-setting-row`: `heading`, `description`; its content is the control.

**Output:** `onSelect` (`{ item, href, originalEvent }`, not for a click that opens a tab); `preventDefault()` on a link's event takes over the navigation.
**Content:** `[oxSettingsHeader]` is the section's header, the rest is its body.
**Slot:** `oxSettingsItem` (inside an item, with `active`); also the input `itemTemplate`.
**Pure, exported:** `currentSettingsSection`, `isPlainClick`.
**Pass-through sections:** `host`, `root`, `box`, `nav`, `group`, `groupLabel`, `item`, `panel`, `header`, `body`, and `rowRoot`, `rowBox`, `rowText`, `rowTitle`, `rowDescription`, `rowControl`.
**Tokens:** `oxsettingslayout.*`.
**Narrow:** by the component's own width (a container query at 48rem, the row at 30rem), not the window's.

## Accessibility

- The navigation is a `nav` with a name; a labelled group is `role="group"` named by its label.
- Items are real links (with an `href`) or buttons; the shown one has `aria-current` (`page` on a link, `true` on a button).
- The section beside the navigation is named by the shown item's label.
- Tab walks the items in order, with a visible focus ring; no custom key handling is needed.
- The header stays visible while the body scrolls, so the section's name is never lost.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/settings-layout.ts`; unit tests in headless Chromium: `settings-layout.test.ts`.

## Open questions for the maintainers

1. Should the narrow layout be a menu (`p-select`) instead of a stacked list?
2. Should the row be a part of `Fieldset`?
