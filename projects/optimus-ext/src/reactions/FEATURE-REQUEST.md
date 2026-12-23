# Feature request: Reactions

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Chip` (a label that can be removed), `Rating` and `ToggleButton`, and nothing for emoji
reactions: small toggles with a count, where pressing your own takes it back, and a button that opens a
few emoji to add one.

## Who needs it

Chats, comments, posts, announcements and release notes. Nothing in it knows about messages.

## API

`<p-reactions>` here is `<ox-reactions>` (class `OxReactions`), and `<p-reaction-picker>` is
`<ox-reaction-picker>` (class `OxReactionPicker`), both in `optimus-ext/reactions`.

| Input | On | Type | Default | What |
|---|---|---|---|---|
| `reactions` | both | `{ emoji, count, mine, people? }[]` | `[]` | The picker marks the viewer's own |
| `options` | picker | `string[]` | five emoji | What it offers |
| `disabled` | both | `boolean` | `false` | |

**Outputs:** `onReact` (`{ emoji, on }`) on both.
**Pure, exported:** `withReaction` (the list after a press), `hasReacted`.
**Pass-through sections:** `host`, `root`, `chip`, `count`; the picker has `host`, `root`, `button`,
`options`, `option`.
**Tokens:** `oxreactions.*`: gap, chip, option, focus ring.
**Translation:** `aria.oxReactionsLabel`, `aria.oxReactionsReaction` (`{emoji}`, `{count}`) and
`aria.oxReactionsReact`.

## Accessibility

- The row is a `role="group"` with a name. Each reaction is a button with `aria-pressed` and its count in its name.
- The picker's button says that it opens a dialog; the emoji in it are buttons with `aria-pressed`.
- Who reacted is in the `title`, so it shows on hover only: show the names in the page as well where they matter.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `reactions.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a selectable `Chip` with a count?
