# Feature request: MapFollow

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Optimus has no map;
this is the "follow me" button a navigation or tracking map needs, built from `Button`.

## The gap

Keeping a moving point in the middle of a map is three small problems that every page gets slightly
wrong: asking the browser for the device's position at page load instead of at a press; following until
the viewer drags the map away and then *not* fighting them (and offering a way back); and saying, in
words, that the position is blocked or unavailable instead of a button that does nothing.

## Who needs it

A map that shows the viewer (a hiking or cycling map) or a moving thing (a bus, a delivery, a runner).

## API

`<ox-map-follow>` (class `OxMapFollow`, `optimus-ext/map-follow`), inside `ox-map` (or any
provider of `OX_MAP`: it centres the map and hears the drag through it).

| Input | Type | Default | What |
|---|---|---|---|
| `position` | `LngLat \| null` | not set | The moving thing to follow. Not set: the device's own, asked for only after a press; `null` is a thing with no position yet |
| `heading`, `accuracy` | `number \| null` | `null` | Degrees from north, and the radius in metres; the beam and the circle |
| `state` | `'off' \| 'following' \| 'paused'` | `'off'` | Two-way. A drag pauses; a press on a paused button resumes |
| `headingUp` | `boolean` | `false` | While following, the map turns so the heading points up |
| `followZoom` | `number` | `16` | The zoom it goes to when following starts, at least |
| `inset` | `MapInset` | none | Pixels covered by panels: the position is kept in the middle of the rest |
| `showDot`, `showAccuracy`, `showBeam` | `boolean` | `true` | What is drawn on the map |
| `iconTemplate` | `TemplateRef` | `null` | The slot below, as an input for a wrapper |

| Output | Payload | When |
|---|---|---|
| `onFix` | `DeviceFix` | The device reported its position |
| `onProblem` | `'denied' \| 'unavailable' \| 'timeout' \| 'unsupported'` | The device's position is not available; following stops, and the reason is shown next to the button |

**Templates:** `oxMapFollowIcon` (a `MapFollowView`: `state`, `icon`, `label`).
**Pure, exported:** `nextFollowState`, `followFeatures`, `beamRing`, `shouldTurn`, `zoomBucket`; in `geo`
`locateDevice`, `watchDevice`, `deviceProblemOf`.
**Pass-through sections:** `host`, `root`, `card`, `button`, `stop`, `problem`.
**Tokens:** `oxmapfollow.*`: `root`, `card`, `button`, `active`, `problem`, and the map's `dot`, `accuracy` and `beam` colours.
**Translation:** `oxMapFollowResume`, `oxMapFollowDenied|Unavailable|Timeout|Unsupported`, and under `aria` `oxMapFollowFollow|Following|ResumeLabel|Stop`.

## Accessibility

- A toggle button with `aria-pressed` and a name for each state ("Follow my location", "Following my location; press to stop", "Resume following my location"); while paused the word "Resume" is visible, and Stop is a button of its own.
- The browser is asked for the position only when the viewer presses the button, never on load.
- A refusal is a visible sentence in a `status` region ("Location is blocked: allow it for this site..."), not a silent failure.
- The viewer's drag always wins: following pauses, and nothing moves the map until "Resume".
- Turning the map uses short animations that are instant with `prefers-reduced-motion` (the map's own rule).

## Presets

Aura, Lara, Nora and Material, light and dark; the dot, circle and beam colours are tokens resolved for the map.

## Demo

- Unit tests in headless Chromium: `map-follow.test.ts`.

## Open questions for the maintainers

1. Should the map-facing parts (centre, drag detection, turn) be a small adapter interface, so the same button works with any map library?
2. Is a "paused" state with a visible Resume the right default over silently stopping?
