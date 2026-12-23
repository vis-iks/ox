import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, model, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxMediaScrubber } from 'optimus-ext/media-scrubber';
import { map } from 'rxjs';
import { VIDEO_PLAYER_SPEEDS, nextSpeed, simulatedAdvance, videoKeyAction } from './video-player-model';
import { VideoPlayerStyle } from './video-player-style';

/** The controls fade after this long without the pointer moving, while it plays. */
const IDLE_MS = 2_500;

/** A captions or subtitles file for the video. */
export interface VideoTrack {
  /** The address of the WebVTT file. */
  readonly src: string;
  /** Its name for the viewer ("English"). */
  readonly label: string;
  /** Its language code (`en`). */
  readonly srclang: string;
  /** `captions` (also sounds and music) or `subtitles` (speech only); `captions` when absent. */
  readonly kind?: 'captions' | 'subtitles';
  /** Shown from the start. Otherwise the viewer turns captions on. */
  readonly default?: boolean;
}

/** What the still slot gets. */
export interface VideoStillContext {
  /** The simulated playhead, in seconds. */
  readonly $implicit: number;
  readonly playing: boolean;
}

/**
 * What to show instead of a video when there is no `src`: a generated picture, a poster, a canvas.
 * The player then runs a simulated playhead over `duration`, with the same controls, so a screen
 * can be built and tried without a file.
 */
@Directive({ selector: 'ng-template[oxVideoPlayerStill]' })
export class OxVideoPlayerStill {
  /** The slot's template. */
  readonly template = inject<TemplateRef<VideoStillContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxVideoPlayerStill, context: unknown): context is VideoStillContext {
    void context;
    return true;
  }
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface VideoPlayerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  stage?: Record<string, unknown>;
  frame?: Record<string, unknown>;
  video?: Record<string, unknown>;
  still?: Record<string, unknown>;
  start?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  scrub?: Record<string, unknown>;
  controls?: Record<string, unknown>;
  button?: Record<string, unknown>;
  time?: Record<string, unknown>;
  spacer?: Record<string, unknown>;
}

/** Every text the player shows or speaks. */
export interface VideoPlayerTexts {
  /** The player's name. */
  label: string;
  /** The seek bar's name. */
  seek: string;
  play: string;
  pause: string;
  /** Ten seconds back. */
  back: string;
  /** Ten seconds forward. */
  forward: string;
  /** The speed button; `{speed}` is the current speed. */
  speed: string;
  mute: string;
  unmute: string;
  fullscreen: string;
  exitFullscreen: string;
  /** The captions button, which is pressed while they show. */
  captions: string;
}

/**
 * The texts, as keys of Optimus's `translation.aria` (set them with `Optimus.setTranslation`):
 * `label`, `seek`, `play`, `pause`, `back`, `forward`, `speed` (`{speed}`), `mute`, `unmute`,
 * `fullscreen`, `exitFullscreen`, `captions`.
 */
export const VIDEO_PLAYER_TRANSLATION_KEYS = {
  label: 'oxVideoPlayerLabel',
  seek: 'oxVideoPlayerSeek',
  play: 'oxVideoPlayerPlay',
  pause: 'oxVideoPlayerPause',
  back: 'oxVideoPlayerBack',
  forward: 'oxVideoPlayerForward',
  speed: 'oxVideoPlayerSpeed',
  mute: 'oxVideoPlayerMute',
  unmute: 'oxVideoPlayerUnmute',
  fullscreen: 'oxVideoPlayerFullscreen',
  exitFullscreen: 'oxVideoPlayerExitFullscreen',
  captions: 'oxVideoPlayerCaptions',
} as const;

const DEFAULT_TEXTS: VideoPlayerTexts = {
  label: 'Video player',
  seek: 'Position in the video',
  play: 'Play (K)',
  pause: 'Pause (K)',
  back: 'Back 10 seconds (J)',
  forward: 'Forward 10 seconds (L)',
  speed: 'Speed {speed}× — change',
  mute: 'Mute (M)',
  unmute: 'Unmute (M)',
  fullscreen: 'Full screen (F)',
  exitFullscreen: 'Leave full screen (F)',
  captions: 'Captions (C)',
};

const VIDEO_PLAYER_INSTANCE = new InjectionToken<OxVideoPlayer>('VIDEO_PLAYER_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** Runs `tick` once a frame with the seconds since the last, while `running` holds. */
function frameLoop(running: () => boolean, tick: (seconds: number) => void): void {
  effect((onCleanup) => {
    if (!running() || typeof requestAnimationFrame === 'undefined') return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      const seconds = Math.max(0, (now - last) / 1000);
      last = now;
      untracked(() => tick(seconds));
      frame = requestAnimationFrame(step);
    });
    onCleanup(() => cancelAnimationFrame(frame));
  });
}

/**
 * A video with its own controls over the picture: play and pause (a click on the picture, Space
 * or K), 10 seconds back and forward, the speed, mute, captions, full screen and a seek bar with
 * the time. The controls fade while it plays and the pointer rests. `[(time)]` lets a page resume
 * where the viewer left off, `autoplay` starts it muted (as browsers allow), `onEnded` fires at
 * the end. Without a `src` the `oxVideoPlayerStill` slot is shown with a simulated playhead over
 * `duration`.
 *
 * With `hotkeys` (on by default) its keys work anywhere on the page while it is shown, as in a
 * full-window viewer: Space or K, J and L, M, F, C, and the arrows (5 s, only while playing).
 *
 * ```html
 * <ox-video-player src="clip.mp4" poster="clip.jpg" [(time)]="time" />
 * ```
 */
@Component({
  selector: 'ox-video-player',
  imports: [Bind, NgTemplateOutlet, ButtonModule, OxMediaScrubber],
  template: `
    @let t = text();
    <div [class]="cx('stage')" [pBind]="ptm('stage')">
      <!-- A click on the picture is the mouse's play and pause; the keyboard has Space, K and the buttons. -->
      <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
      <div [class]="cx('frame')" [pBind]="ptm('frame')" (click)="toggle()">
        @if (src(); as url) {
          <video
            #video
            [class]="cx('video')"
            [pBind]="ptm('video')"
            [src]="url"
            [attr.poster]="poster()"
            [attr.aria-label]="ariaLabel()"
            [muted]="muted()"
            playsinline
            preload="metadata"
            (loadedmetadata)="onMetadata()"
            (timeupdate)="onTimeUpdate()"
            (play)="playing.set(true)"
            (pause)="playing.set(false)"
            (ended)="onVideoEnded()"
          >
            @for (track of tracks(); track track.src) {
              <track [src]="track.src" [attr.kind]="track.kind ?? 'captions'" [attr.srclang]="track.srclang" [attr.label]="track.label" [attr.default]="track.default ? '' : null" />
            }
          </video>
        } @else if (stillSlot(); as slot) {
          <div [class]="cx('still')" [pBind]="ptm('still')">
            <ng-container *ngTemplateOutlet="slot; context: { $implicit: time(), playing: playing() }" />
          </div>
        }
        @if (!playing() && time() === 0) {
          <span [class]="cx('start')" [pBind]="ptm('start')" aria-hidden="true"><i class="pi pi-play"></i></span>
        }
      </div>
      <div [class]="cx('bar')" [pBind]="ptm('bar')">
        <div [class]="cx('scrub')" [pBind]="ptm('scrub')">
        <ox-media-scrubber
          variant="line"
          [value]="time()"
          [max]="length()"
          [step]="5"
          [pageStep]="30"
          [ariaLabel]="t.seek"
          [valueText]="timeText() + ' / ' + lengthText()"
          [(scrubbing)]="scrubbing"
          (onSeek)="seek($event)"
        />
        </div>
        <div [class]="cx('controls')" [pBind]="ptm('controls')">
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="playing() ? 'pi pi-pause' : 'pi pi-play'" [styleClass]="cx('button')" [ariaLabel]="playing() ? t.pause : t.play" [attr.title]="playing() ? t.pause : t.play" (onClick)="toggle()" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-replay" [styleClass]="cx('button', { extra: true })" [ariaLabel]="t.back" [attr.title]="t.back" (onClick)="seekBy(-10)" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-forward" [styleClass]="cx('button', { extra: true })" [ariaLabel]="t.forward" [attr.title]="t.forward" (onClick)="seekBy(10)" />
          <span [class]="cx('time')" [pBind]="ptm('time')"><span>{{ timeText() }}</span> / {{ lengthText() }}</span>
          <span [class]="cx('spacer')" [pBind]="ptm('spacer')"></span>
          <p-button type="button" size="small" severity="secondary" [text]="true" [styleClass]="cx('button', { extra: true })" [label]="speed() + '×'" [ariaLabel]="speedLabel()" (onClick)="cycleSpeed()" />
          @if (tracks().length) {
            <p-button type="button" size="small" severity="secondary" [text]="!captionsOn()" [label]="captionsMark" [styleClass]="cx('button')" [ariaLabel]="t.captions" [attr.title]="t.captions" [pt]="{ root: { 'aria-pressed': captionsOn() } }" (onClick)="toggleCaptions()" />
          }
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="muted() ? 'pi pi-volume-off' : 'pi pi-volume-up'" [styleClass]="cx('button')" [ariaLabel]="muted() ? t.unmute : t.mute" [attr.title]="muted() ? t.unmute : t.mute" (onClick)="muted.set(!muted())" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="fullscreen() ? 'pi pi-window-minimize' : 'pi pi-window-maximize'" [styleClass]="cx('button')" [ariaLabel]="fullscreen() ? t.exitFullscreen : t.fullscreen" [attr.title]="fullscreen() ? t.exitFullscreen : t.fullscreen" (onClick)="toggleFullscreen()" />
        </div>
      </div>
    </div>
  `,
  providers: [VideoPlayerStyle, { provide: VIDEO_PLAYER_INSTANCE, useExisting: OxVideoPlayer }, { provide: PARENT_INSTANCE, useExisting: OxVideoPlayer }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'group',
    '[attr.aria-label]': 'labelText()',
    '[style.--ox-video-ratio]': 'ratio()',
    '(pointermove)': 'wake()',
    '(pointerdown)': 'wake()',
  },
  hostDirectives: [Bind],
})
export class OxVideoPlayer extends BaseComponent<VideoPlayerPassThrough> {
  componentName = 'OxVideoPlayer';
  $pcOxVideoPlayer: OxVideoPlayer | undefined = inject(VIDEO_PLAYER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(VideoPlayerStyle);

  /** A video to play (a file or blob URL). Without it the `oxVideoPlayerStill` slot is shown and a playhead is simulated. */
  readonly src = input<string | null>(null);
  /** The picture shown before the video plays. */
  readonly poster = input<string | null>(null);
  /** Captions or subtitles files; a button turns them on and off. */
  readonly tracks = input<readonly VideoTrack[]>([]);
  /** Length in seconds of the simulated video; a real one reports its own. */
  readonly duration = input(0);
  /** Width over height of the picture. */
  readonly ratio = input(16 / 9);
  /** What the video is, for a screen reader. */
  readonly ariaLabel = input<string | null>(null);
  /** Starts at once, muted, as browsers allow. */
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Its keys work anywhere on the page while it is shown. */
  readonly hotkeys = input(true, { transform: booleanAttribute });
  /** The speeds the speed button cycles through. */
  readonly speeds = input<readonly number[]>(VIDEO_PLAYER_SPEEDS);
  /** Texts from the caller instead of the translation (any subset). */
  readonly texts = input<Partial<VideoPlayerTexts>>({});
  /** What to show when there is no `src`; the same as an `oxVideoPlayerStill` template inside the element. */
  readonly stillTemplate = input<TemplateRef<VideoStillContext> | null>(null);
  /** The playhead in seconds (two-way): bind it to resume where the viewer left off. */
  readonly time = model(0);
  /** Whether it plays (two-way). */
  readonly playing = model(false);
  /** Whether the sound is off (two-way). */
  readonly muted = model(false);
  /** The playback speed (two-way). */
  readonly speed = model(1);
  /** It played to the end (a slideshow moves on). */
  readonly onEnded = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly stillDirective = contentChild(OxVideoPlayerStill);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly realLength = signal(0);
  private readonly resting = signal(false);
  private restTimer: ReturnType<typeof setTimeout> | undefined;
  /** Whether a drag on the seek bar is under way. */
  protected readonly scrubbing = signal(false);
  protected readonly fullscreen = signal(false);
  protected readonly captionsOn = signal(false);
  /** The captions button's label: the usual abbreviation, the same in every language. */
  protected readonly captionsMark = 'CC';

  protected readonly text = computed<VideoPlayerTexts>(() => ({ ...this.translated(), ...this.texts() }));
  protected readonly labelText = computed(() => this.text().label);
  protected readonly stillSlot = computed(() => this.stillTemplate() ?? this.stillDirective()?.template ?? null);
  protected readonly length = computed(() => (this.src() ? this.realLength() || this.duration() : this.duration()));
  protected readonly timeText = computed(() => formatClock(this.time()));
  protected readonly lengthText = computed(() => formatClock(this.length()));
  protected readonly speedLabel = computed(() => fill(this.text().speed, { speed: this.speed() }));
  /** The controls are hidden: it plays, the pointer rests, nothing is dragged. */
  readonly idle = computed(() => this.playing() && this.resting() && !this.scrubbing());

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    // The playhead, once a frame while playing: a real video's own time (its `timeupdate` comes
    // only four times a second), or the simulated one moved by the frame's length.
    frameLoop(
      () => this.playing() && !this.scrubbing(),
      (seconds) => {
        const video = this.video()?.nativeElement;
        if (video) {
          this.time.set(video.currentTime);
          return;
        }
        if (this.src()) return;
        const next = simulatedAdvance(this.time(), seconds, this.speed(), this.length());
        this.time.set(next.time);
        if (next.ended) this.finish();
      },
    );
    // A real video follows play, pause and speed.
    effect(() => {
      const video = this.video()?.nativeElement;
      const playing = this.playing();
      const speed = this.speed();
      if (!video) return;
      video.playbackRate = speed;
      if (playing && video.paused) void video.play().catch(() => this.playing.set(false));
      else if (!playing && !video.paused) video.pause();
    });
    // The captions follow their button: the default track (or the first) shows, the others stay off.
    effect(() => {
      const video = this.video()?.nativeElement;
      this.tracks();
      this.captionsOn();
      if (video) untracked(() => this.applyCaptions(video));
    });
    effect(() => {
      const tracks = this.tracks();
      untracked(() => this.captionsOn.set(tracks.some((track) => track.default)));
    });
    afterNextRender(() => {
      if (!this.autoplay()) return;
      untracked(() => {
        this.muted.set(true);
        this.playing.set(true);
        this.wake();
      });
    });
    const onFullscreen = (): void => this.fullscreen.set(document.fullscreenElement === this.host);
    document.addEventListener('fullscreenchange', onFullscreen);
    const onKey = (event: KeyboardEvent): void => this.onHotkey(event);
    window.addEventListener('keydown', onKey, true);
    destroyRef.onDestroy(() => {
      clearTimeout(this.restTimer);
      document.removeEventListener('fullscreenchange', onFullscreen);
      window.removeEventListener('keydown', onKey, true);
      if (document.fullscreenElement === this.host) void document.exitFullscreen();
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Plays or pauses; at the end it plays from the start. */
  toggle(): void {
    if (!this.playing() && this.length() > 0 && this.time() >= this.length() - 0.05) this.seek(0);
    this.playing.set(!this.playing());
    this.wake();
  }

  /** Moves the playhead by `seconds` (negative goes back). */
  seekBy(seconds: number): void {
    this.seek(this.time() + seconds);
  }

  /** Moves the playhead to `seconds`, kept inside the video. */
  seek(seconds: number): void {
    const next = Math.min(this.length() || seconds, Math.max(0, seconds));
    this.time.set(next);
    const video = this.video()?.nativeElement;
    if (video) video.currentTime = next;
    this.wake();
  }

  /** Goes full screen, or leaves it. */
  toggleFullscreen(): void {
    if (document.fullscreenElement === this.host) void document.exitFullscreen();
    else void this.host.requestFullscreen?.().catch(() => undefined);
  }

  /** Shows the captions, or hides them. */
  toggleCaptions(): void {
    this.captionsOn.update((on) => !on);
  }

  protected cycleSpeed(): void {
    this.speed.set(nextSpeed(this.speeds(), this.speed()));
  }

  /** The pointer moved: show the controls, and fade them again when it rests. */
  protected wake(): void {
    this.resting.set(false);
    clearTimeout(this.restTimer);
    this.restTimer = setTimeout(() => this.resting.set(true), IDLE_MS);
  }

  protected onMetadata(): void {
    const video = this.video()?.nativeElement;
    if (!video) return;
    if (Number.isFinite(video.duration)) this.realLength.set(video.duration);
    // Resume where the page says.
    if (this.time() > 0 && this.time() < video.duration) video.currentTime = this.time();
    this.applyCaptions(video);
  }

  protected onTimeUpdate(): void {
    const video = this.video()?.nativeElement;
    if (video && !this.scrubbing()) this.time.set(video.currentTime);
  }

  protected onVideoEnded(): void {
    this.finish();
  }

  private finish(): void {
    this.playing.set(false);
    this.onEnded.emit();
  }

  private applyCaptions(video: HTMLVideoElement): void {
    const tracks = this.tracks();
    const shown = Math.max(0, tracks.findIndex((track) => track.default));
    for (let i = 0; i < video.textTracks.length; i++) video.textTracks[i].mode = this.captionsOn() && i === shown ? 'showing' : 'hidden';
  }

  private onHotkey(event: KeyboardEvent): void {
    if (!this.hotkeys() || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest('input, textarea, [contenteditable="true"]')) return;
    // The seek bar's own arrows, and a focused button's Space, are theirs.
    if (target?.closest('[role="slider"]')) return;
    const action = videoKeyAction(event.key, { playing: this.playing(), onButton: !!target?.closest('button, a') });
    if (!action) return;
    if (action === 'toggle') this.toggle();
    else if (action === 'back') this.seekBy(-10);
    else if (action === 'forward') this.seekBy(10);
    else if (action === 'back-short') this.seekBy(-5);
    else if (action === 'forward-short') this.seekBy(5);
    else if (action === 'mute') this.muted.set(!this.muted());
    else if (action === 'fullscreen') this.toggleFullscreen();
    else if (this.tracks().length) this.toggleCaptions();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  private readTexts(): VideoPlayerTexts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const result = { ...DEFAULT_TEXTS };
    for (const key of Object.keys(DEFAULT_TEXTS) as (keyof VideoPlayerTexts)[]) result[key] = aria[VIDEO_PLAYER_TRANSLATION_KEYS[key]] ?? DEFAULT_TEXTS[key];
    return result;
  }
}

/** `m:ss`, or `h:mm:ss` from an hour on. */
function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
