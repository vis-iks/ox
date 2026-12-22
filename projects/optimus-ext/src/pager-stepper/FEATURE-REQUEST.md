# Feature request: PagerStepper

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Paginator` pages a long list (first, last, page links, rows per page). Nothing steps through a
handful of versions of one thing: "previous, 2 of 3, next", hidden while there is only one. It is
what chat apps show after "Regenerate" and what a document shows for its drafts.

## Who needs it

The sample apps of the template that this extension kit belongs to use it for the answers to one
prompt after Regenerate, the drafts of a document and the branches of a conversation.

## API

`<p-pager-stepper>` here is `<ox-pager-stepper>` (class `OxPagerStepper`, `optimus-ext/pager-stepper`).

| Input | Type | Default | What |
|---|---|---|---|
| `index` | `number` | `0` | The version shown, from 0 |
| `total` | `number` | `0` | How many there are; hidden below 2 |
| `label` | `string` | `''` | What is switched (`Response`): the group's name and part of the buttons' |
| `previousLabel`, `nextLabel`, `positionLabel` | `string \| null` | `null` | Already-translated replacements for the default texts |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onChange` | `number` | Another version was asked for, always within 0 … total − 1 |

It is controlled: the caller moves `index`. Left and Right arrows step too.

**Pass-through sections:** `host`, `root`, `button` (both; the `p-button` root), `position`.

**Classes:** `ox-pager-stepper` on the root; `ox-pager-stepper-button`, `ox-pager-stepper-position`.

**Tokens:** `oxpagerstepper.*`, in `../theme/pager-stepper-tokens.ts`.
- `root.gap|color|fontSize`, `position.minWidth`
- `button.size|iconSize|hoverBackground|hoverColor|disabledOpacity`

## Accessibility

- The root is `role="group"` named by `label`; the position is `aria-live="polite"`.
- Each button is a `p-button` with an accessible name ("Previous Response").
- Texts: `translation.aria.oxPagerStepperPrevious` and `oxPagerStepperNext` (`{what}`), and the top-level
  `translation.oxPagerStepperPosition` (`{n}`, `{total}`). They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: the version-switcher story.
- Unit tests in headless Chromium: `pager-stepper.test.ts`.

## Open questions for the maintainers

1. Should this be a mode of `Paginator` (a `stepper` template) rather than a component?
2. A visible text under the top level of `translation` (`oxPagerStepperPosition`): is there a better home, as the `Translation` type has no catch-all key?
