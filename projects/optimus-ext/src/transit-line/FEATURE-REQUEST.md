# Feature request: TransitLine

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Anything about public transport names lines: "tram 2", "Intercity", "metro E". Travellers know them by the
vehicle's icon and a colour, and Optimus has neither the icons (its icon font has a car and a truck) nor a tag
that picks its colour from the kind of vehicle or from the timetable. A time with its delay and a platform that
changed are the two other things every such page draws again.

## Who needs it

Journey planners, station screens, event and hotel pages that say how to get there, travel bookings and
location histories. The other transit components here (`journey-card`, `journey-timeline`,
`departures-board`, `map-vehicles`) are made from these three.

## API

`<p-transit-line>` here is `<ox-transit-line>` (class `OxTransitLine`, `optimus-ext/transit-line`), with
`<ox-transit-time>` (`OxTransitTime`) and `<ox-transit-platform>` (`OxTransitPlatform`) in the same entry.

| Input of `ox-transit-line` | Type | Default | What |
|---|---|---|---|
| `mode` | `'train' \| 'metro' \| 'tram' \| 'bus' \| 'ferry' \| 'plane' \| 'walk' \| 'bike' \| 'run' \| 'car' \| 'other'` | required | Picks the icon and the colour |
| `line` | `string \| null` | `null` | The line's name; the vehicle's without one |
| `color`, `textColor` | `string \| null` | `null` | The line's own, as GTFS gives them (`1C9AD6`); without `textColor` black or white |
| `size` | `'small' \| 'normal'` | `'normal'` | |
| `iconOnly` | `boolean` | `false` | No word when there is no line |
| `cancelled` | `boolean` | `false` | Struck through, without its colour |

| Input of `ox-transit-time` | Type | Default | What |
|---|---|---|---|
| `time` | `{ planned: string, delay?: number \| null }` | required | The time as it is shown, and the minutes late |
| `cancelled` | `boolean` | `false` | |

| Input of `ox-transit-platform` | Type | Default | What |
|---|---|---|---|
| `platform` | `string` | required | Where it leaves from now |
| `planned` | `string \| null` | `null` | Struck through beside it when it is another one |
| `showLabel` | `boolean` | `false` | The word "Platform" in front |

**Pure, exported:** `TRANSIT_MODES`, `TRANSIT_GLYPHS` (the icons as path data, also for a map), `isTransitMode`,
`delayText`, `trackChanged`, `durationText`, `transitColor`, `transitInk`, `readTransitTexts`. The icon alone is
`svg[data-p-icon="ox-transit-mode"]`.
**Pass-through sections:** `host`, `root`, `icon`, `name`; the time's `host`, `time`, `planned`, `delay`; the
platform's `host`, `platform`, `label`, `was`, `number`.
**Tokens:** `oxtransitline.*`: a `background` and `color` per mode, `cancelled`, `late`, `early`, `platform`, `changed`.
**Translation:** the names of the modes, `oxTransitPlatform`, `oxTransitMinutes`, `oxTransitHours`; read aloud only
and so under `aria`: `oxTransitLate`, `oxTransitEarly`, `oxTransitCancelled`, `oxTransitPlatformWas`, `oxTransitTo`.

## Accessibility

- The icon is hidden and the vehicle's name is read before the line ("Tram 2"), also with `iconOnly`.
- "+4" is read as "4 minutes late"; a changed platform as "Platform 12, was 11"; a cancelled line or time says so.
- The colour never says anything alone: each vehicle has its own icon, and a delay its number.
- Mode colours are pairs with at least 4.5:1. On a line's own colour the text is black or white, whichever reads best.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- `demos/transit-line.ts`; tests: `transit-line.test.ts`.

## Open questions for the maintainers

1. Should the icons go into `@openng/icons`?
2. The mode colours are not severities, so amber and blue are among them. Is a set of categorical colours in the presets the better place?
