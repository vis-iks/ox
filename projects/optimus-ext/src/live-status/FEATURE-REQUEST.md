# Feature request: LiveStatus

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`ProgressBar` shows a number. Someone who waits wants a sentence: what is happening, until when, who is coming.

## Who needs it

Deliveries, rides, repairs, a table that is getting ready, a long export.

## API

`<p-live-status>` here is `<ox-live-status>` (class `OxLiveStatus`, `optimus-ext/live-status`).

| Input | Type | Default | What |
|---|---|---|---|
| `heading` | `string` | required | What is happening |
| `detail` | `string \| null` | `null` | |
| `progress` | `number \| null` | `null` | 0 to 1 |
| `parts` | `number` | `1` | The bar in as many parts as there are stages |

**Content:** who is coming, and buttons. **Pure, exported:** `statusParts`.
**Tokens:** `oxlivestatus.*`, in `live-status-tokens.ts`.

## Accessibility

- The text is a polite live region: a change is read out, so change it when it matters.
- The bar is a `progressbar` with a value, named by the heading.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `live-status.test.ts`.

## Open questions for the maintainers

1. Parts on `ProgressBar` itself?
