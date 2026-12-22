# Feature request: Transcript

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has no component for timed text: a list of lines with their times, grouped under
chapters, where the line being spoken is marked and kept in view and a click jumps the media
there. Video lessons, podcasts, meeting recordings and call logs all need it, and each builds the
same grouping, the same "current line" logic and the same scroll-into-view by hand.

## Who needs it

The sample apps of the template that this extension kit belongs to:
- the courses app's video lessons (the transcript under the player, which follows the video);
- any app with media and captions that wants a readable, clickable transcript.

## API

`<p-transcript>` here is `<ox-transcript>` (class `OxTranscript`, `optimus-ext/transcript`).

| Input | Type | Default | What |
|---|---|---|---|
| `cues` | `{ start, end?, text }[]` | `[]` | The lines, in time order; seconds |
| `chapters` | `{ start, title }[]` | `[]` | Headings the lines are grouped under; lines before the first have none |
| `time` | `number` | `0` | The current time, seconds |
| `follow` | `boolean` | `true` | Keep the spoken line in view (instant when the user prefers reduced motion) |
| `ariaLabel` | `string \| null` | `null` | The list's name; else the `oxTranscriptLabel` text |
| `emptyText` | `string \| null` | `null` | Shown without cues; else the `oxTranscriptEmpty` text |
| `formatter` | `(seconds: number) => string` | `m:ss`, `h:mm:ss` | How a time reads |
| `locale` | `string` | the browser's | The default formatter's numerals |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Type | What |
|---|---|---|
| `onSeek` | `number` | A line or chapter was clicked: its start in seconds |

**Pass-through sections:** `host`, `root`, `list`, `group`, `chapter`, `chapterButton`, `cue`, `time`, `text`, `empty`.

**Classes:** `ox-transcript` on the root; `-list`, `-group`, `-chapter`, `-chapter-button`, `-cue`, `-time`, `-text`, `-empty`; `ox-transcript-current` on the spoken cue and the current chapter's button.

**Tokens:** `oxtranscript.*`, in `../theme/transcript-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package): `root.gap`; `row.gap`, `row.padding`, `row.border.radius`, `row.color`, `row.hover.background`; `time.width`, `time.color`, `time.font.size`; `chapter.color`, `chapter.font.weight`, `chapter.current.color`; `current.background`, `current.color`; `empty.color`; `focus.ring.*`. They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- A `role="list"` named by `ariaLabel`, one `role="listitem"` section per chapter; chapters are `h4` headings holding a button.
- Every line and chapter is a real `<button>`: focusable, Enter and Space seek.
- The spoken line carries `aria-current="true"`.
- Following scrolls smoothly, or instantly under `prefers-reduced-motion`.
- Two texts are Optimus translation keys: `aria.oxTranscriptLabel` and a top-level `oxTranscriptEmpty`; they update on `setTranslation`.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above (also Wes and Compact in the template).

## Demo

- The template's Widget Lab: `/widgets/components/transcript`.
- Unit tests in headless Chromium: `transcript.test.ts`.

## Open questions for the maintainers

1. Are new media-adjacent components welcome, and as an issue, a discussion or an RFC?
2. Should the lines come as flat cues plus chapters (as here) or as nested chapters with their cues?
3. The two texts: the `Translation` type has no catch-all key, so they are read with a cast.
