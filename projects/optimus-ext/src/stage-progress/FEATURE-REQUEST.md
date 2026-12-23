# Feature request: StageProgress

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Stepper` is a wizard: its steps are tabs (`role="tab"`) that each control a panel, and a step is
done because you moved past it. A pipeline, a rollout or an import is the same picture with another
meaning: every stage has a status of its own (pending, running, succeeded, failed, skipped), a
duration and sometimes a second attempt, and there are no panels. Built on `Stepper` a screen reader
hears tabs that open nothing. `Timeline` has no status, no current item and no row layout.

## Who needs it

The template's deploy page (a rollout's stages) through `app-stage-progress`; any build, import or
order-status screen.

## API

`<p-stage-progress>` here is `<ox-stage-progress>` (class `OxStageProgress`,
`optimus-ext/stage-progress`).

| Input | Type | Default | What |
|---|---|---|---|
| `stages` | `{ id, label, status, durationMs?, attempt?, maxAttempts?, detail? }[]` | `[]` | In order |
| `mode` | `'compact' \| 'expanded'` | `'compact'` | One row, or a vertical list with details |
| `selectable` | `boolean` | `false` | Each stage is a button that sets `selectedId` |
| `selectedId` | `string \| null` | `null` | Two-way |
| `showSummary` | `boolean` | `false` | The line above: "Stage 2 of 4: Rollout, Running". A compact row narrower than 26rem always shows it, in place of its labels |
| `icons` | `Partial<Record<StageStatus, string>>` | `{}` | Icon classes over the default ones |
| `formatDuration` | `(ms) => string` | `1m 24s` | |
| `ariaLabel` | `string \| null` | translation | The list's name |

**Templates:** `oxStageMarker` (what is in the dot) and `oxStageContent` (what is beside it), both
with a `StageView` (`stage`, `index`, `status` in words, `icon`, `duration`, `attempt`, `current`);
also as the inputs `markerTemplate` and `contentTemplate`, for a wrapper.
**Pure, exported:** `stageSummary(stages)`, `stageDuration(ms)`.
**Pass-through sections:** `host`, `root`, `summary`, `list`, `stage`, `step`, `marker`, `content`,
`label`, `meta`, `retry`, `detail`.
**Tokens:** `oxstageprogress.*`: `summary`, `step`, `row`, `marker`, `connector`, `label`, `meta`
and one colour per status.
**Translation:** `oxStageProgressPending|Running|Succeeded|Failed|Skipped|Summary|Attempt`, and
`aria.oxStageProgressLabel`.

## Accessibility

- An ordered list with a name; the stage that matters now is `aria-current="step"`.
- The status is always a word. A done stage with a duration shows the duration and has the word for a screen reader; its check says it on screen.
- Stages are buttons with `aria-pressed` only when `selectable`.
- The turning ring of a running stage stands still with `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/stage-progress`.
- Unit tests in headless Chromium: `stage-progress.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a mode of `Stepper` without panels (an ordered list, a status per step)?
2. Are five statuses enough, or should the status be an open string with an icon and severity map?
