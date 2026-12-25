# Feature request: File drop

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Most forms need a place for a file, and the form does the rest: it reads the CSV, shows the photo, sends it along
with the other fields. `p-fileupload` is an uploader. It has a list of its own, buttons to upload and cancel, and
sends the files itself. Its `basic` mode is a button without a place to drop. A card or a page that takes files as
it is, without a box, is not there at all.

## Who needs it

Attachments, a profile picture, an import, a receipt, papers in a file. Seventeen places in thirteen of the example
apps of this kit had their own, and most forgot something: the kind was not checked on a drop, a refused file
vanished without a word, or a file dropped beside the box made the browser leave the page.

## API

`<p-filedrop>` here is `<ox-file-drop>` (class `OxFileDrop`, `optimus-ext/file-drop`).

| Input | Type | Default | What |
|---|---|---|---|
| `accept` | `string` | `''` | Which kinds fit, as in `<input accept>`; also checked for a drop and a paste |
| `multiple` | `boolean` | `false` | Takes more than one at a time |
| `maxSize` | `number \| null` | `null` | The most bytes of one file; the box names the limit when it has no `hint` |
| `label` | `string` | `''` | What to choose; "or drop it here" comes after it |
| `hint` | `string` | | What fits, in words |
| `icon` | `string` | `''` | A class of the icon font in place of the arrow |
| `size` | `'small'` | | One line, for between the fields of a form |
| `pasteAnywhere` | `boolean` | `false` | Also takes what is pasted anywhere on the page |
| `inputId` | `string` | `''` | The `id` of the field, for a `<label for>` |
| `disabled` | `boolean` | `false` | Takes nothing for now |

| Output | Type | What |
|---|---|---|
| `onFiles` | `readonly File[]` | The files that fit |
| `onRefused` | `readonly RefusedFile[]` | The others, each with `type`, `size`, `count` or `folder` |

`oxFileTarget` (class `OxFileTarget`) is the same without the box, for any element: `accept`, `multiple`, `maxSize`,
`disabled`, `pasteAnywhere` and `dropLabel`, the outputs above, `over()`, and `choose()` for a button.

**Behaviour:** targets may be in one another, and the innermost takes the file. What is dragged inside the page
itself is left alone. A disabled target takes nothing, and keeps the browser from opening the file.

**Pass-through sections:** `host`, `root`, `box`, `input`, `icon`, `text`, `label`, `or`, `hint`, `refused`.

**Tokens:** `oxfiledrop.*`: those of a form field, and of a selected option while a file is held over it.

## Accessibility

- The box is the `<label>` of a real `<input type="file">`, so the keyboard and a screen reader get the field of the
  browser with the words of the box as its name. The focus ring is around the box.
- What does not fit is said in a `role="alert"`, one line per reason, also for a file that was dropped.
- Dropping is never the only way. A page that uses `oxFileTarget` needs a button that calls `choose()`.
- "or drop it here" is left out on a touch screen.
- The transitions are off under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/file-drop.ts`: one file, photos in a grid, one line in a form, a card that takes files.
- Unit tests in headless Chromium: `file-drop.test.ts`.

## Open questions for the maintainers

1. Should this become the `basic` mode of `p-fileupload`, or a component beside it that the uploader uses?
2. Should `ox-file-drop` be a form control with the files as its value? None of the thirteen apps wanted that: each
   turns the file into something else at once.
