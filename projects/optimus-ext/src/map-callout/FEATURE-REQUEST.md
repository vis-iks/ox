# Feature request: MapCallout

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. A part of `<p-map>`
(`src/map/FEATURE-REQUEST.md`).

## The gap

`Popover` and `Dialog` anchor to an element or the page, not to a point that moves with a map. A map's
popup (MapLibre's own) is a bubble of HTML with its own CSS, no theme, no placement beyond "above".
Pinning a card to a place needs the same maths each time: project the point, put the card above or
below, flip when there is no room, keep it inside the map, point a tail at the place, follow the
camera.

## Who needs it

A place's name and a photo, a stop on a trip, the result of a click on the map, a person in a
group of people on a map.

## API

`<p-map-callout>` here is `<ox-map-callout>` (class `OxMapCallout`, `optimus-ext/map-callout`).
Inside `ox-map` it finds the map; elsewhere give it `map`.

| Input | Type | Default | What |
|---|---|---|---|
| `map` | `MapProjection \| null` | the map around it | `null` hides it |
| `position` | `[lng, lat] \| null` | `null` | The point the tail points at |
| `side` | `'auto' \| 'above' \| 'below' \| 'left' \| 'right'` | `'auto'` | Flips when there is no room |
| `align` | `'auto' \| 'start' \| 'center' \| 'end'` | `'auto'` | Above/below: which way it opens; auto: towards the middle |
| `gap` | `number` | `16` | Pixels between the point and the card |
| `accent` | CSS colour `\| null` | `null` | The frame's colour |
| `variant` | `'card' \| 'bubble'` | `'card'` | A popover's shape, or a rounder speech bubble |
| `width` | CSS length `\| null` | `null` | As wide as its content up to 18rem; never wider than the map less 16 px |
| `interactive` | `boolean` | `false` | Takes the pointer; passive otherwise |
| `closable` | `boolean` | `false` | A close button; Esc closes |
| `open` | `boolean` | `true` | Two-way |

**Outputs:** `onClose`. **Templates:** `oxMapCalloutClose` (the close button; context: its name and
`close()`), also `closeTemplate`; the content is projected.
**Pure, exported:** `placeCallout({ anchor, size, frame, side, align, gap })`.
**Pass-through sections:** `host`, `root`, `body`, `close`.
**Tokens:** `oxmapcallout.*`: `root` (surface, border, radius, shadow and widest, from the popover), `body`, `accent`, `bubble`.
**Translation:** `aria.oxMapCalloutClose`.

## Accessibility

- A passive callout does not take the pointer or the focus: the map under it still works. An
  `interactive` one holds real controls, in the tab order.
- The close button is a button with a name; Esc closes a closable callout, unless something inside
  already used the key.
- The tail is decoration; what the callout is about is in its content, which the page also shows in a
  list or the page itself.
- No motion of its own: it moves with the map.

## Presets

Aura, Lara, Nora and Material, light and dark: surface, border, radius, padding and shadow are those of the theme's popover.

## Demo

- `demos/map-callout.ts`; tests on a real map: `map-callout.test.ts`, the placement maths in `map-callout-model.test.ts`.

## Open questions for the maintainers

1. Should it be an overlay of the map (a CDK overlay) instead of an element in the map's frame?
2. Should the card also take a place from an element (an HTML marker) and not only from a position?
