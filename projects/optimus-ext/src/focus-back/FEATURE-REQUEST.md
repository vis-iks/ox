# Feature request: Popover gives the focus back

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

When a `p-popover` closes, by Escape or after a pick inside it, the element with the focus is removed
and the focus lands on `<body>`. The next Tab starts at the top of the page, and a screen reader loses
its place. Each app has to remember the button and focus it in `(onHide)`. By then `target` is already
`null`, so the popover cannot be asked what opened it.

## Who needs it

In this extension kit: `counter-popover`, `icon-picker`, `item-picker`, `datetime-picker`,
`saved-views`, `time-range`, `shortcuts`, `reactions`, `map-basemap-switch` and `map-favourites`, and
the popovers of the example apps.

## API

No input. Import the directive (`OxFocusBack`, `optimus-ext/focus-back`) beside `Popover`; its
selector is `p-popover`:

```ts
imports: [OxFocusBack, Popover]
```

**Behaviour:** on `onShow` it remembers `target`, and on `onHide` it focuses that element when the
focus is on `<body>` or still inside the popover. After a click on something else the focus is
already there, and it stays there.

**Pass-through sections / tokens:** none; no styles of its own.

## Accessibility

This is what the ARIA dialog pattern asks for: when a dialog closes, the focus returns to the element
that opened it.

## Presets

Nothing to draw, so the same under every preset.

## Demo

- 3 unit tests in headless Chromium: `focus-back.test.ts` (Escape, a pick, a focus elsewhere).

## Open questions for the maintainers

1. Can `Popover` do this itself, with `target` kept until after `onHide`?
2. `p-dialog` also leaves the focus on `<body>`. Should both share one solution?
