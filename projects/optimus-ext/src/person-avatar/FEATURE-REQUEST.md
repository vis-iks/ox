# Feature request: PersonAvatar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-avatar` draws a circle with a text, an icon or an image. For a person an app still has to work out the
initials, pick a colour, choose between the photo and the letters, catch a photo that does not load, and give
the whole a name for a screen reader. Its smallest size is 2rem, too large for a line of text.

## Who needs it

Every app with people in it: comments, tasks, chats, teams, shared folders. Twelve of the example apps of this
kit had their own.

## API

`<p-person-avatar>` here is `<ox-person-avatar>` (class `OxPersonAvatar`, `optimus-ext/person-avatar`). It draws a
`p-avatar` with `oxNameColor`.

| Input | Type | Default | What |
|---|---|---|---|
| `name` | `string \| null` | `null` | Who it is; without one it is an empty place |
| `image` | `string \| null` | `null` | The address of a photo |
| `initials` | `string \| null` | from the name | Other letters |
| `size` | `'small' \| 'normal' \| 'large' \| 'xlarge' \| string` | `'normal'` | A size of the theme, or any CSS length |
| `decorative` | `boolean` | `false` | For beside the name |

Content goes over the picture: a dot for who is online, a badge. `personInitials(name)` is exported.

**Pass-through sections:** `host`, `root`, `face`.

**Tokens:** `oxpersonavatar.*`: the four sizes and the empty place. The colours are those of `oxnamecolor`.

## Accessibility

- It has `role="img"` with the name, and the name shows on hover.
- With `decorative` it is hidden from a screen reader: beside the written name it would say it twice.
- An empty place says "Nobody yet" (key `oxPersonAvatarNobody` in `translation.aria`).
- The colour is an extra. The letters and the name say who it is.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/person-avatar.ts`: a photo, initials and an empty place, the sizes, and one beside a name with a dot.
- Unit tests in headless Chromium: `person-avatar.test.ts`.

## Open questions for the maintainers

1. Could `p-avatar` take a `name` itself, and work out the letters when there is no image?
