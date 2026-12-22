# Feature request: LogConsole

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A build or release run is a list of steps, each with a status, a duration and its own output, and
that output has terminal colour codes in it. Nothing in Optimus shows that: `Accordion` has no status
or duration and no search across panels, `Terminal` (a command prompt) does not fold, and no
component turns ANSI colours into theme colours. Raw colour codes in a `<pre>` show as noise, and
fixed colours break dark mode and every preset.

## Who needs it

The template's deploy page (the log of a rollout), through `app-log-console`; any CI run page,
import job, migration or batch report.

## API

`<p-log-console>` here is `<ox-log-console>` (class `OxLogConsole`, `optimus-ext/log-console`).

| Input | Type | Default | What |
|---|---|---|---|
| `steps` | `{ id, name, status, durationMs, lines: { time?, text }[] }[]` | `[]` | `status` is pending, running, success, failed or skipped |
| `autoScroll` | `boolean` | `true` | Two-way; scrolling up turns it off, reaching the end turns it on |
| `search` | `string` | `''` | Two-way; steps with matches open, matches are marked |
| `height` | CSS length | `24rem` | |
| `formatTime`, `locale`, `timeZone` | | `HH:mm:ss` | |
| `formatDuration` | `(ms) => string` | `3 m 07 s` | |
| `icons` | `Partial<Record<status, string>>` | pi icons | |
| `ariaLabel` | `string \| null` | translation | |

**Templates:** `oxLogConsoleHead` (a step's header) and `oxLogConsoleLine` (a line), with a
`ConsoleStepView` (`step`, `status` in words, `icon`, `matches`, `duration`, `open`) and a
`ConsoleLineView` (`step`, `number`, `line` with `spans`, `plain`, `time`); also as the inputs
`headTemplate` and `lineTemplate`, for a wrapper. `oxLogConsoleState` (input `stateTemplate`) stands in
place of the steps, for a skeleton or an error; the bar and the search stay. `searchDebounce` (250 ms)
delays a typed search.
**Pure, exported:** `parseAnsi(line)` (SGR colours, bold, dim, italic, underline and reset; other
escapes dropped), `stripAnsi`, `formatStepDuration`, `formatConsoleTime`, `opensByItself`.
**Pass-through sections:** `host`, `root`, `bar`, `search`, `matches`, `autoScroll`, `screen`,
`step`, `head`, `chevron`, `statusIcon`, `name`, `status`, `badge`, `duration`, `lines`, `line`,
`number`, `time`, `text`, `span`, `mark`, `empty`.
**Tokens:** `oxlogconsole.*`: surface, `screen`, `head`, `line`, `match`, one colour per status and
one per ANSI colour (`ansi.red.color` …).
**Translation:** `oxLogConsolePlaceholder|Matches|AutoScrollOn|AutoScrollOff|NoOutput|Empty|Pending|Running|Success|Failed|Skipped`
and `aria.oxLogConsoleLabel|Search`.

## Accessibility

- Each step is a native `details` with a `summary`, so it opens with Enter and Space and is announced as expanded or collapsed.
- The status is an icon and a word, never colour alone; the match count is a live status.
- The console is one scrollable region with a name and a tab stop; the spinning icon stands still with `prefers-reduced-motion`.
- ANSI colours map to theme tones, so contrast follows the preset in light and dark.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/log-console`.
- Unit tests in headless Chromium: `log-console.test.ts`.

## Open questions for the maintainers

1. A component of its own, or ANSI parsing as a utility and a status per `Accordion` panel?
2. Is the 8-colour set enough, or should 256-colour and true-colour codes map to the nearest tone?
