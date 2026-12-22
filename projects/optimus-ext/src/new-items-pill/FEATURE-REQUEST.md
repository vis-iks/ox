# Feature request: NewItemsPill

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A feed, a chat or a log that receives items while someone reads it must not move under them. The
common answer is a pill, "12 new", floating over the top of the list: the items wait in a queue
and are inserted only when it is pressed, and the reader keeps their place when they are. Optimus
has `Button`, `Badge` and `Toast`, but none that sticks to a scrolling list, hides at zero and comes
with the scroll-position helper that makes inserting above safe.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in the social feed
(new posts) and the same shape fits chat ("new messages"), a log tail and a notification list.

## API

`<p-new-items-pill>` here is `<ox-new-items-pill>` (class `OxNewItemsPill`,
`optimus-ext/new-items-pill`). It sticks to the top of its scrolling parent and takes no
room (zero height), so place it first in the list's container.

| Input | Type | Default | What |
|---|---|---|---|
| `count` | `number` | `0` | How many items wait; the pill shows from 1 |
| `label` | `string \| null` | `null` | What it says, with `{count}`; the translation's `oxNewItemsPillLabel` (`{count} new`) when absent |
| `icon` | `string` | `'pi pi-arrow-up'` | |
| `offset` | CSS length | `'0'` | How far below its place it floats, e.g. past a header |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | When |
|---|---|
| `onShow` | The pill was pressed: insert the waiting items |

`keepScrollAnchor(scroller, itemSelector)` (same entry) remembers the first item still on screen
and returns a function that puts it back in the same place: call it before inserting items above
and the returned function after the list re-rendered.

**Pass-through sections:** `host`, `root`, `wrap`, `float`.

**Classes:** `ox-new-items-pill` on the root; `-wrap` and `-float` on the parts. The button is a `p-button`.

**Tokens:** `oxnewitemspill.*`, in `../theme/new-items-pill-tokens.ts`: `root.top`, `root.z.index`,
`float.border.radius`, `float.shadow` (the overlay's, so the pill looks as raised as a popover).

## Accessibility

- The pill is a real `button`, in a polite live region, so a screen reader hears the count when it appears or changes.
- The default label is a top-level key of `translation` (`oxNewItemsPillLabel`) and updates when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/new-posts-pill`.
- Unit tests in headless Chromium: `new-items-pill.test.ts`.

## Open questions for the maintainers

1. Should it be an option of `Button` (a floating, sticky mode) rather than a component?
2. Should `keepScrollAnchor` live in Optimus's utilities, since any virtual-scroll list needs it?
