# Feature request: DurationInput

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Settings such as an SLA, a timeout or a cache lifetime are lengths of time. `InputNumber` makes
people pick a unit apart from the number, and `DatePicker` with `timeOnly` picks a clock time, not a
length. People write `1h 30m`, `2 days` or `1:30`.

## Who needs it

The template's CRM settings (SLA targets) and other apps that store a number of seconds.

## API

`<p-durationinput>` here is `<ox-duration-input>` (class `OxDurationInput`, `optimus-ext/duration-input`).
A form control like every Optimus input (`ngModel`, `formControl`; `disabled`, `invalid`, `required`
and `name` from `BaseEditableHolder`). The value is seconds, `null` when empty.

| Input | Type | Default | What |
|---|---|---|---|
| `inputId` | `string` | | `id` of the inner input, for a `<label for>` |
| `ariaLabel`, `ariaLabelledBy`, `placeholder` | `string` | | |
| `format` | `'short' \| 'long'` | `short` | `1h 30m` or `1 hour, 30 minutes` |
| `locale` | `string` | browser's | Language of the written-back value (`Intl.NumberFormat` units) |

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ originalEvent, value }` | A readable length was saved |
| `onBlur` | `Event` | The box lost focus |

Also exported: `parseDuration(text)` (`null` for empty, `undefined` when unreadable) and `formatDuration(seconds, style, locale)`.

The text is read on blur or Enter. Text that cannot be read stays in the box with a message and the
saved value is untouched; Escape puts the saved value back.

**Pass-through sections:** `host`, `root`, `input`, `error`. **Tokens:** `oxdurationinput.*` (`root.gap`, `error.color`, `error.fontSize`).
**Translation:** `oxDurationInputInvalid` (top level).

## Accessibility

- A native input; `aria-invalid` and `aria-describedby` point at the message when text is unreadable.
- The message is `role="alert"`.

## Demo

- The template's Widget Lab: `/widgets/components/duration-input`.
- 8 unit tests in headless Chromium: `duration-input.test.ts`.

## Open questions for the maintainers

1. Unit words: English plus Dutch are built in. Take a `units` map instead, or read them from the translation?
2. A `min` and `max`, with the same unreadable-text message?
