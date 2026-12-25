# Feature request: AvatarStack

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-avatar-group` makes avatars overlap. How many show, the `+3` for the others and who they are is left to
the app, and so is a name for the group: a screen reader reads loose letters.

## Who needs it

Teams, shared folders, trips, tasks with several people, who has seen something. Five of the example apps of
this kit had their own.

## API

`<p-avatar-stack>` here is `<ox-avatar-stack>` (class `OxAvatarStack`, `optimus-ext/avatar-stack`).

| Input | Type | Default | What |
|---|---|---|---|
| `people` | `{ name, image? }[]` | required | The people, the most important first |
| `max` | `number` | `5` | How many show; the others are counted |
| `size` | as `ox-person-avatar` | `'normal'` | The size of the avatars |
| `decorative` | `boolean` | `false` | For beside text that already names them |

`optimus-ext/presence` is for who has a page open now: each person once, with a ring around whoever is active,
and avatars you draw yourself.

**Pass-through sections:** `host`, `root`, `person`, `more`.

**Tokens:** `oxavatarstack.*`. The ring has the colour of the content; `--ox-avatar-stack-ground` is for another ground.

## Accessibility

- The group is one image whose name is all the names, so a screen reader reads a list of people.
- On hover each avatar shows its name, and the `+3` the names behind it. Where somebody has to be able to look
  them up without a mouse, open a list from it.
- With `decorative` it is hidden from a screen reader.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/avatar-stack.ts`: seven people of which four show, and the sizes.
- Unit tests in headless Chromium: `avatar-stack.test.ts`.

## Open questions for the maintainers

1. Could `p-avatar-group` get a `max`?
