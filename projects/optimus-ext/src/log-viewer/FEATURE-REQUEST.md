# Feature request: LogViewer

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Table` is built for pages of records; a log is a stream of tens of thousands of short lines that
arrive while you read. It needs a virtualized body (only the rows on screen in the page), a follow
mode that stays on the newest line and pauses when you scroll up (with a "5 new" button to jump
back), a level with icon, word and colour, a selection by keyboard like a log console, and search
matches marked in the message. `Table` with `virtualScroll` has none of the follow behaviour or the
level, and every one of these lines is a hand-made cell template.

## Who needs it

The template's Logs page and a task's log on the flow page, through `app-log-viewer`; any
build output, audit trail or live event feed.

## API

`<p-log-viewer>` here is `<ox-log-viewer>` (class `OxLogViewer`, `optimus-ext/log-viewer`).

| Input | Type | Default | What |
|---|---|---|---|
| `entries` | `{ id, time, level, message }[]` | `[]` | Oldest first; extra properties stay on the line |
| `columns` | `{ id, label, value, width?, minWidth?, accent?, sortValue?, filterable? }[]` | `[]` | Between the level and the message |
| `search` | `string` | `''` | Two-way; matches are marked, and with `filterable` only lines that contain it stay |
| `sortable` | `boolean` | `false` | The headings sort: up, down, and back to the order the lines came in |
| `sortField`, `sortOrder` | `string \| null`, `1 \| -1` | `null`, `1` | Two-way, as in `p-table`; `time`, `level`, `message` or a column's `id` |
| `filterable` | `boolean` | `false` | A filter on the level and your columns (values with counts), a search field in the bar |
| `filters` | `Record<string, string[]>` | `{}` | Two-way: the picked values per column |
| `follow` | `boolean` | `true` | Two-way |
| `wrap` | `boolean` | `false` | Two-way: up to three lines per message |
| `selectedId` | `string \| null` | `null` | Two-way |
| `height` | CSS length | `24rem` | Of the scrolling area |
| `showToolbar` | `boolean` | `true` | Follow, wrap and the count |
| `compactBelow` | `number` | `416` | The level is only an icon below this width |
| `formatTime`, `locale`, `timeZone` | | `HH:mm:ss.SSS` | |
| `emptyText`, `ariaLabel` | `string \| null` | translation | |

**Outputs:** `onSelect` (the line).
**Templates:** `oxLogLine` (all the cells of a line) and `oxLogMessage` (the message cell), with a
`LogLineView` (`entry`, `index`, `selected`, `time`, `level` in words, `icon`, `cells`, `segments`);
also as the inputs `lineTemplate` and `messageTemplate`, for a wrapper. `oxLogState` (input
`stateTemplate`) stands in place of the grid, for a skeleton or an error; the bar stays and works.
**Pure, exported:** `filterLogEntries`, `sortLogEntries`, `logFilterOptions`, `logFieldText`, `newestAt`, `highlightSegments`, `matchesQuery`, `formatLogTime`, `moveSelection`,
`logGridTemplate`, `LOG_LEVELS`, `LOG_LEVEL_ICONS`.
**Pass-through sections:** `host`, `root`, `bar`, `search`, `follow`, `wrapToggle`, `clear`, `status`, `live`, `body`,
`grid`, `head`, `heading`, `sort`, `filter`, `panel`, `option`, `optionCount`, `viewport`, `entry`, `time`, `level`, `levelText`, `column`, `message`,
`mark`, `empty`, `jump`, `probe`.
**Tokens:** `oxlogviewer.*`: surface, `line`, `head`, `selected`, `time`, `column`, `match`, a colour
per level (and a background for `warn`, `error` and `fatal`), `status`.
**Translation:** `oxLogViewerFollow|Pause|FollowHint|Wrap|NoWrap|Following|Paused|NewEntries|Empty|NoMatches|ShownOf|InOrder|Search|Clear|HeadTime|HeadLevel|HeadMessage|LevelTrace…LevelFatal`
and `aria.oxLogViewerLabel|FilterBy|FilteredBy`.

## Accessibility

- A `role="grid"` that is one tab stop, with `aria-activedescendant` on the selected row; rows have `aria-rowindex`, `aria-selected`; counts in `aria-rowcount` and `aria-colcount`.
- Arrow keys, Page Up and Down, Home and End move the selection, Enter reports it.
- A sorted heading has `aria-sort`; sorting and filtering are buttons in it, reached with Tab, and a filter button says how many values are chosen.
- The filter is a popover with an Optimus `Listbox`.
- The level is an icon and a word (the word stays in the page when only the icon shows); the follow state is a live status.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/log-viewer`.
- Unit tests in headless Chromium: `log-viewer.test.ts`.

## Open questions for the maintainers

1. A component of its own, or follow mode and a level column as a `Table` mode on top of `virtualScroll`?
2. Is a fixed row height (measured once) enough, or must lines of different heights be virtualized?
