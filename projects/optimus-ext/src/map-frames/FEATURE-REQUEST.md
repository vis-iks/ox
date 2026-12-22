# Feature request: MapFrames

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no map (see `src/map/FEATURE-REQUEST.md`). A loop of raster pictures over a map (rain
radar, clouds, waves, a satellite series) is one of its most asked-for features, and the usual
way to do it flickers: swapping one source's tiles blanks the screen between frames. The way that
does not flicker is a layer per frame that loads from the start, with only the one on show opaque;
and a player for it (play, step, scrub, keys, a "now" mark between observed and forecast).

## Who needs it

Weather, flood, traffic and ocean apps; any map that shows how something changed hour by hour.

## API

`<p-map-frames>` here is `<ox-map-frames>` (class `OxMapFrames`, `optimus-ext/map-frames`).
It goes inside `<ox-map>`; `oxCorner` puts its panel in a corner. It builds on `ox-frame-player`
and imports no MapLibre code at run time.

| Input | Type | Default | What |
|---|---|---|---|
| `frames` | `{ id, time, tiles, future? }[]` | `[]` | In time order; `time` is epoch ms; `tiles` is one URL template or an array of servers |
| `index` | `number` | `0` | Two-way: the frame on show |
| `playing`, `loop` | `boolean` | `false`, `true` | Two-way |
| `opacity` | `number` | `0.7` | Of the frame on show |
| `interval`, `endPause` | `number` | `600`, `1400` | Ms per frame; extra ms on the last |
| `now`, `utcOffsetSeconds`, `locale` | | | As on `ox-frame-player` |
| `globalKeys` | `boolean` | `false` | Space and the arrows anywhere on the page |
| `playerTexts` | `Partial<FramePlayerTexts>` | `{}` | Texts for the player |
| `controls` | `boolean` | `true` | The panel with the player; `false` draws only the frames |
| `attribution`, `tileSize`, `minZoom`, `maxZoom` | | | Of the tiles |
| `slot`, `rank`, `layerId` | | below labels, `10` | Where it sits among what is drawn |
| `playerTemplate` | `TemplateRef` | `null` | Or `ng-template[oxMapFramesPlayer]` (context: frames, `index`, `playing`, `setIndex`, `setPlaying`) |

**Pure, exported:** `playerFrames`, `clampFrame`, `latestFrame`, `frameOpacities`, `goneFrames`, `frameLayerId`.
**Tokens:** `oxmapframes.*`: `root`, `empty`.

## Accessibility

- All of the player's: a named group, a slider with the clock time as its value text, play and
  step buttons with names, Space and the arrows.
- Playing does not start by itself, and under `prefers-reduced-motion` that is the app's choice to keep.
- The frame on show is also in the page as text (the player's clock and "10 min ago"), not only in the picture.

## Presets

Aura, Lara, Nora and Material, light and dark.

## Demo

- `demos/map-frames.ts`: a series of daily satellite pictures.

## Open questions for the maintainers

1. Should a frame's `tiles` also take a function, for a source that needs a token per request?
2. Should frames beyond a few be loaded lazily around the one on show?
