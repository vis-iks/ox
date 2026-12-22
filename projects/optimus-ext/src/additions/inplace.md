# Addition: Inplace, edit a name in place

Status: write-up only. The app kit's `app-rename-field` stays as it is. Checked against Optimus UI 2.0.2
(`openng-optimus-ui-inplace.mjs`, selector `p-inplace`).

## What the atom needs

`app-rename-field` is the editing half of a rename: a text field that takes focus with its text
selected as soon as it renders, commits on Enter or blur (trimmed, only when non-empty and changed),
cancels on Escape, and stops its keys from reaching the list around it. It emits `committed` and
`closed`; the host list owns the "renaming" state and puts focus back on the item.

## What Inplace has

`p-inplace` is a display/editor toggle: `active` (not a signal), `activate()`, `deactivate()`,
`onActivate`, `onDeactivate`, a `display` and a `content` template (the content gets
`closeCallback`), an optional close button. It does none of the editing behaviour: it does not
focus or select anything on activation, and it has no Enter, blur or Escape handling for the content
(its only key is Enter on the display, which activates).

## Could the behaviour be added from outside?

Yes in principle: `p-inplace[oxEditable]` could `inject(Inplace)`, wait for `onActivate`, focus and
select the first `input` in its content, and on Enter or `focusout` read the value and call
`deactivate()`, on Escape deactivate and restore, and emit `onCommit(value)`. Only public API is
needed. It is still not built, because it does not fit the atom:

1. **The toggle belongs to the host.** Rename starts from F2, a double-click, a menu item or a
   selected row, in cards, slides and tree rows. `p-inplace` starts from a click or Enter on its
   own display (`tabindex="0" role="button"`). The atom has no display; wrapping it in `p-inplace`
   would mean `[active]="true"` always and the display never shown, which is Inplace used as a
   `<div>`. In those rows the display is also a link or has its own keys, which Inplace's
   click and Enter handling would fight.
2. **Its own markup in the way.** An active `p-inplace` renders a `div.p-inplace-content` around the
   editor and, for a name in a dense row, `aria-live="polite"` on the host: a rename field that
   mounts and unmounts under `@if` would announce on every mount.
3. **Focus return and `closed`.** The atom emits `closed` after commit and cancel so the host can
   focus its item; `onDeactivate` fires the same way but `active` is an input the host would have
   to keep in step both ways (it is a plain `@Input`, not a `model`), so the host's state and
   Inplace's would be two sources of truth.

## Proposed option, if Optimus wants it

`editable` on `p-inplace` (boolean, default `false`): on activation focus the editor and select its
text; Enter or blur commits, Escape cancels and restores; new output `onCommit` with the text.
Strings: none (no new visible text). Accessibility: the editor keeps its own label; the display
button needs `aria-label` naming what is edited, and focus returns to the display after commit or
cancel. Needs: any "click a title to edit it" screen. The template's apps need only the editing
half (above), so no app uses it yet; when one has a heading that edits on click (a page title, a
board name), build it as a directive then and let that app's wrapper use it.
