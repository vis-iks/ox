# Feature request: MediaCard

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

`Card` has a header for a picture, and no mark on it, no bar for how far you watched, and no single link over the whole.

## Who needs it

Video and course sites, streams, podcasts, photo albums, recipes.

## API

`<p-media-card>` here is `<ox-media-card>` (class `OxMediaCard`, `optimus-ext/media-card`).

| Input | Type | Default | What |
|---|---|---|---|
| `title` | `string` | required | |
| `href` | `string \| null` | `null` | Without it the title is a button |
| `image`, `ratio` | | `null`, `16 / 9` | |
| `badge`, `live` | | `null`, `false` | The mark on the picture |
| `owner`, `detail`, `progress` | | `null` | |

**Outputs:** `onOpen`. **Content:** `oxMediaCardAvatar` before the text, `oxMediaCardActions` after it.
**Tokens:** `oxmediacard.*`, in `media-card-tokens.ts`.

## Accessibility

- One link or button, named by the title, that covers the card; the actions stay buttons of their own.
- The picture is decoration, and the mark is text.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- Unit tests in headless Chromium: `media-card.test.ts`.

## Open questions for the maintainers

1. A variant of `Card`?
