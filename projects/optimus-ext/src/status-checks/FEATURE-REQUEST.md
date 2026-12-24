# Feature request: StatusChecks

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A set of checks that run side by side needs one line that says how all of them are doing, and the ones that failed first.
`Stepper` and `Timeline` have an order in time, `Message` one state.

## Who needs it

Pull requests, releases, imports, health pages, an application that is being reviewed.

## API

`<p-status-checks>` here is `<ox-status-checks>` (class `OxStatusChecks`, `optimus-ext/status-checks`).

| Input | Type | Default | What |
|---|---|---|---|
| `checks` | `{ id, name, status, detail?, durationMs?, href? }[]` | `[]` | `failed`, `running`, `queued`, `passed` or `skipped` |
| `open` | `boolean` (model) | `true` | |
| `formatDuration` | `(ms) => string` | `3 m 07 s` | |

**Outputs:** `onLink`. **Pure, exported:** `checksSummary`, `sortChecks`, `checkDuration`.
**Tokens:** `oxstatuschecks.*`, in `status-checks-tokens.ts`.

## Accessibility

- The line is a button with `aria-expanded`; each icon has its state as a name.
- The spinner stands still under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `status-checks.test.ts`.

## Open questions for the maintainers

1. Does it belong with a `Pipeline` component?
