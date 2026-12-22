# Addition: Password, the meter outside the overlay

Status: write-up only. The app kit's `app-strength-meter` stays as it is. Checked against
Optimus UI 2.0.2 (`openng-optimus-ui-password.mjs`, selector `p-password`).

## What the atom needs

`app-strength-meter` takes a `password` string and shows four segments and a word (Very weak …
Strong, optionally the guessing estimate in bits) beside a field or under it, always visible, as a
`role="meter"` with a value and a text for assistive technology. The vault's item form and view,
and the password generator, use it. None of them use `p-password`: the field is a plain text input
(secret field, with its own reveal and copy).

## What Password has

- `feedback` (default `true`) shows a meter and a hint **in an overlay** under the field while
  it has focus. There is no option to render it inline: the overlay is the only place the content
  exists (`<p-overlay><ng-template #content>` with the `header`, `content` and `footer` slots, all
  inside `div.p-password-overlay`). `appendTo="self"` keeps it in the host's DOM but still floating,
  absolutely positioned.
- Strength is three levels from two regexes (`mediumRegex`, `strongRegex`; `testStrength()` returns
  0 to 3), with `weakLabel`, `mediumLabel`, `strongLabel` and `promptLabel` for the words. The result
  is two plain fields, `meter` (`{strength, width}`) and `infoText`, set in `updateUI()` from
  `keyup`. Neither is a signal, and the meter has no `role="meter"` or `aria-valuenow`: it is a
  background-position bar.

## Could it be added from outside?

Only badly. A `p-password[oxInlineMeter]` directive could set `feedback = false` and draw its own
meter after the host; but then it would not use Optimus's meter at all, only the host's input
value, and it would re-implement what `app-strength-meter` already is. It could read
`Password.testStrength()`, but that is a public method of a 3-level regex test: our four levels
come from an entropy estimate (a word list, runs, repeats, alphabet size) that Optimus has no hook
for (`mediumRegex` and `strongRegex` are the only inputs). And `meter` and `infoText` change
without a signal, so a directive would poll or listen to `keyup`, a second source of truth.
Rendering the real meter inline needs a change inside Password's template, which is the request.

## Proposed options, if Optimus wants them

1. `feedbackDisplay` on `p-password`: `'overlay' | 'inline'`, default `'overlay'`. `'inline'` renders
   the `content` (meter and hint) under the field in the normal flow, no overlay, always visible.
2. `strengthFn` on `p-password`: `(value: string) => { level: number; label?: string }`, replacing
   the two regexes, with `meter` and `infoText` exposed as signals.

- Strings: the existing `weak`, `medium`, `strong`, `passwordPrompt` translations; an inline meter
  adds none.
- Accessibility: the inline meter is `role="meter"` with `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow`, `aria-valuetext` (the word) and an `aria-label`; colour only repeats the word;
  it is not `aria-live`, so typing does not announce each level (the word is read when focus
  reaches the meter, or by `aria-describedby` on the input).
- Needs: Vault (item form, item view) and the password generator, once they use `p-password`; today
  they need only the meter, which the app kit has.
