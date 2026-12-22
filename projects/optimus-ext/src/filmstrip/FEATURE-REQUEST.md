# Feature request: Filmstrip

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A horizontal strip of thumbnails to pick the current asset or moment (a photo's neighbours, the
moments of a recording) is not a `Carousel` (which pages) or a `Listbox` (which is vertical text):
the current item is marked, keys walk it, it scrolls into view, and the pictures are only drawn when
they come near.

## Who needs it

The template's Widget Lab and any viewer with neighbours; `app-filmstrip` wraps it.

## API

`<p-filmstrip>` here is `<ox-filmstrip>` (class `OxFilmstrip`, `optimus-ext/filmstrip`).

| Input | Type | Default | What |
|---|---|---|---|
| `items` | `FilmstripItem[]` | required | `{ id, label, src?, caption?, alt? }` |
| `currentId` | `string \| null` (model) | `null` | The current item |
| `ariaLabel` | `string \| null` | label text | The list's name |
| `texts` | `Partial<FilmstripTexts>` | `{}` | Texts instead of the translation |
| `thumbTemplate` | `TemplateRef` | none | The thumbnail slot, as an input |

**Output:** `onPick` (the item picked). **Slot:** `ng-template[oxFilmstripThumb]`, context `{ $implicit: item, index, current }`.
**Pure, exported:** `filmstripTarget`, `filmstripScrollTarget`.
**Pass-through sections:** `host`, `root`, `strip`, `frame`, `thumb`, `image`, `caption`, `button`.
**Tokens:** `oxfilmstrip.*`.
**Translation:** `aria.oxFilmstripLabel`, `aria.oxFilmstripPrevious`, `aria.oxFilmstripNext`.

## Accessibility

- A `role="listbox"` (horizontal) of `role="option"` with `aria-selected`; the name is the label and the caption.
- One tab stop (the current item, else the first); Left, Right, Home and End move and pick; Enter and Space pick.
- The previous and next buttons are real buttons, disabled at the ends. The caption under a thumbnail is hidden from screen readers, as the option's name already says it.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set.

## Demo

- `demos/filmstrip.ts`; unit tests in headless Chromium: `filmstrip.test.ts`.

## Open questions for the maintainers

1. Should the "draw when near" part be an Optimus directive for any list of thumbnails?
2. Should picking follow focus (as here), or only Enter?
