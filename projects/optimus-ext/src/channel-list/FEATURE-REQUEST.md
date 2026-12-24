# Feature request: ChannelList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Menu` and `PanelMenu` open pages; `Listbox` picks a value. A list of channels also says what is new, how often you were
named and what you muted, and keeps showing those when their group is folded.

## Who needs it

Team chat, communities, mail folders, feeds with sources.

## API

`<p-channel-list>` here is `<ox-channel-list>` (class `OxChannelList`, `optimus-ext/channel-list`).

| Input | Type | Default | What |
|---|---|---|---|
| `groups` | `{ id, label?, channels }[]` | `[]` | A channel is `{ id, name, icon?, unread?, mentions?, muted? }` |
| `selectedId` | `string \| null` (model) | `null` | |
| `folded` | `string[]` (model) | `[]` | Ids of folded groups |
| `ariaLabel` | `string \| null` | "Channels" | |

**Outputs:** `onSelect`, `onMove` (with `reorderable`, a channel was dragged). **Slots:** `oxChannelEnd` draws the end of a row,
`oxChannelUnder` what is under it, `oxChannelGroupEnd` the end of a heading. **Pure, exported:** `shownChannels`, `unreadIn`, `moveChannel`.
**Tokens:** `oxchannellist.*`, in `channel-list-tokens.ts`.

## Accessibility

- A `navigation` landmark with lists of buttons; the open one has `aria-current`, a heading `aria-expanded`.
- New, named and muted are in the row's spoken name, not in weight and colour alone.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `channel-list.test.ts`.

## Open questions for the maintainers

1. A mode of `PanelMenu`?
