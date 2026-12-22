# Addition: DatePicker, mark days and a range (the sidebar mini month)

Status: write-up only. The app kit's `app-scheduler-mini-month` stays as it is (roadmap row #59).
Checked against Optimus UI 2.0.2 (`openng-optimus-ui-datepicker.mjs`, selector `p-datepicker`).

## What the molecule needs

The small month in the scheduler's sidebar: browse months on its own, a soft band behind the days the
main view shows (a week or work week, with rounded ends at the start, the end and each row's edge), a
dot under days that have a meeting, today's ring, the selected circle, fixed square cells, and **every
day a real link** (`?date=`, so it opens in a new tab: rule R-url).

## What DatePicker already has

- **Inline calendar:** `inline`, `firstDayOfWeek`, `showOtherMonths`, its own month navigation.
- **Marks:** the `date` template (`<ng-template #date let-date>`) replaces the content of each day
  with the template's, given `{ day, month, year, today, selectable }`. A dot for a meeting day is a
  lookup of that date in a set, drawn there. No addition is needed for marks.
- **A range:** `selectionMode="range"` with a two-date value shades the days between and rounds its
  ends (`p-datepicker-day-selected-range`), which is the band; the value is where the band comes from,
  so it follows the main view's range if the page sets it.

So Optimus already does what the row asked for ("mark a range and meeting days"); the answer is the
date template and a range value, with the dot in the template.

## Why the molecule does not move

- **A day is a `<span>` with a click handler**, not a link. A `routerLink` inside the date template is
  possible, but the cell's own handler still runs on the same click (a selection that changes the
  value), the cell keeps the picker's roving focus on the span, and the link would be a second tab
  stop inside every cell. A navigation calendar is a list of links; a date picker is a form control.
- **The band is a value, so it is a selection**: a click on a day would start a new range rather
  than navigate, unless the page cancels it each time.
- **It cannot be a directive**: marks and the template come from content children of `DatePicker`
  (`dateTemplate`, a `contentChild`), which a directive on the same element cannot supply. Reaching
  into the picker to patch the day cells (`data-date` is there) would fight its change detection.
- The fixed-square cells and round ring are CSS the app kit owns, and would need `pt` on the day cell.

An app that wants a form-style inline calendar with meeting dots and a shaded range should use
`<p-datepicker inline selectionMode="range">` with a `#date` template. The sidebar mini month, where
each day is a link, stays in the app kit.

## If Optimus wants an option

`dayLink` on `p-datepicker` (a function `(date) => RouterLink commands | null`): the day renders as an
`<a>` inside the cell, the cell's selection does not fire for it, and the roving tab stop sits on the
link. With it a navigation calendar is `p-datepicker inline` plus the `#date` template.
