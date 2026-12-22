# Feature request: InspectorSection

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2. Part of the
`ox-inspector` request (`../inspector/FEATURE-REQUEST.md`), its own entry so a pane without it does
not download it.

## The gap

`Accordion` and `Panel` draw boxes: a header with a background, borders around each panel, and
`Accordion` allows one open panel by default. A details pane wants a flat titled part: a small
uppercase heading that folds its body, a count after it, separated from the next by a hairline.

## Who needs it

The template's inspector pages, through `app-inspector-section`.

## API

`<p-inspector-section>` here is `<ox-inspector-section>` (class `OxInspectorSection`,
`optimus-ext/inspector-section`).

| Input | Type | Default | What |
|---|---|---|---|
| `heading` | `string` | `''` | The heading, already translated |
| `collapsed` | `boolean` | `false` | Two-way: folded |
| `count` | `number \| string \| null` | `null` | After the heading |

**Template:** `oxInspectorSectionHeading` (what is in the button) with an `InspectorSectionView`
(`heading`, `count`, `open`); also as `headingTemplate`.
**Pass-through sections:** `host`, `root`, `heading`, `toggle`, `icon`, `label`, `count`, `body`.
**Tokens:** `oxinspectorsection.*` (`root`, `heading`, `count`, `body`).

## Accessibility

- The heading is an `h3` holding a button with `aria-expanded` and `aria-controls` the body.
- The focus ring is inside the button, so it is not cut by a scrolling parent.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/inspector`.
- Unit tests in headless Chromium: `inspector-section.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a flat variant of `Panel`?
