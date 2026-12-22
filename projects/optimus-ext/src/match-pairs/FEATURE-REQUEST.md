# Feature request: Match pairs

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no component for the "match the pairs" exercise: two columns, one item picked on
each side, right pairs leave play, wrong picks flash and let go. It is a small board of buttons
that needs focus management, arrow-key movement and spoken feedback; without a component each app
rebuilds it from `p-button`s.

## Who needs it

A family of apps, not one screen: language and learning apps (word and translation, term and
definition), quizzes, onboarding games, memory trainers. The template's language-learning sample
(Lingo) uses it in its lesson exercises and in the Widget Lab. Scoring and the flow of the
exercise stay with the app: the component only plays one board.

## API

`<p-match-pairs>` here is `<ox-match-pairs>` (class `OxMatchPairs`, `optimus-ext/match-pairs`).

| Input | Type | Default | What |
|---|---|---|---|
| `pairs` | `{ id, left, right }[]` | `[]` | The items; the left column keeps this order |
| `rightOrder` | `string[] \| null` | `null` | The right column's order by pair id (the caller shuffles); otherwise the order of `pairs` |
| `matches` | `model<{ leftId, rightId, pair }[]>` | `[]` | What is matched so far; set it to resume |
| `mistakes` | `model<number>` | `0` | Wrong tries so far |
| `disabled` | `boolean` | `false` | |
| `numbered` | `boolean` | `false` | Show 1 to 9, 0 and pick with those keys |
| `leftLabel`, `rightLabel` | `string \| null` | translation | Names of the columns for a screen reader |
| `leftLang`, `rightLang` | `string \| null` | `null` | `lang` of each column |
| `ariaLabel` | `string \| null` | translation | Names the board |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onMatch` | `{ leftId, rightId, pair }` | A right pick |
| `onMiss` | `{ leftId, rightId }` | A wrong pick |
| `onComplete` | `{ mistakes }` | Every pair matched |

Two right items with the same text (ignoring case) are interchangeable. A right pick turns both
items `success` and out of play, a wrong one flashes `danger` for 650 ms and lets go; with reduced
motion the shake is dropped and the colour stays.

**Pass-through sections:** `host`, `root`, `board`, `column`, `item`, `key`, `text`, `matched`, `status`.

**Classes:** `ox-match-pairs` on the root; `-board`, `-column`, `-item` (plus `-item-selected`,
`-item-success`, `-item-danger`), `-key`, `-text`, `-hidden` on the parts.

**Tokens:** `oxmatchpairs.*`, in `../theme/match-pairs-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.gap`, `root.column.gap`
- `item.min.height`, `item.padding`, `item.gap`, `item.border.color`, `item.border.radius`, `item.background`, `item.hover.background`, `item.color`, `item.font.size`
- `key.color`, `key.font.size`
- `selected.border.color`, `selected.background`, `selected.color`; `matched.opacity`, `matched.color`
- per colour scheme: `success` and `danger` (`border.color`, `background`)

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- Each column is a labelled list of buttons; a picked item has `aria-pressed`, a matched one is disabled and says "matched".
- Up and down arrows move within a column, left and right across; matched items are skipped. After a match, focus moves to the next open item.
- A polite live region announces every pick, match, miss (with the count) and the last match.
- The texts are keys of `translation.aria`: `oxMatchPairsLabel`, `oxMatchPairsLeft`, `oxMatchPairsRight`, `oxMatchPairsMatched`, `oxMatchPairsPicked`, `oxMatchPairsMatch`, `oxMatchPairsComplete`, `oxMatchPairsMiss`, with `{item}`, `{left}`, `{right}` and `{mistakes}` filled in. They update when `setTranslation` is called.
- Colour is not the only signal: matched items are also dimmed, announced and disabled.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/match-pairs`.
- Unit tests in headless Chromium: `match-pairs.test.ts`.

## Open questions for the maintainers

1. Are exercise-style components welcome in Optimus, or is this better left to a community package?
2. The spoken texts: the `Translation` type has no catch-all key, so they are read with a cast. Should they be added to `Aria`?
3. Should shuffling be built in (`shuffle` + `seed`)? Here the caller passes `rightOrder`, so the component stays deterministic.
