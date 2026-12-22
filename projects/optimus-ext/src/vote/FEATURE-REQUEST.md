# Feature request: Vote

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has `Rating` (a value on a scale) and `ToggleButton`, but no up/down vote with a score
between the arrows, as forums, feeds and comment threads draw it. It is two toggles around a live
number, with the rule that pressing your own vote again takes it back.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in:
- the forum (Forum): post cards in the feed, the post page and every comment in a thread;
- any app with a feed of posts or comments (it is a social-kit atom).

## API

`<p-vote>` here is `<ox-vote>` (class `OxVote`, `optimus-ext/vote`).

| Input | Type | Default | What |
|---|---|---|---|
| `score` | `number` | `0` | The score with the viewer's vote already in it |
| `vote` | `-1 \| 0 \| 1` | `0` | The viewer's vote |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | |
| `disabled` | `boolean` | `false` | |
| `formatter` | `(score, compact) => string` | `Intl.NumberFormat` | How the score reads: compact on screen, exact in the name |
| `locale` | `string` | the browser's | The default formatter's language |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onVote` | `{ originalEvent, vote }` | An arrow was pressed; `vote` is `1`, `-1`, or `0` when the viewer took theirs back |

It is controlled and optimistic by design: it shows `score` and `vote` as given and never changes
them itself; the caller stores the vote and passes the new score straight back, so the number moves
on the click. (A `model()` for `vote` was left out: it would move the arrow without the score.)
The click is stopped and its default prevented, so a vote inside a link-covered card doesn't open it.

**Pass-through sections:** `host`, `root`, `button` (both arrows; the `p-button` root), `score`.

**Classes:**
- `ox-vote` on the root, plus `ox-vote-horizontal`;
- `ox-vote-button` with `-up` or `-down`, and `-active` when that vote stands;
- `ox-vote-score`, plus `-up` or `-down` for a standing vote.

**Tokens:** `oxvote.*`, in `../theme/vote-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.gap`, `root.minWidth`, `horizontal.padding|borderRadius|background`
- `button.size|iconSize|borderRadius|color|hoverColor|hoverBackground|disabledOpacity`
- `button.up.activeColor`, `button.down.activeColor`, `button.activeBackgroundMix`
- `score.minWidth|fontSize|fontWeight`

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- The root is `role="group"` named "Score 1,234" (the exact number).
- Each arrow is a `p-button` with an accessible name ("Upvote", "Downvote") and `aria-pressed`.
- The score is `aria-live="polite"`. Keyboard: Tab to each arrow, Enter and Space press it.
- The three texts are keys of `translation.aria`: `oxVoteUp`, `oxVoteDown` and `oxVoteScore`
  (`{score}` filled in). They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/vote-control`.
- Unit tests in headless Chromium: `vote.test.ts`.

## Open questions for the maintainers

1. Is a vote control welcome as a component, or is `ToggleButton` plus a label the intended answer?
2. The three aria texts: the `Translation` type has no catch-all key, so they're read with a cast.
   Should they be added to `Aria`?
3. Should `vote` also be a `model()` for uncontrolled use, next to `onVote`?
