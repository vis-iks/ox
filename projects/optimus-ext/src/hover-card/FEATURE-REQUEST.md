# Feature request: HoverCard

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Tooltip` (a line of text) and `Popover` (opens on a click and keeps the page behind it). A card that
opens when the pointer rests on a name is neither: it needs a delay, a way for the pointer to cross into it,
Escape, and it must leave the focus alone.

## Who needs it

Issue trackers, chats and wikis (a person, an issue, a page), tables with names of other records.

## API

The directive `pHoverCard` here is `oxHoverCard` (class `OxHoverCard`, `optimus-ext/hover-card`).

| Input | Type | Default | What |
|---|---|---|---|
| `oxHoverCard` | `TemplateRef \| null` | required | What is in the card |
| `oxHoverCardDelay`, `oxHoverCardCloseDelay` | `number` | `400`, `200` | Milliseconds before it opens and closes |

**Outputs:** `onShow`, `onHide`. **Methods:** `show()`, `hide()`; `shown()` says whether it is open.
**Tokens:** `oxhovercard.*`, in `hover-card-tokens.ts`.

## Accessibility

- Meets WCAG 1.4.13: Escape closes it, the pointer can go into it, and it stays until the pointer or focus leaves.
- Opens on keyboard focus too, and describes its element (`aria-describedby`) while it is open.
- It never takes the focus, so what is in it must also be on the page behind the element. A tap does not open it.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `hover-card.test.ts`.

## Open questions for the maintainers

1. A mode of `Popover`, or a directive of its own?
