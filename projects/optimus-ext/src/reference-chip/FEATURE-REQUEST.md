# Feature request: ReferenceChip

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A link in a text to an issue, a task or a document says more with its state: open, merged, closed. `Chip` is no link and
stands outside a line of text, and `Tag` holds a word.

## Who needs it

Issue trackers, chats, wikis and release notes.

## API

The directive `pReferenceChip` here is `oxReferenceChip` (class `OxReferenceChip`, `optimus-ext/reference-chip`).

| Input | Type | Default | What |
|---|---|---|---|
| `label` | `string` | required | The title; cut when it does not fit |
| `number` | `string \| null` | `null` | `#42` |
| `icon`, `severity` | | `null`, `secondary` | What it is, and in which colour |
| `status` | `string \| null` | `null` | The state in words |

It is a component on your own `a` or `button`, so routing stays yours.
**Tokens:** `oxreferencechip.*`, in `reference-chip-tokens.ts`.

## Accessibility

- `status` is read before the title, so the state is not in the colour alone.
- It is a link or button of the page, with its focus ring.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `reference-chip.test.ts`.

## Open questions for the maintainers

1. An inline, linkable variant of `Chip`?
