# Feature request: LinkPreview

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Chats, forums and social apps show the page behind a link. `Card` has the slots, and the clamping, the picture on the side
and the button to take the preview away are written again each time.

## Who needs it

Chats, comments, posts, bookmarks and mail.

## API

`<p-link-preview>` here is `<ox-link-preview>` (class `OxLinkPreview`, `optimus-ext/link-preview`).

| Input | Type | Default | What |
|---|---|---|---|
| `href`, `title` | `string` | required | |
| `site`, `description`, `image` | `string \| null` | `null` | Without `site` the address is shown |
| `layout` | `row \| stack` | `row` | A small picture beside the text, or a wide one above it |
| `closable` | `boolean` | `false` | |

**Outputs:** `onClose`. **Pure, exported:** `siteOf`, `firstLink`. It fetches nothing: a browser may not read other sites.
**Tokens:** `oxlinkpreview.*`, in `link-preview-tokens.ts`.

## Accessibility

- One link with the site, title and description as its name; the picture is decoration.
- The button to remove it names the page (`translation.aria.oxLinkPreviewClose`).

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `link-preview.test.ts`.

## Open questions for the maintainers

1. A recipe with `Card`, or a component?
