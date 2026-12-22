# Feature request: RecurrenceEditor

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

No calendar or form component in Optimus UI edits how something repeats. `DatePicker` picks days,
not a rule. A repeat rule ("every 2 weeks on Monday and Wednesday, 10 times") is a small form of
a preset, an interval, weekdays and an end, and it has two portable spellings that a backend
wants: an iCalendar `RRULE` and a five-field cron expression.

## Who needs it

The template's scheduler (the event editor's "Repeat" row, the Plan app) and its job schedules
(the cron field) use it.

## API

`<p-recurrenceeditor>` here is `<ox-recurrence-editor>` (class `OxRecurrenceEditor`, `optimus-ext/recurrence-editor`). A form control (`ngModel`, `formControl`) like every Optimus input; the model is a `RecurrenceRule | null` (`null` = does not repeat).

| Input | Type | Default | What |
|---|---|---|---|
| `start` | `yyyy-mm-dd` | today | First day of the series; weekly rules without weekdays, monthly and yearly rules follow it |
| `time` | `HH:MM` | `'09:00'` | The time in the cron field |
| `showCron` | `boolean` | `false` | Also show an editable cron expression for the same rule |
| `previewCount` | `number` | `5` | Coming dates listed; 0 hides the list |
| `inputId` | `string` | - | The `id` of the preset box, for a `<label for>` |
| `locale` | `string` | `<html lang>` | Language of weekday and date names |
| `texts` | `Partial<Record<RecurrenceEditorTextKey, string>>` | `{}` | Replaces any word |
| `pt`, `dt`, `unstyled`, `disabled` | | | From `BaseEditableHolder` |

| Output | |
|---|---|
| `onChange` | `{ value: RecurrenceRule \| null }`, for a change by the user only |

**The rule model** moves with it, in the same entry: `RecurrenceRule` (`freq`, `interval`,
`weekdays`, `end`), `occurrences`, `toRRule` / `parseRRule`, `toCron` / `parseCron`, `normalizeRule`.
Pure functions on `yyyy-mm-dd` strings (DST-safe, weeks start on Monday), no Angular. Cron says
only what it can: a count, an end date or an interval above 1 on weekdays has no cron form.

Inside: `p-select` (preset, how it ends), `p-inputnumber` (interval, count), `p-selectbutton`
(multiple, the weekdays), `p-datepicker` (last day) and a `pInputText` (cron).

**Pass-through sections:** `host`, `root`, `preset`, `grid`, `inline`, `label`, `unit`, `interval`,
`days`, `end`, `count`, `until`, `preview`, `summary`, `next`, `cron`, `cronInput`, `hint`.

**Classes:** `ox-recurrence-editor` on the root (`p-disabled` when disabled) and `ox-recurrence-editor-<part>` on each part (`RecurrenceEditorClasses`).

**Tokens:** `oxrecurrenceeditor.*`, in `../theme/recurrence-editor-tokens.ts`: `root.gap`, `grid.gap`,
`inline.gap`, `label.*`, `interval.width`, `days.*`, `preview.*`, `next.*`, `hint.*`, `cron.maxWidth`.
They point at semantic and primitive tokens only.

## Accessibility

- Every box has an accessible name: `Repeat`, `Repeat every`, `Ends`, `Number of times`, `Last day`, `Cron expression` (keys of `translation.aria`: `oxRecurrenceEditorRepeat`, `...Interval`, `...Weekdays`, `...Count`, `...Until`, `...Next`).
- The weekdays are a group of toggle buttons (`aria-pressed`); one stays on, as a weekly rule with no day never happens.
- The sentence ("Every week on Mon, Wed, until Friday 30 October 2026") is `aria-live="polite"`, so a change is spoken.
- A cron text that cannot be read shows an `role="alert"` hint and leaves the rule alone.
- The visible words are top-level keys `oxRecurrenceEditor<Key>` (37 of them: presets, units, the sentence's templates with `{n}`, `{days}`, `{day}`, `{date}`, `{count}`); each has an English default, and they update on `setTranslation`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens. In the template it also runs
under its own presets, Wes and Compact.

## Demo

- The template's Widget Lab: `/widgets/components/recurrence-editor`.
- Unit tests in headless Chromium: `recurrence-editor.test.ts` (the form control, cron, weekdays,
  texts, pass-through) and `recurrence.test.ts` (the rule model).

## Open questions for the maintainers

1. Is a rule editor welcome next to `DatePicker`, and should it be an issue first or an RFC?
2. Should the rule's model be `RRULE` text itself (a `string` model) instead of an object?
3. The two spellings (RRULE and cron) are in the entry for now; would a separate `recurrence` util entry fit better?
