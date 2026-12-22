# Feature request: ProgressRing

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`ProgressBar` is a straight bar and `Knob` draws a ring but is a slider (an input: it takes focus,
keys and drags), so neither shows "how far something has come" as a ring. A progress ring is a
read-only `progressbar` that fits a table row, a card or a header, takes severities, and holds
content (a count, an icon) in the middle.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on about ten pages:
- course progress, a weekly goal and a review grade (Courses);
- the daily XP goal and unit progress (Lingo);
- module progress in a lesson outline.

## API

`<p-progress-ring>` here is `<ox-progress-ring>` (class `OxProgressRing`, `optimus-ext/progress-ring`).

| Input | Type | Default | What |
|---|---|---|---|
| `value` | `number \| null` | `0` | How far, out of `max` |
| `max` | `number` | `100` | |
| `size` | `'small' \| 'normal' \| 'large' \| 'xlarge'` | `'normal'` | 1.5, 2.5, 4 and 6rem; `small` shows nothing inside |
| `severity` | `'primary' \| 'secondary' \| 'success' \| 'warn' \| 'danger'` | `'primary'` | Optimus's severity names |
| `doneSeverity` | severity `\| null` | `'success'` | The severity at 100 %; `null` keeps `severity` |
| `showValue` | `boolean` | `true` | The per cent in the middle when nothing is projected |
| `valueText` | `string \| null` | `null` | What a screen reader hears; the per cent by default |
| `label` | `string` | required | The accessible name |
| `formatter` | `(value: number) => string` | `Intl.NumberFormat` | How the per cent reads |
| `locale` | `string` | the browser's | The default formatter's language |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

Content projected into the element replaces the per cent. A wrapper that forwards its own
`<ng-content />` hides the fallback (Angular counts the forwarded slot as content), so it should
draw the per cent itself in its own `ng-content` fallback and set `showValue` to `false`.

**Pass-through sections:** `host`, `root`, `svg`, `track`, `arc`, `content`, `value`.

**Classes:**
- `ox-progress-ring` on the root, plus `-small`, `-large`, `-xlarge` for a size other than `normal`, and `-<severity>` for the severity now showing other than `primary`;
- `-svg`, `-track`, `-arc`, `-content` and `-value` on the parts.

**Tokens:** `oxprogressring.*`, in `../theme/progress-ring-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `small|normal|large|xlarge.size`, `.stroke` (and `.fontSize` except `small`)
- `track.color`, `text.color`, `text.mutedColor`, `transition.duration`
- `primary`, `secondary`, `success`, `warn`, `danger` (each `.color`)

They point at semantic and primitive tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- The host is `role="progressbar"` with `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` (the per cent) and `aria-label` (`label`); the drawing is `aria-hidden`.
- `aria-valuetext` is `valueText`, or "75 %" by default. It isn't focusable and has no interaction.
- The default text is a key of `translation.aria`, `oxProgressRingValue` (`{value} %`), and updates when `setTranslation` is called.
- The arc's transition stops under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above. In the template it
also runs under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/progress-ring`.
- 11 unit tests in headless Chromium: `progress-ring.test.ts`.

## Open questions for the maintainers

1. Should this be a mode of `ProgressBar` (`mode="ring"`) instead of a component?
2. The aria text: the `Translation` type has no catch-all key, so it is read with a cast. Should it be added to `Aria` (as `progressRingValue`)?
3. The name: `ProgressRing` (`p-progress-ring`) or `ProgressCircle`?
