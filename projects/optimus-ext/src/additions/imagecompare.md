# Addition: ImageCompare, a keyboard wipe and a side-by-side mode

Status: write-up only. The app kit's `app-media-compare` stays as it is. Checked against Optimus UI
2.0.2 (`openng-optimus-ui-imagecompare.mjs`, `p-imagecompare`; its style in `optimus-ui-styles`).

## What the molecule needs

`app-media-compare` shows two versions of an item, either as a before/after wipe or side by side.
The wipe has a divider with a grip, "Before"/"After" captions, pointer drag anywhere on the stage,
and keys on the divider (arrows 1 %, Shift 10 %, Page Up/Down 10 %, Home/End). `mode` and `position`
(0 to 100) are two-way models so a page keeps them in its URL; the divider has `aria-valuetext`
("40 % before, 60 % after").

## What ImageCompare has

- **The keyboard wipe already exists.** The slider is a native `<input type="range" min="0" max="100">`,
  so arrows, Page Up/Down, Home and End work, and it has `ariaLabel`/`ariaLabelledby`. The only part
  of the molecule's key map it lacks is Shift for a larger step, which a native range does not have.
- Pointer drag works on the thumb; the clip is `clip-path` on the second `<img>`.
- It has **no value**: `value="50"` is fixed in the template, there is no input, model or output for
  the position (`onSlide` only writes the clip), and no `aria-valuetext`.
- It has no captions and no second layout. A side-by-side mode is two panes, not a slider; nothing in
  the component relates to it.

## Could the missing parts be added from outside?

The position model and `aria-valuetext` could: `p-imagecompare[oxPosition]` would read the inner
range input's `input` events, write its `value` and clip when the model changes, and set
`aria-valuetext`. Shift steps could be a `keydown` handler on that input. Only the DOM is needed, no
Optimus internals. It is still not built, because the app kit could not use it:

1. **The clip is written for images.** The style is `.p-imagecompare img + img { clip-path: … }` and
   `onSlide` clips `event.target.previousElementSibling`. The molecule does not show `<img>`: it
   shows `app-media-art` (generated art by seed and kind, a canvas-like element), so neither the
   style nor `onSlide` reaches it. Wrapping them in `<img>` would mean rendering them to a bitmap.
2. **The look differs.** Optimus's slider is an invisible full-height range with a round thumb that
   grows on hover; the molecule's divider is a 2 px line with a grip, labels in the corners and a
   focus ring on the line. Switching would change what the pages and their screenshots show, for a
   key map the molecule already has.
3. **Half of the molecule is not the slider.** Mode switching (`app-segmented`) and the side-by-side
   layout stay in the app kit whatever the wipe is built on, so the wrapper would still hold two
   code paths.

## If Optimus wants it

A feature request for `ImageCompare` would be small: a `value` model (0 to 100), `aria-valuetext`
(an `ariaValueText` template or string with `{before}` and `{after}`), and a `largeStep` for Shift.
Clipping `img + img` should become "the second child", so any media element works. None of it
needs the template's side-by-side mode, which belongs to the page.
