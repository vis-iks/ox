# Feature request: OpeningHours

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has nothing for the hours of a place. Everybody who shows a shop, a museum, a clinic or a
help desk writes it again, and most get the same things wrong: a break at noon, a bar that closes
after midnight, a holiday, and "opens Monday" on a Saturday evening.

## Who needs it

Store finders, booking and travel sites, municipal and health desks, delivery and pick-up points, and
any contact page that says when somebody answers.

## API

`<p-opening-hours>` here is `<ox-opening-hours>` (class `OxOpeningHours`, `optimus-ext/opening-hours`).

| Input | Type | Default | What |
|---|---|---|---|
| `hours` | `OpeningSpan[]` | required | `{ days, from, to }`: 0 is Sunday; a `to` before `from` is after midnight |
| `exceptions` | `OpeningException[]` | `[]` | Days that differ: closed, or other hours |
| `now` | `Date \| null` | the clock | The moment to look at, in the time of the place |
| `expanded` | `boolean` | `false` | The hours of all days show; two-way |
| `collapsible` | `boolean` | `true` | The line is a button that opens the hours |
| `soon` | `number` | `60` | Minutes before a change that it says *Closes soon* or *Opens soon* |
| `firstDay` | `number` | `1` | The day the list begins with |
| `locale` | `string` | the browser's | The language of the days and times |

`openingSpansOn`, `openingStateAt` and `isOpenDuring` are exported: a planner can ask the same questions
without drawing anything.

**Pass-through sections:** `host`, `root`, `summary`, `state`, `detail`, `icon`, `week`, `day`, `time`.

**Tokens:** `oxopeninghours.*`. The three states are severity colours per colour scheme, always with a word.

## Accessibility

- The line is a button with `aria-expanded`; its name is what it says: "Closed opens Tuesday at 10:00".
- The state is a word as well as a colour.
- The hours are a description list with a name (key `oxOpeningHoursWeek` in `translation.aria`): a screen reader reads each day with its hours.
- The turn of the chevron is off under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/opening-hours.ts`: a museum, a shop with a break, a bar that closes after midnight, and a holiday.
- Unit tests in headless Chromium: `opening-hours.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. Should it read the `openingHours` strings of schema.org (`Mo-Fr 09:00-17:00`) as well?
