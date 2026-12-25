# Feature request: Snackbar

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

An action that can be undone needs no "Are you sure?" first: it happens, and a line at the bottom offers to
undo it. `p-toast` is made for news. It stacks its messages in a corner, a button in it takes a template of your
own, and its time goes on while somebody reaches it with the keyboard.

## Who needs it

Mail, files, tasks, photos, any list where something can be removed or moved. Seventeen of the example apps of
this kit had their own.

## API

`<p-snackbar>` here is `<ox-snackbar>` (class `OxSnackbar`, `optimus-ext/snackbar`).

| Input | Type | Default | What |
|---|---|---|---|
| `message` | `{ text, action?: { label, run }, life? } \| null` | `null` | What it says; two-way. Its own `life` goes before that of the snackbar |
| `life` | `number` | `7000` | How long it stays, in ms; 0 leaves it |
| `closable` | `boolean` | `true` | Shows a button that closes it |

**Behaviour:** one message at a time, and a new one takes the place of the last. The time stands still while the
pointer or the focus is on it, and starts again after. An action closes the message before it runs, so it can
say something itself.

**Pass-through sections:** `host`, `root`, `bar`, `text`.

**Tokens:** `oxsnackbar.*`, those of a popover.

## Accessibility

- The region has `role="status"` and is there before the first message, so a screen reader reads each one, also
  the same words twice.
- It stays while the focus is on it. After its button the focus goes back to where it was, if that is still there.
- Seven seconds is short for somebody who has to find the button with a keyboard. Offer the same undo in another
  place too, or set `life` to 0, when undoing matters.
- The way it comes in is off under `prefers-reduced-motion`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- `demos/snackbar.ts`: take something off a list, and undo it.
- Unit tests in headless Chromium: `snackbar.test.ts`.

## Open questions for the maintainers

1. Should this be a mode of `p-toast` (one message, with an action) or a component beside it?
