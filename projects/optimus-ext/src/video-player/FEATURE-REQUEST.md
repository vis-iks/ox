# Feature request: VideoPlayer

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

A `<video>` with Optimus's look: controls over the picture that fade while it plays, a thin seek
bar, speed, captions and full screen, and keys that work in a full-window viewer. The browser's own
controls cannot be themed or share a design with the rest of the app.

## Who needs it

The template's Photos viewer and lessons; `app-video-player` wraps it with the generated sample
picture. Without a file, an `oxVideoPlayerStill` slot is shown with a playhead simulated over
`duration`, so a screen can be built before there is a video.

## API

`<p-video-player>` here is `<ox-video-player>` (class `OxVideoPlayer`, `optimus-ext/video-player`).

| Input | Type | Default | What |
|---|---|---|---|
| `src`, `poster` | `string \| null` | none | The file and the picture before it plays |
| `tracks` | `VideoTrack[]` | `[]` | WebVTT `{ src, label, srclang, kind?, default? }`; a CC button shows them |
| `duration` | `number` | `0` | Seconds of the simulated video |
| `ratio` | `number` | 16/9 | Width over height |
| `ariaLabel` | `string \| null` | none | What the video is |
| `autoplay`, `hotkeys` | `boolean` | `false`, `true` | Start muted; page-wide keys |
| `speeds` | `number[]` | 0.5 to 2 | What the speed button cycles |
| `time`, `playing`, `muted`, `speed` | models | `0`, `false`, `false`, `1` | State, two-way; `[(time)]` resumes |
| `texts`, `stillTemplate` | | | Texts and the still slot as inputs |

**Output:** `onEnded`. **Slot:** `ng-template[oxVideoPlayerStill]`, context `{ $implicit: time, playing }`.
**Methods:** `toggle()`, `seek(s)`, `seekBy(s)`, `toggleFullscreen()`, `toggleCaptions()`. **Pure, exported:** `videoKeyAction`, `nextSpeed`, `simulatedAdvance`.
**Pass-through sections:** `host`, `root`, `stage`, `frame`, `video`, `still`, `start`, `bar`, `scrub`, `controls`, `button`, `time`, `spacer`.
**Tokens:** `oxvideoplayer.*`; the controls are on a dark shade whatever the theme.
**Translation (all `aria`):** `oxVideoPlayer{Label,Seek,Play,Pause,Back,Forward,Speed,Mute,Unmute,Fullscreen,ExitFullscreen,Captions}`; `Speed` has `{speed}`.

## Accessibility

- The player is a `role="group"` named by `Label`; the video is named by `ariaLabel`. The seek bar is a slider with "0:12 / 0:42" as its value.
- Keys on the page (with `hotkeys`): Space or K, J and L (10 s), M, F, C, and the arrows (5 s, while playing only). A focused button keeps Space, the seek bar and form fields keep their keys.
- Every control is a button with a name that says its key; the captions button has `aria-pressed`. The controls stay while anything in them has focus; they fade only for a resting pointer.
- Reduced motion: the fade has no transition.

## Presets

Aura, Lara, Nora and Material, light and dark; the controls use `surface` tokens over a shade.

## Demo

- `demos/video-player.ts`; unit tests in headless Chromium: `video-player.test.ts` (no video file is played, only the simulated playhead and the element's attributes).

## Open questions for the maintainers

1. Should captions styling (`::cue`) be a token set?
2. Should picture-in-picture and a quality menu be slots, or left out?
