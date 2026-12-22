# Feature request: Textarea `maxRows`

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`pTextarea` with `autoResize` grows with its text without a limit, unless the app sets an inline
`style.maxHeight` in pixels. A composer (a chat or comment box) wants "at most 8 lines, then
scroll", which in pixels depends on the font, line height, padding and density. Also, `resize()`
sets the height to `scrollHeight`, which leaves out the border, so with `box-sizing: border-box`
the field is 2px short: a scrollbar appears before the cap, and a one-line field clips its text.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in the composers of
Chat, Mail and the comment boxes (through the app kit's `app-textarea [autoResize] [maxRows]`).

## API

`<textarea pTextarea autoResize [maxRows]="8">`. In the extension the directive is
`oxMaxRows` (`OxMaxRows`, `optimus-ext/textarea-max-rows`), selector
`textarea[pTextarea][oxMaxRows]`.

| Input | Type | Default | What |
|---|---|---|---|
| `maxRows` | `number \| null` | `null` | Lines the field grows to before it scrolls; `null` or `0` is no limit |

Only used with `autoResize`. No new output: it listens to `onResize`.

**Behaviour:** it writes the inline `max-height` that Optimus's `resize()` already reads (the
height of N lines plus padding and border in a `border-box` field), and after each `onResize` it
adds the border, so the field is exactly as tall as its lines. Past the cap it scrolls
(`overflow-y: auto`); below it, it is `hidden`. In Optimus itself the fix is two lines in
`resize()`.

**Pass-through sections / tokens:** none; no styles of its own.

## Accessibility

Nothing new to announce. The scrollable field stays a normal focusable textarea, so the keyboard
scrolls it.

## Presets

Works under every preset: it measures the computed line height, padding and border.

## Demo

- The template's Widget Lab: the Textarea page, composer variant.
- 5 unit tests in headless Chromium: `textarea-max-rows.test.ts`.

## Open questions for the maintainers

1. Should `maxRows` be an input of `Textarea`, or should `autoResize` keep reading `max-height`
   only?
2. May `resize()` include the border (`offsetHeight - clientHeight`)? It changes the height by 2px
   for every existing `autoResize` field.
