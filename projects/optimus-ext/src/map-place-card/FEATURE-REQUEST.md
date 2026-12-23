# Feature request: MapPlaceCard

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Belongs to `Map`.

## The gap

Every map ends in a place: a popup on the map, a card in a side panel. Optimus has `Card`, which is
a frame, and nothing that knows what a place needs: an address, coordinates that can be copied,
how far it is, facts with links, a picture, a few labelled actions and the rest behind a menu, a
skeleton while it loads, and the odd case of a bare point on the map that has no name yet.

## Who needs it

Store locators, listings, trip planners, any map where a click shows something.

## API

`<p-map-place-card>` here is `<ox-map-place-card>` (class `OxMapPlaceCard`,
`optimus-ext/map-place-card`). It fetches and stores nothing.

| Input | Type | Default | What |
|---|---|---|---|
| `place` | `MapPlace \| null` | `null` | `null` shows the skeleton |
| `mode` | `'compact' \| 'full'` | `'full'` | A popup, or a panel (with the photo) |
| `loading`, `lookingUp` | `boolean` | `false` | A skeleton for the card, or only the address line |
| `point` | `boolean` | `false` | A bare point: "Dropped pin", and "What's here?" |
| `addressNote` | `string \| null` | | Under the address |
| `facts` | `{ icon, text, href? }[]` | `[]` | |
| `actions` | `{ id, label, icon?, primary?, disabled?, href? }[]` | `[]` | Primary ones as buttons, the first the strongest, the rest in a menu. In `full` they are tiles under the name |
| `maxPrimary` | `number` | `3` | |
| `photo`, `photoAlt` | `string` | | |
| `showCoordinates`, `closable`, `showDetails` | `boolean` | `true`, `false`, `true` | |
| `sectionsTemplate` | `TemplateRef` | | `oxMapPlaceCardSections` as an input |

**Outputs:** `onAction`, `onClose`, `onDetails`, `onWhatsHere`, `onCopy` (the copied text).
**Templates:** `oxMapPlaceCardSections` (the place and the mode).
**Pure, exported:** `splitActions`, `coordinateText`.
**Pass-through sections:** `host`, `root`, `photo`, `head`, `icon`, `heading`, `title`, `subtitle`,
`tools`, `body`, `fact`, `lines`, `note`, `coordinates`, `skeleton`, `sections`, `actions`, `hidden`.
**Tokens:** `oxmapplacecard.*`: `root`, `icon`, `title`, `fact`, `meta`, `section`, `actions`.
**Translation:** `oxMapPlaceCardPoint|WhatsHere|NoAddress|Away|MoreLabel`, and
`aria.oxMapPlaceCardMore|Close|Details|Copy|Copied|Looking|Loading`.

## Accessibility

- The title is a heading; a place with an `href` makes it a real link.
- Every icon-only button has a name; copying changes the button's name to "Coordinates copied".
- The skeleton is a busy status with a name, the address lookup its own status.
- A link action is an `<a>`: a modified click opens it elsewhere, a plain click is `onAction`.
- Nothing is told by colour alone; the place's colour is only the icon's disc.

## Presets

Aura, Lara, Nora and Material, light and dark, through semantic tokens only.

## Demo

- `demos/map-place-card.ts`; tests: `map-place-card.test.ts`.

## Open questions for the maintainers

1. Is "primary actions as buttons, the rest in a menu" something `Card` footers should offer on their own?
2. Should the copy button use a shared clipboard helper with an announcement of its own?
