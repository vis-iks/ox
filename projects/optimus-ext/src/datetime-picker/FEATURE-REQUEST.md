# Feature request: DatetimePicker

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`p-datepicker` can pick a time, with spinners for hours and minutes. Meeting editors, schedules and
bookings want the other form: 24-hour lists to click or walk with the keys, a minute step, and
`min` and `max` by the minute that grey out the days and the hours and minutes that no allowed
moment has. The value they keep is a plain wall-clock string, not a `Date` with a time zone in it.

## Who needs it

The template's meeting editor (start and end, the end after the start), booking and delivery forms.

## API

`<p-datetime-picker>` here is `<ox-datetime-picker>` (class `OxDatetimePicker`, `optimus-ext/datetime-picker`).
A form control like every Optimus input (`ngModel`, `formControl`, `disabled`, `invalid`, `required`, `name`). The value is
`YYYY-MM-DDTHH:mm`, `null` when empty. The calendar is `ox-mini-month`, with its new `disabledDay` input.

| Input | Type | Default | What |
|---|---|---|---|
| `inputId` | `string \| null` | `null` | Names the field's button, for a `<label for>`; the host keeps no `id` |
| `ariaLabel` | `string \| null` | `null` | The field's name; the value is read after it |
| `placeholder` | `string \| null` | `null` | The empty field's text; the translation's by default |
| `min`, `max` | `LocalDateTime \| null` | `null` | Inclusive bounds; a pick outside moves to the nearest allowed moment |
| `minuteStep` | `number` | `5` | The minute list's step (1 to 30); an odd minute in the value still shows |
| `clearable` | `boolean` | `true` | Shows *Clear* |
| `locale` | `string` | `'en'` | Month and day names |
| `valueTemplate` | `TemplateRef` | `null` | `oxDatetimePickerValue` as an input |

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ originalEvent, value }` | A pick or *Clear* changed the value |
| `onShow`, `onHide` | | The panel opened or closed |

**Slot:** `ng-template[oxDatetimePickerValue]` (context `$implicit` the value in words, `value`).
**Method:** `toggle(event)`. **Pure, exported:** `parseDateTime`, `isLocalDateTime`, `withinBounds`,
`clampDateTime`, `dayBlocked`, `hourOptions`, `minuteOptions`, `listTarget`.

**Pass-through sections:** `host`, `root`, `trigger`, `value`, `placeholder`, `panel`, `body`, `time`, `list`, `item`, `foot`.

**Classes:** `ox-datetime-picker` (plus `-invalid`), `-trigger`, `-value`, `-placeholder`, `-panel`, `-body`,
`-time`, `-list`, `-item` (plus `-item-selected`, `-item-blocked`), `-foot`, `-spacer`.

**Tokens:** `oxdatetimepicker.*`, from semantic tokens only: `root.minWidth`, `trigger.*` (the
form-field tokens), `panel.gap|bodyGap|borderColor`, `list.width|maxHeight|gap`,
`item.height|borderRadius|color|hoverBackground|selectedBackground|selectedColor|blockedOpacity`.

**Texts**, keys of Optimus's `translation`: `oxDatetimePickerPlaceholder`, `oxDatetimePickerToday`,
`oxDatetimePickerClear`, `oxDatetimePickerDone`; under `aria`: `oxDatetimePickerDialog`,
`oxDatetimePickerTime`, `oxDatetimePickerHours`, `oxDatetimePickerMinutes`. The calendar's are `oxMiniMonth*`.

## Accessibility

- The field is a button with `aria-haspopup="dialog"` named after the label and the value ("Start: Tue, Oct 27, 2026, 14:30"); the panel is a named dialog.
- On the calendar the arrow keys move by day and week, Page Up and Page Down by month, Home and End to the ends of the week; Enter or Space picks. One tab stop, on the value (else today).
- The hour and minute lists are `listbox`es of `option`s, one tab stop each; Up, Down, Home and End pick the nearest allowed neighbour and keep focus on it.
- Days and times outside the bounds are `aria-disabled`, dimmed (and struck through on the calendar), not only a colour.
- Escape closes and returns focus to the field.

## Demo

- The template's Widget Lab: `/widgets/components/datetime-picker`.
- Unit tests in headless Chromium: `datetime-picker.test.ts` (model, ngModel, reactive forms, limits, keyboard).

## Open questions for the maintainers

1. Should `p-datepicker` grow a `timeFormat="lists"` mode instead of a component of its own?
2. A 12-hour variant (a list of AM and PM)?
