# Addition: DatePicker, a 24-hour time list with a minimum and maximum

Status: write-up only. The app kit's `app-time-field` and `app-datetime-picker` stay as they are (roadmap rows #23 and #58).
Checked against Optimus UI 2.0.2 (`openng-optimus-ui-datepicker.mjs`, selector `p-datepicker`).

## What the atoms need

- `app-time-field`: a wall-clock `HH:MM` on a 24-hour clock, in one field, in every language, with a
  `minuteStep`. It wraps `p-datepicker [timeOnly] hourFormat="24" [stepMinute]`.
- `app-datetime-picker` (scheduler): a date and a time with `min` and `max`, where the hour and
  minute are **lists** you pick from (blocked entries are disabled and skipped by the arrow keys),
  and the minute list has a step (`00 05 10 …`).

## What DatePicker already has

- `timeOnly`, `hourFormat="24"`, `stepHour`, `stepMinute`, `showSeconds`: done, and `app-time-field`
  already uses them.
- **Minimum and maximum apply to times.** `minDate` and `maxDate` are honoured by the spinner: when
  the value is on the same day as `minDate` or `maxDate`, `validateTime()` pulls the hour, minute
  and second back inside the bound, and typed text is checked by `isSelectable()`. In `timeOnly`
  the value is "today", so `[minDate]="today at 08:00"` and `[maxDate]="today at 18:00"` bound the
  time. So the bound itself needs no addition; `app-time-field` can expose `min` and `max`
  (`HH:MM`) the day an app needs them, by building those two dates. No page needs it yet.
- **What it lacks is a list.** The time part is two spinners (up and down arrows around the hour
  and the minute). There is no way to pick "08:15" from a list of the valid times, and a spinner
  clamped at 18:00 still lets the user step toward it one click at a time. Nothing marks a time
  as unavailable: only the clamp.

## Could a list be added from outside?

Not as a directive on `p-datepicker`. The time part is drawn by the component's own template
(`<div [class]="cx('timePicker')" *ngIf="(showTime || timeOnly) && currentView === 'date'">`),
with no template slot for it: the slots are `date`, `header`, `footer`, `buttonbar`, the icons and
`decade`. A directive could only (a) use the `footer` template to draw a list under the spinners,
which leaves both controls on screen, or (b) reach `currentHour`, `currentMinute` and
`updateTime()`, which are internals, not API. Setting the value from a list is possible through
`ngModel`, so an `ox-time-list` beside the picker is possible, but that is a new component, not an
addition, and the app kit already owns one (the list columns of `app-datetime-picker`, with the
keyboard model and blocked entries). Moving that into the extension is a wave 1 style component
(`ox-time-list`), to be decided on its own.

## Proposed option, if Optimus wants it

`timeList` on `p-datepicker` (`boolean`, default `false`; with `timeOnly` or `showTime`): the time
part shows an hour list and a minute list (`stepHour`, `stepMinute` give the entries) instead of
the spinners; entries outside `minDate`/`maxDate` are `aria-disabled` and skipped by the arrow
keys; a template `timelist` could replace one entry.

- Strings: none beyond the existing hour and minute labels (`aria.hour`, `aria.minute`).
- Accessibility: each list is a `listbox` (`aria-label` hour, minute), entries are `option`s with
  `aria-selected`; Up and Down move, Home and End jump, Enter or Space picks, a blocked entry has
  `aria-disabled`; the roving focus stays inside the overlay.
- Needs: any form that books a slot (the scheduler's event editor, Atlas departure field, Transit
  departures, Dispatch jobs).

## The datetime picker (roadmap #58)

`app-datetime-picker` is the same gap plus a calendar: one trigger button opens a popover with a
Monday-first month grid beside the hour and minute lists, and `min` and `max` (`YYYY-MM-DDTHH:mm`)
grey out days and times and move a pick to the nearest allowed moment. Checked again for a real
directive path on `p-datepicker`, and there is none:

- **Day and time bounds** are already Optimus's: `minDate` and `maxDate` disable days and clamp the
  spinner (above), so the bounds are not the missing part.
- **The lists** are, as above: the time part is a template of the component with no slot, so only a
  separate component can draw them. A directive could set the value through `ngModel`, but the
  lists would sit outside the picker's overlay, in a second popover of our own, which is
  `app-datetime-picker` again.
- **Trigger, popover and keyboard model** (a button showing the value, Escape back to the field,
  Page Up and Down by month, Home and End by week) are what `p-datepicker` already has in its own
  form (input plus overlay, `showTime`); the app kit's version differs in being a button and in
  its list columns, i.e. in presentation, which is not an option to add.
- `firstDayOfWeek` (1 for Monday) and `showTime` with `hourFormat="24"` already give the Monday-first
  calendar and the 24-hour clock.

So the molecule has no addition to give beyond the `timeList` option proposed above. It stays in the
app kit; if `timeList` lands in Optimus, `app-datetime-picker` becomes `p-datepicker [showTime]
[timeList] [minDate] [maxDate] firstDayOfWeek="1"` with the app's `YYYY-MM-DDTHH:mm` mapping, and the
list columns and their keyboard code go.
