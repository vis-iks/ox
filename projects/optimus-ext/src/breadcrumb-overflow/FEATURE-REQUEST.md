# Feature request: Breadcrumb, fold a long trail

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Breadcrumb` draws every level of `model`. A deep hierarchy (a folder five levels down, an issue in a
project in a workspace) overflows a narrow header or a phone: the list wraps or is cut. The usual
answer is to keep the first level and the last ones and fold the middle into a *...* item that opens
the hidden levels as links. Today each app writes this, with its own width measuring.

## Who needs it

The sample apps of the template that this extension kit belongs to: Drive and Photos folder trails,
Courses, Classifieds and the Tracker issue page, through `app-breadcrumbs`.

## API

An option on `Breadcrumb`, shown here as a directive, `p-breadcrumb[oxOverflow]` (class
`OxBreadcrumbOverflow`, `optimus-ext/breadcrumb-overflow`). As an option, Optimus would add
`overflow` (the whole trail, or a boolean over `model`) and `maxVisible` to `Breadcrumb`.

| Input | Type | Default | What |
|---|---|---|---|
| `oxOverflow` | `MenuItem[]` | `[]` | The whole trail, first level to current page; the directive sets `model` to what shows |
| `oxOverflowMax` | `number` | `4` | Most levels before the middle folds; the *...* counts as one (minimum 2) |
| `oxOverflowMoreLabel` | `string \| null` | `null` | Name of the *...* button, with `{count}`; `null` reads `translation.aria.oxBreadcrumbOverflowMore` |
| `oxOverflowHiddenLabel` | `string \| null` | `null` | Name of the list it opens; `null` reads `translation.aria.oxBreadcrumbOverflowHidden` |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

- Folding: more levels than `oxOverflowMax`, or a list wider than its box (a `ResizeObserver` on the host,
  one level folded per frame until it fits; a wider box tries the full trail again).
- The last level is the current page: it loses its link and its tab stop, so `Breadcrumb` gives it
  `aria-current="page"` (it does so only for a level without a link), and it is the one that shrinks to an
  ellipsis, down to `current.minWidth`.
- The folded levels open in an Optimus `Menu` (popup, appended to the body), so they are real links
  (`routerLink`, `url`) and the menu has the library's keyboard handling.

**Classes:** `ox-breadcrumb-overflow` on the root, `ox-breadcrumb-overflow-more` on the folded item.

**Tokens:** `oxbreadcrumboverflow.*`, in `../theme/breadcrumb-overflow-tokens.ts`: `current.minWidth`,
`more.padding`, `more.color`, `more.borderColor`, `more.borderRadius`, `more.hoverBackground`,
`more.focusRing.*`. Semantic tokens only, so one set fits every preset, light and dark.

## Accessibility

- The *...* item is an `<a>` in Optimus's template, which has no slot for ARIA, so the directive sets
  `role="button"`, `aria-label`, `aria-haspopup="menu"` and `aria-expanded` on it. Inside Optimus this
  would be the template's job.
- Strings: `translation.aria.oxBreadcrumbOverflowMore` (English default "{count} more levels") and
  `oxBreadcrumbOverflowHidden` ("Hidden levels").
- No motion of its own.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: the breadcrumbs story (page `docs/components/breadcrumbs.md`).
- 5 unit tests in headless Chromium: `breadcrumb-overflow.test.ts`.

## Open questions for the maintainers

1. An option on `Breadcrumb`, or a separate overflow item the template can opt into?
2. The directive writes `model` on the host, which Optimus's template reads as a plain property; as a
   built-in option the shown items would be a computed over `model`.
3. Should the folded levels open in a `Menu` (as here) or a `Popover`?
