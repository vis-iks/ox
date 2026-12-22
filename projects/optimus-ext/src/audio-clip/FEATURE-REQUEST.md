# Feature request: AudioClip

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

One recording played in the page: its waveform to seek on, play and pause, ten-second steps, mute and
the time, with a "preparing" state while the file is made ready (a voice memo, a sound in a photo
library). A music player (queue, shuffle) is a different thing; this is one clip.

## Who needs it

The template's Photos viewer; `app-audio-clip` wraps it with the demo track's synthesised sound and
cover. The waveform is `ox-waveform`.

## API

`<p-audio-clip>` here is `<ox-audio-clip>` (class `OxAudioClip`, `optimus-ext/audio-clip`).

| Input | Type | Default | What |
|---|---|---|---|
| `src` | `string \| null` | `null` | The file; `null` shows "preparing" |
| `peaks` | `number[]` | required | Bar heights, 0 to 1 |
| `duration` | `number` | `0` | Seconds, until the file reports its own |
| `title` | `string` | `''` | The recording's name |
| `autoplay`, `hotkeys` | `boolean` | `false`, `true` | Start at once; page-wide keys |
| `time`, `playing`, `muted` | models | `0`, `false`, `false` | State, two-way |
| `texts`, `artTemplate` | | | Texts and the art slot as inputs |

**Output:** `onEnded`. **Slot:** `ng-template[oxAudioClipArt]`, a picture above the title in a square box.
**Methods:** `toggle()`, `seek(s)`, `seekBy(s)`. **Pure, exported:** `audioKeyAction`, `formatClipTime`.
**Pass-through sections:** `host`, `root`, `body`, `art`, `title`, `wave`, `controls`, `spinner`, `time`, `preparing`.
**Tokens:** `oxaudioclip.*`.
**Translation:** `aria.oxAudioClip{Seek,Play,Pause,Back,Forward,Mute,Unmute}`; top level `oxAudioClipPreparing`.

## Accessibility

- The waveform is a slider (see `ox-waveform`) named by `Seek`; it is disabled while preparing, which `aria-disabled` says, and a `role="status"` says why.
- Keys on the page (with `hotkeys`): Space or K, J and L (10 s), M. A focused button keeps Space; the slider and form fields keep their keys.
- Buttons are named with their key; mute shows its state in its name.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set.

## Demo

- `demos/audio-clip.ts`; unit tests in headless Chromium: `audio-clip.test.ts`.

## Open questions for the maintainers

1. Should a clip and the music player share one transport entry?
2. Should the waveform's peaks be measured by the component from `src`?
