# Feature request: DisruptionBanner

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Message` shows one message. When several things are wrong at once a page stacks messages and pushes its
content down. A banner takes them all in one box, the worst first and in its colour, and keeps the rest behind
a button.

## Who needs it

Journey planners and station pages; status pages and dashboards with more than one incident.

## API

`<p-disruption-banner>` here is `<ox-disruption-banner>` (class `OxDisruptionBanner`, `optimus-ext/disruption-banner`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `{ id, title, detail?, severity: 'info' \| 'warn' \| 'danger', href?, data? }[]` | `[]` | In any order |
| `limit` | `number` | `2` | How many before "3 more" |
| `expanded` | `boolean` | `false` | Two-way |
| `ariaLabel` | `string \| null` | `null` | The banner's name |

**Outputs:** `onSelect` (`{ originalEvent, item }`, for a title with `href`).
**Templates:** `oxDisruptionBannerItem` (the text of a disruption), also `itemTemplate`.
**Pure, exported:** `sortDisruptions`, `worstSeverity`.
**Pass-through sections:** `host`, `root`, `box`, `list`, `item`, `icon`, `text`, `title`, `detail`, `more`.
**Tokens:** `oxdisruptionbanner.*`, with the box and colours of Message.
**Translation:** `oxDisruptionBannerMore` (`{count}`), `oxDisruptionBannerLess`; under `aria`: `oxDisruptionBannerLabel`,
`oxDisruptionBannerInfo`, `oxDisruptionBannerWarn`, `oxDisruptionBannerDanger`.

## Accessibility

- A labelled `section` with a list. The severity is read before each title and has its own icon, so the colour is not the only sign.
- "3 more" is a button with `aria-expanded`.
- It is not a live region: the disruptions are usually there when the page opens. Put it in one of your own when they come in later.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- `demos/disruption-banner.ts`; tests: `disruption-banner.test.ts`.

## Open questions for the maintainers

1. Is this a component, or a list of messages as an input of `Message`?
