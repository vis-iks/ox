# Feature request: Story paging

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-galleria` is a picture viewer with thumbnails and arrows. Phone apps page pictures and cards as a
story: a tap on the right half goes on, a tap on the left half goes back, and thin bars along the
top say where you are. Galleria has no such mode, so each app rebuilds the tap zones, the bars, the
arrow keys and the announcement, and gets the clash with buttons and links inside an item wrong.

## Who needs it

Card stacks and onboarding flows of the template: a card with several pictures, a first-run
walkthrough, a recipe step by step.

## API

`<p-galleria oxStoryPaging>` here is the directive `OxStoryPaging` (`optimus-ext/story-paging`)
on an Optimus galleria. It sets the gallery's shape (thumbnails and item arrows off, indicators on
the item at the top) and listens on the host; the items stay the app's `#item` template.

| Input | Type | Default | What |
|---|---|---|---|
| `oxStoryPagingKeyboard` | `boolean` | `true` | Left and right arrow keys page, and the gallery takes focus; off where the arrows mean something else |
| `oxStoryPagingText` | `string \| null` | `null` | The announced position, already translated, with `{n}` and `{count}`; `null` takes Optimus's `translation.aria` |
| `oxStoryPagingSlop` | `number` | `8` | A tap only pages when the pointer moved less than this many pixels |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

Methods: `position()` (1-based, with the count) and `go(1 | -1)` for a control of your own.
`STORY_PAGING_PT` is the `pt` to give the galleria: the bars leave the tab order and the
accessibility tree. `STORY_PAGING_IMPORTS` is the galleria and the directive, for a component's `imports`.

**Classes:** `ox-story-paging` on the host, `ox-story-paging-live` on the live region.

**Tokens:** `oxstorypaging.*`, in `../theme/story-paging-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `padding`, `focusRing.color`
- `bar.height`, `bar.gap`, `bar.borderRadius`, `bar.background`, `bar.activeBackground`

The bars lie over a picture, so they are light in both colour schemes.

## Accessibility

- The page bars are decoration (`aria-hidden`, out of the tab order); the position is said instead.
- A polite live region says "2 / 5" after every page turn, by tap, key or Galleria's own controls.
- The host is one tab stop when the keys are on; Left and Right page, with modifiers and inside a field they do not.
- A tap on a link, a button or a field inside an item belongs to the item, not to the pager.
- The announcement comes from Optimus's translation (`aria.oxStoryPagingPosition`).

## Demo

- The docs' examples: `projects/optimus-ext/demos/story-paging.ts`.
- 8 unit tests in headless Chromium: `story-paging.test.ts`.

## Open questions for the maintainers

1. Should this be a `mode="story"` of `p-galleria` itself, rather than a separate directive?
2. Auto-advance with a timer (stories that move on by themselves) needs pause on hover and focus: in scope, or the app's?
