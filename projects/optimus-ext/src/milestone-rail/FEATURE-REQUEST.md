# Feature request: MilestoneRail

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `p-timeline` (a list of events along a line, one after another, with no date scale)
and `p-steps` (a fixed sequence). Neither places items by date, groups them in rails (one per
product or team), marks today or counts what is done. A release plan or roadmap needs exactly that.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on the Tracker boards
page (release milestones per team).

## API

`<p-milestone-rail>` here is `<ox-milestone-rail>` (class `OxMilestoneRail`, `optimus-ext/milestone-rail`).

| Input | Type | Default | What |
|---|---|---|---|
| `milestones` | `Milestone[]` | `[]` | `{ id, label, date, group?, state, progress?, detail? }`; `date` is epoch ms |
| `today` | `number` | now | Epoch ms for the today mark |
| `selectedId` | `string \| null` | `null` | The picked milestone |
| `ariaLabel` | `string` | `''` | The accessible name |
| `formatter` | `(date: number) => string` | `Intl.DateTimeFormat` | How a date reads |
| `locale` | `string` | the browser's | The default formatter's language |

`state` is `done`, `on-track`, `at-risk`, `missed` or `planned`.

| Output | Payload | When |
|---|---|---|
| `onSelect` | `{ originalEvent, id }` | Click, Enter or Space on a milestone |

`pt`, `dt` and `unstyled` come from `BaseComponent`. The layout (`milestoneLanes`) is exported and pure.

**Pass-through sections:** `host`, `root`, `scroll`, `sheet`, `today`, `todayLabel`, `lane`, `laneHead`,
`laneName`, `laneCount`, `rail`, `line`, `point`, `dot`, `card`, `name`, `meta`, `progress`.

**Classes:** `ox-milestonerail` on the root and `-scroll`, `-sheet`, `-today`, `-lane`, `-rail`,
`-line`, `-point` (`-point-above`, `-point-below`, `-point-selected`, `-state-<state>`), `-dot`,
`-card`, `-name`, `-meta`, `-progress` on the parts.

**Tokens:** `oxmilestonerail.*`, in `../theme/milestone-rail-tokens.ts`.
- `point.width`, `rail.height`, `card.width`, `card.border.radius`
- per colour scheme: `done`, `on.track`, `at.risk`, `missed`, `planned`, `today` (each `.color`),
  `muted.color`, `line.color`, `line.past.color`, `lane.border.color`, `card.*`, `focus.ring.color`

## Accessibility

- A `listbox` of `option`s in `group`s per rail; one tab stop (roving `tabindex`).
- Arrow keys move through the milestones lane by lane, Home and End jump, Enter and Space pick.
- State is an icon, its name and a colour, never colour alone. Each option's name reads label,
  date, state and progress.
- The texts are keys of Optimus's translation: top-level `oxMilestoneRailToday`, `...Ungrouped`,
  `...DoneCount`, `...State{Done,OnTrack,AtRisk,Missed,Planned}`, and `aria.oxMilestoneRailProgress`.
- Smooth scroll only without `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/milestone-rail`.
- Unit tests in headless Chromium: `milestone-rail.test.ts`, `milestone-rail-layout.test.ts`.

## Open questions for the maintainers

1. Is a dated rail in scope, or should `p-timeline` get a date scale and groups?
2. The texts are read from the translation with a cast; should `Translation` get a group?
3. The states are fixed to five; should they be severities (`success`, `warn`, `danger`) instead?
