# Feature request: ContextMenu, open from the keyboard and from any element

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`ContextMenu` opens from a pointer event: `global` listens on the document, `target` on one element,
both for `triggerEvent` (`contextmenu`). A keyboard user has no way in: the Menu key and `Shift+F10`
are the platform's keys for "open the context menu of what has focus" (WCAG 2.1.1, and the ARIA
practice for menus), and a row, a card or a tree item that is focusable has nothing that opens its
menu. A `contextmenu` event the browser fires from those keys is not reliable: it is not sent on
every platform (no Menu key on a Mac), and its position is the focus's, not the element's. Also,
`target` takes one element given before the view exists, so a list of rows needs one menu per row, or
a handler on every row.

## Who needs it

The sample apps of the template that this extension kit belongs to: table rows, tree items, cards of the
Canvas project list and the Studio document library, a map, through `appContextMenu`.

## API

An option on `ContextMenu`, shown here as a directive on the trigger element: `[oxContextMenuTrigger]`
(class `OxContextMenuTrigger`, `optimus-ext/context-menu`). As an option, Optimus would let a
`ContextMenu` take more than one `target` and add the keys.

| Input | Type | Default | What |
|---|---|---|---|
| `oxContextMenuTrigger` | `{ show(event: MouseEvent): boolean \| void }` | `null` | The menu: a `p-contextmenu` reference, or any object with `show`. Returning `false` says it did not open |
| `oxContextMenuTriggerDisabled` | `boolean` | `false` | Leaves the browser's own menu alone and drops `aria-haspopup` |

- A right click calls `show` with the event (the menu `preventDefault`s it).
- `Shift+F10` or the Menu key, while the element or something inside it has focus, calls `show` with a
  `contextmenu` event positioned at the element's top-left corner (8px in, up to 24px down, with
  `pageX`/`pageY` set, which is what `ContextMenu` positions by), swallows the key and moves focus into
  the menu's first item.
- The element gets `aria-haspopup="menu"` while the menu can open.

No classes, tokens or styles: it adds no markup.

## Accessibility

- The keys above are the whole addition; arrows, Enter and Escape are `ContextMenu`'s.
- The menu needs its own name (`ariaLabel` on `p-contextmenu`).
- No motion of its own.

## Open questions for the maintainers

1. A `targets` list on `ContextMenu` (one menu for many rows, the opening row learnt from the event), or a
   separate trigger as here?
2. Optimus's `onEscapeKey` reads the focused item after hiding and throws when none is focused (opened by
   pointer, nothing hovered); the app kit patches it. Worth fixing in the same change.

## Demo

- The template's Widget Lab: the context menu story (page `docs/components/context-menu.md`).
- 5 unit tests in headless Chromium: `context-menu-trigger.test.ts`.
