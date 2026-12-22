# Feature request: Diff

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no way to compare two texts. Version history, config comparison, edit review and
code review all draw their own diff: a table of lines with colours and, usually, no numbers, no
folding of unchanged runs, and no words for a screen reader (red and green are the only cue).

## Who needs it

The template's sample apps use it on 7 pages: environment config compare (Pulse), a note against
its draft (Notes), an API response against a baseline (Connect), a vault item's revisions (Vault),
and pull-request files with review threads (Review, Code).

## API

`<p-diff>` here is `<ox-diff>` (class `OxDiff`, `optimus-ext/diff`). The line algorithm
(`diffLines`, `pairLines`, `wordHighlights`, `diffStats`; Myers' O(ND)) is exported pure.

| Input | Type | Default | What |
|---|---|---|---|
| `oldText`, `newText` | `string` | `''` | The two texts |
| `mode` (model) | `'unified' \| 'split'` | `'unified'` | The layout |
| `oldLabel`, `newLabel` | `string` | `Before`, `After` | Column names for side by side |
| `ariaLabel` | `string` | | The diff's accessible name |
| `context` | `number` | `3` | Unchanged lines kept around a change before the rest folds |
| `showBar` | `boolean` | `true` | The stats and the layout switch (a `p-selectbutton`) |
| `wrap` | `boolean` | `false` | Break long lines instead of scrolling sideways |
| `flush` | `boolean` | `false` | No frame, for a diff that fills a pane |
| `commentable` | `boolean` | `false` | A "+" gutter that emits `onLineComment` |
| `annotated` | `DiffAnchor[]` | `[]` | Lines with a `#lineAfter` template under them; they never fold |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onLineComment` | `DiffAnchor` (`{ side: 'old' \| 'new', line }`) | The "+" of a line was pressed |

`#lineAfter` (template, context `$implicit: DiffAnchor`): what shows under an annotated line.

**Pass-through sections:** `host`, `root`, `bar`, `stats`, `mode`, `table`, `row`, `head`, `side`, `no`,
`sign`, `text`, `highlight`, `fold`, `plus`, `note`.

**Classes:** `ox-diff` on the root; `-bar`, `-stats`, `-table` (`-split`, `-wrap`, `-commentable`,
`-flush`), `-row` (`-row-head`, `-row-note`), `-side` plus `-side-added|removed|same|none`, `-no`,
`-sign`, `-text`, `-hl`, `-fold`, `-plus`, `-note`.

**Tokens:** `oxdiff.*`, in `../theme/diff-tokens.ts`: `root.gap`, `bar.gap`, `stats.*`,
`added|removed.color|background|highlight`, `empty.background`, `identical.*`, `table.*`
(border, background, font, line height), `head.*`, `no.width|narrowWidth|color`, `fold.*`, `plus.*`,
`note.*`. Semantic tokens and the red and green palettes, so one set serves all four presets.

## Accessibility

- Colour is never the only cue: each changed line has a `+` or `−` sign and a spoken `Added:` or `Removed:`.
- The diff is a `table` of `row`s and `cell`s with an accessible name; side by side adds `columnheader`s.
- Fold buttons and "+" buttons are real buttons with a visible focus ring; the "+" is named `Comment on line {line}`.
- A narrow container (`@container`) shrinks the line-number columns.
- Strings: `oxDiffAdded`, `oxDiffRemoved`, `oxDiffIdentical`, `oxDiffUnified`, `oxDiffSplit`, `oxDiffBefore`, `oxDiffAfter`, `oxDiffUnchanged` (visible; `{count}`) and under `translation.aria` `oxDiffView`, `oxDiffAddedLine`, `oxDiffRemovedLine`, `oxDiffComment` (`{line}`).

## Demo

- The template's Widget Lab: `/widgets/components/diff`.
- 8 unit tests of the component and 10 of the algorithm in headless Chromium: `diff.test.ts`, `diff-lines.test.ts`.

## Open questions for the maintainers

1. Syntax highlighting: a `lineTemplate` per line, or leave it to the caller?
2. Should the review gutter be a separate directive, so a plain diff stays small?
