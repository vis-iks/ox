# Feature request: Tour

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no product tour or walkthrough. Popover points at one element and Dialog dims the page,
but neither steps through several parts of a page, cuts out the part it explains, or moves focus
and announcements along with the steps. Every app draws its own, usually without dialog semantics.

## Who needs it

The template's sample apps use it in 4 places:
- Atlas and Canvas: a "take the tour" action in the help menu;
- the shell's search highlight: a spotlight on a found control, without a card;
- the Widget Lab story.

## API

`<p-tour>` here is `<ox-tour>` (class `OxTour`, `optimus-ext/tour`).

| Input | Type | Default | What |
|---|---|---|---|
| `steps` | `{ target?, title, text }[]` | `[]` | Stops in order; `target` is a CSS selector, none centres the card |
| `open` (model) | `boolean` | `false` | Whether it runs; opening starts at the first step |
| `showCard` | `boolean` | `true` | Without it only the part is highlighted; a click or Escape dismisses |
| `blocking` | `boolean` | `true` | Block the page under the card |
| `keyHints` | `boolean` | `false` | Show `←` `→` and `Esc` with `ox-kbd` |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onFinish` | `{ index }` | *Done* on the last step |
| `onStepChange` | `{ index }` | *Next*, *Back* or an arrow key |
| `onClose` | `{ index }` | Closed any way |

**Pass-through sections:** `host`, `root`, `layer`, `catch`, `mask`, `spot`, `card`, `count`, `title`, `text`, `hints`, `actions`.

**Classes:** `ox-tour`, `ox-tour-layer`, `ox-tour-catch`, `ox-tour-mask`, `ox-tour-spot`, `ox-tour-card`, `ox-tour-count`, `ox-tour-title`, `ox-tour-text`, `ox-tour-hints`, `ox-tour-actions`, `ox-tour-live`.

**Tokens:** `oxtour.*` in `../theme/tour-tokens.ts`: `mask.background`, `spot.*`, `card.*` (from `overlay.popover.*`, so the card looks like a Popover), `count`, `title`, `text`, `hints`. Semantic tokens only.

**Strings:** top-level `oxTourStep` (`{n} of {total}`), `oxTourNext`, `oxTourBack`, `oxTourSkip`, `oxTourDone`, `oxTourHintMove`, `oxTourHintClose`; spoken: `aria.oxTourAnnouncement` (`Step {n} of {total}: {title}`).

## Accessibility

- The card is a `dialog` named by its title (`aria-labelledby`): modal (`aria-modal="true"`, focus kept in the card) while `blocking` holds the page, non-modal when `blocking` is off.
- Focus moves to the card on open and returns to the opener on close; Tab cycles inside the card while the page is blocked.
- Escape closes; `→`/Enter next, `←` back.
- Each step is announced through a polite live region.
- The spotlight's transition is off under `prefers-reduced-motion`.

## Demo

- Widget Lab: `/widgets/components/tour`; 9 unit tests in headless Chromium: `tour.test.ts`.

## Open questions for the maintainers

1. Built on the CDK overlay (an Optimus peer); should it share Popover's overlay service instead?
2. Should `steps` take a template per step for richer content?
