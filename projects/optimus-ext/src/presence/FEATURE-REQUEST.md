# Feature request: AvatarGroup `presence`

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-avatar-group` stacks the avatars you give it. For "who is here" it has no help for the three
things every app builds: listing each person once (the same person in two tabs), folding the rest
into a `+3` that says who they are, and marking who is active now with a ring.

## Who needs it

The sample apps of the template that this extension kit belongs to show it on collaborative pages
(the editor, a meeting lobby, a shared document): a ring means a caret is in the text now.

## API

`<p-avatar-group [oxPresence]="people" #presence="oxPresence">` (directive `OxPresence`,
`optimus-ext/presence`). In Optimus the inputs would be `presence` and `presenceMax`.

| Input | Type | Default | What |
|---|---|---|---|
| `oxPresence` | `{ id, name, active? }[]` (more fields allowed) | required | Whoever is here; a repeated `id` counts once |
| `oxPresenceMax` | `number` | `5` | How many show before the rest fold into `+N` |

On the exported instance: `shown()`, `hidden()`, `unique()`, `moreLabel()` (`+3`), `moreSummary()`
("3 more: Ada, Grace, Linus"), `label()`, `moreClass`, and `itemClass(person)` (the ring when
`active`). The group's content stays the app's: it loops over `shown()` with its own avatars, so
nothing in Optimus's template changes.

**Classes:** `ox-presence` on the group; `ox-presence-item`, `-active` and `-more` for the parts.
A ring takes its colour from `--ox-presence-color` on the item when set.

**Tokens:** `oxpresence.*`, in `../theme/presence-tokens.ts`:
- `gap`;
- `ring.color`, `ring.width`, `ring.offset`, `ring.offsetColor`;
- `more.minWidth`, `more.padding`, `more.background`, `more.color`, `more.fontSize`, `more.fontWeight`.

## Accessibility

- The group is `role="group"` named "People here: 4"; the `+N` has the names as its accessible
  name and its tooltip.
- The ring is a shape, not only a colour change, and the app also puts "editing now" in the
  person's own name.
- Texts are keys of `translation.aria`: `oxPresenceLabel` (`{count}`) and `oxPresenceMore`
  (`{count}`, `{names}`). They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, from semantic tokens.

## Demo

- The template's Widget Lab: `/widgets/components/presence-strip`.
- 4 unit tests in headless Chromium: `presence.test.ts`.

## Open questions for the maintainers

1. Should the group render the avatars and the `+N` itself (an `items` input and a template), instead of a model the app loops over?
2. Is a ring on `Avatar` (`active`) a better home than the group's item wrapper?
3. Person names in the `+N`: a tooltip, or a popover?
