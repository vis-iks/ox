# Feature request: Gantt

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2 (its docs and
`fesm2022`): it has no Gantt, no scheduler and no calendar-scale timeline.

## The gap

`Timeline` is a list of events along a line (vertical or horizontal), with no time scale: its
spacing is even, not proportional to dates. `Table` can be given a column per day, but a bar that
spans columns, dependency arrows, a today line and zoom are all things it cannot draw. A plan with
dated tasks, progress, dependencies and milestones has no component, and the hard parts (dragging a
bar by whole days, scrolling the chart while the names stay put, the arrows' routing, the keyboard
twin of every drag) are the same in every product that needs one.

## Who needs it

The template's tracker timeline (`app-gantt`), any roadmap, release plan or project schedule.

## API

`<p-gantt>` here is `<ox-gantt>` (class `OxGantt`, `optimus-ext/gantt`).

| Input | Type | Default | What |
|---|---|---|---|
| `tasks` | `{ id, label, start, end, group?, progress?, tone?, icon?, statusText?, dependsOn?, milestone? }[]` | `[]` | Epoch ms of local midnight; `end` is the day after the last day |
| `zoom` | `'day' \| 'week' \| 'month' \| 'quarter'` | `'week'` | The scale; a zoom switch is the page's |
| `today` | `number` | now | Where the today line goes |
| `selectedId` | `string \| null` | `null` | The picked task; the parent sets it from `onSelect` |
| `editable` | `boolean` | `true` | Bars drag and resize, the arrow keys change dates |
| `collapsedGroups` | `string[]` | `[]` | Two-way |
| `locale` | `string \| null` | browser | For the scale's and the announcements' dates |
| `ariaLabel` | `string \| null` | translation | The chart's name |

| Output | What |
|---|---|
| `onTaskChange` | `{ id, start, end, kind: 'move' \| 'resize' }`, by pointer or key. The chart never applies it |
| `onSelect` | The `id` of the task that was pressed |

Method: `scrollToToday()`.

**Templates:** `oxGanttBar` (inside a bar; `$implicit` is the task, also `percent`, `width`,
`narrow`, `selected`, `editable`, `startText`, `endText`, `text`), `oxGanttMilestone` (the marker),
`oxGanttLabel` (a row's label cell) and `oxGanttGroup` (a group header's label); also the inputs
`barTemplate`, `milestoneTemplate`, `labelTemplate` and `groupTemplate`, for a wrapper.
**Pure, exported:** `ganttRange`, `ganttX`, `ganttWidth`, `ganttHeader`, `ganttRows`, `shiftTask`,
`dragDays`, `dependencyPath`, `lastDay`, and from `optimus-ext/time-scale` (an entry
without a component that other timelines use too): `timeToX`, `zoomWindow`, `panWindow`,
`clockTicks`, `calendarTicks`, `addDays`, `daysBetween`, `startOfUnit`, …
**Pass-through sections:** `host`, `root`, `scroll`, `sheet`, `head`, `corner`, `scale`, `bands`,
`ticks`, `band`, `bandText`, `tick`, `body`, `probe`, `overlay`, `line`, `arrows`, `arrow`,
`arrowhead`, `today`, `todayLabel`, `row`, `label`, `text`, `status`, `group`, `count`, `track`,
`summary`, `bar`, `progress`, `barText`, `handle`, `milestone`, `diamond`, `after`, `help`, `live`.
**Tokens:** `oxgantt.*`: `label`, `row`, `head`, `corner`, `cell`, `band`, `weekend`, `line`,
`today`, `arrow`, `bar`, `summary`, `milestone`, `after`.
**Translation:** `oxGanttTasks|Today`, and `aria.oxGanttLabel|BarLabel|MilestoneLabel|KeyboardHelp|Moved`.

Imports no Optimus component: it is bars, lines and an SVG.

## Accessibility

- The chart is a focusable `group` (the arrow keys scroll it); each bar and milestone is a `button`
  with `aria-pressed` and a name that says its dates, progress and status ("Build: Apr 15 to Apr 24,
  40% done. Running"); each group header is a button with `aria-expanded`.
- Every drag has a key path: arrows move the focused bar by a step (a day, or a week when zoomed out),
  Shift+arrows change its end, Enter selects. A change is announced in a polite live region.
- The status is a word in the bar's name as well as colour and icon.
- The scale is hidden from assistive technology (the bars say their own dates).
- Keys pressed inside a control in a slot are left to that control.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/gantt`.
- Unit tests in headless Chromium: `gantt.test.ts`, `gantt-model.test.ts`, `time-scale.test.ts`.

## Open questions for the maintainers

1. Own component, or an extension of `Timeline` with a time scale?
2. Dependencies other than finish-to-start, baselines and resource rows: wanted, or a template
   (`oxGanttBar`) for them?
3. Should `time-scale` become a shared entry, as the other timelines (an event timeline, a trace)
   need the same maths?
