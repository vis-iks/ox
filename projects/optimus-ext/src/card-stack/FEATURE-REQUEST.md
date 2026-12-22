# Feature request: Card stack

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no gesture deck. `Carousel` pages through items and `Galleria` shows pictures, but
neither lets a person decide on one card at a time by swiping it away: right for yes, left for no,
up for a strong yes. This is the pattern of matching, triage and review screens, on touch and with
a keyboard path.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on:
- the matching app's discover deck (Match);
- the Widget Lab's two variants (a swipeable deck, and a deck driven by buttons).

## API

`<p-card-stack>` here is `<ox-card-stack>` (class `OxCardStack<T>`, `optimus-ext/card-stack`).

| Input / output | Type | Default | What |
|---|---|---|---|
| `items` | `readonly T[]` | required | The cards; the first is the top one, at most three are drawn |
| `trackBy` | `(item: T) => string` | required | A stable key per card |
| `ariaLabel` | `string` | required | Names the stack for a screen reader |
| `likeLabel`, `nopeLabel`, `superLabel` | `string` | translation, then `LIKE` / `NOPE` / `SUPER` | The stamps |
| `keysHint` | `string` | translation, then English | The spoken keyboard hint |
| `decided` | `CardDecided<T>` (`{ item, decision }`) | | A card was sent away; the page removes it |
| `decide(decision)` | method | | Sends the top card away as a drag would, for buttons |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

`decision` is `'like' | 'nope' | 'super'`. The card's markup is an `<ng-template let-item let-top="top">`
child; content marked `empty` shows when no card is left. A drag of 28% of the card's width, or a
fast fling, decides; 22% of its height upwards is "super"; less springs back. With reduced motion a
card fades instead of flying.

**Pass-through sections:** `host`, `root`, `stack`, `card`, `stamp`, `empty`, `hint`.

**Classes:**
- `ox-card-stack` on the root; `-stack` on the focusable group;
- `-card` on each card, plus `-card-top`, `-card-flying` and `-card-fading` as it is the top one, leaving or fading;
- `-stamp` with `-stamp-like`, `-stamp-nope`, `-stamp-super`; `-empty`; `-hint`.

**Tokens:** `oxcardstack.*`, in `../theme/card-stack-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.minHeight`, `root.borderRadius`
- `card.background`, `card.borderColor`, `card.borderRadius`, `card.shadow`, `card.transitionDuration`
- `stamp.padding`, `stamp.borderWidth`, `stamp.borderRadius`, `stamp.fontSize`, `stamp.fontWeight`, `stamp.letterSpacing`
- `empty.borderColor`, `empty.color`
- per colour scheme: `like.color`, `nope.color`, `super.color`

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- The stack is a focusable `role="group"` named by `ariaLabel` and described by a visually hidden hint.
- The keyboard path does what a swipe does: ArrowRight (like), ArrowLeft (nope), ArrowUp (super) while the stack has focus. Buttons can call `decide()`.
- Cards below the top one are `aria-hidden`; the stamps are decorative (`aria-hidden`).
- Focus ring from Optimus's `focus.ring.*` tokens; reduced motion replaces the flight with a fade.
- Texts: the stamps are top-level keys of the translation (`oxCardStackLike`, `oxCardStackNope`, `oxCardStackSuper`); the hint is `translation.aria.oxCardStackKeys`. They update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/card-stack`.
- Unit tests in headless Chromium: `card-stack.test.ts`.

## Open questions for the maintainers

1. Are gesture components welcome, and should this be an issue first, a discussion or an RFC?
2. The stamp texts are top-level translation keys and the hint is an `aria` key: the `Translation`
   type has no catch-all, so they are read with a cast. Should they be added to the type?
3. The name: `CardStack`, `SwipeDeck` or a mode of `Carousel`?
