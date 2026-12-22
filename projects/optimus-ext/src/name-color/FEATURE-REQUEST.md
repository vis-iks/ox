# Feature request: Avatar `nameColor`

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-avatar` has one colour for everyone (`avatar.background`, `avatar.color`). A list of people
whose avatars are all grey cannot be told apart at a glance. Most apps pick a colour from the
name, so the same person has the same colour everywhere; each rebuilds the hash, the palette and
the light and dark mixing. Optimus has the palette and the presets; it should own the mapping.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on every page that lists
people (mail, chat, meetings, reviews, wiki history, patients, talent), and a call tile, a cursor
and a lane use the same colour (`nameColorHue`).

## API

`<p-avatar [oxNameColor]="name">` (directive `OxNameColor`, `optimus-ext/name-color`).
In Optimus the input would be `nameColor` on `Avatar`.

| Input | Type | Default | What |
|---|---|---|---|
| `oxNameColor` | `string \| null` | `null` | The text the colour is picked from; none leaves the avatar as it is |

`nameColorHue(name)` returns the hue (`'blue' | 'green' | 'amber' | 'pink' | 'violet' | 'cyan'`),
the same one every time (a 31-multiplier hash).

**Classes:** `ox-name-color` and `ox-name-color-<hue>` next to `p-avatar`. The hue class sets
`--ox-name-color`, which a ring or a cursor can read to match.

**Tokens:** `oxnamecolor.*`, in `../theme/name-color-tokens.ts`:
- `tint` (16%) and `ink` (40%): how far the hue is mixed into the background and into the text colour;
- `blue.color` ... `cyan.color`: the six hues, each `{blue.500}` and so on, so a preset can swap the palette.

## Accessibility

- The tint is faint and the text mostly the preset's text colour, so initials keep WCAG AA contrast
  on the tint in light and dark.
- Colour is not the only carrier: the name stays the accessible name (`ariaLabel`), and the
  initials are shown.

## Presets

Aura, Lara, Nora and Material, light and dark, because the hues are the preset's own palette.

## Demo

- The template's Widget Lab: `/widgets/components/avatar`.
- 3 unit tests in headless Chromium: `name-color.test.ts`.

## Open questions for the maintainers

1. A `nameColor` input on `Avatar`, or a directive as here?
2. Six hues, or a palette the preset chooses (`nameColor.palette`)?
3. Should `AvatarGroup` and `Chip` take it as well?
