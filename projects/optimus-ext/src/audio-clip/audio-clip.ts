import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, model, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ProgressSpinnerModule } from '@openng/optimus-ui/progressspinner';
import { OxWaveform } from 'optimus-ext/waveform';
import { map } from 'rxjs';
import { audioKeyAction, formatClipTime } from './audio-clip-model';
import { AudioClipStyle } from './audio-clip-style';

/**
 * The picture above the clip's title: cover art, a generated image, an icon. It is shown in a
 * square box, so the content should fill it.
 */
@Directive({ selector: 'ng-template[oxAudioClipArt]' })
export class OxAudioClipArt {
  /** The slot's template. */
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AudioClipPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  art?: Record<string, unknown>;
  title?: Record<string, unknown>;
  wave?: Record<string, unknown>;
  controls?: Record<string, unknown>;
  spinner?: Record<string, unknown>;
  time?: Record<string, unknown>;
  preparing?: Record<string, unknown>;
}

/** Every text the clip shows or speaks. */
export interface AudioClipTexts {
  /** The waveform's name. */
  seek: string;
  play: string;
  pause: string;
  /** Ten seconds back. */
  back: string;
  /** Ten seconds forward. */
  forward: string;
  mute: string;
  unmute: string;
  /** Shown while there is no `src` yet. */
  preparing: string;
}

/**
 * The texts: `seek`, `play`, `pause`, `back`, `forward`, `mute` and `unmute` are spoken, so keys of
 * Optimus's `translation.aria`; `preparing` is visible, a top-level key of `translation`. Set them
 * with `Optimus.setTranslation`.
 */
export const AUDIO_CLIP_TRANSLATION_KEYS = {
  seek: 'oxAudioClipSeek',
  play: 'oxAudioClipPlay',
  pause: 'oxAudioClipPause',
  back: 'oxAudioClipBack',
  forward: 'oxAudioClipForward',
  mute: 'oxAudioClipMute',
  unmute: 'oxAudioClipUnmute',
  preparing: 'oxAudioClipPreparing',
} as const;

const DEFAULT_TEXTS: AudioClipTexts = {
  seek: 'Position in the recording',
  play: 'Play (K)',
  pause: 'Pause (K)',
  back: 'Back 10 seconds (J)',
  forward: 'Forward 10 seconds (L)',
  mute: 'Mute (M)',
  unmute: 'Unmute (M)',
  preparing: 'Preparing the sound…',
};

const AUDIO_CLIP_INSTANCE = new InjectionToken<OxAudioClip>('AUDIO_CLIP_INSTANCE');

/** Runs `tick` once a frame, while `running` holds. */
function frameLoop(running: () => boolean, tick: () => void): void {
  effect((onCleanup) => {
    if (!running() || typeof requestAnimationFrame === 'undefined') return;
    let frame = requestAnimationFrame(function step() {
      untracked(tick);
      frame = requestAnimationFrame(step);
    });
    onCleanup(() => cancelAnimationFrame(frame));
  });
}

/**
 * One recording played for real: its waveform to seek on (click, drag or the arrow keys), play and
 * pause, 10 seconds back and forward, mute and the time; a voice memo, a sound in a photo library.
 * `src` is a file or blob URL; while it is `null` the clip says it is being prepared. `[(time)]`
 * lets a page resume where the viewer left off and `onEnded` fires at the end. With `hotkeys` (on
 * by default) Space or K, J and L, and M work anywhere on the page while it is shown, as in a
 * full-window viewer. Put a picture above the title with an `oxAudioClipArt` template.
 *
 * ```html
 * <ox-audio-clip [src]="url" [peaks]="peaks" [duration]="24" title="Voice memo" [(time)]="time" />
 * ```
 */
@Component({
  selector: 'ox-audio-clip',
  imports: [Bind, NgTemplateOutlet, ButtonModule, ProgressSpinnerModule, OxWaveform],
  template: `
    @let t = text();
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @if (artSlot(); as slot) {
        <div [class]="cx('art')" [pBind]="ptm('art')"><ng-container *ngTemplateOutlet="slot" /></div>
      }
      <p [class]="cx('title')" [pBind]="ptm('title')">{{ title() }}</p>
      @if (src(); as url) {
        <audio #audio [src]="url" [muted]="muted()" preload="auto" (loadedmetadata)="onMetadata()" (timeupdate)="onTimeUpdate()" (play)="playing.set(true)" (pause)="playing.set(false)" (ended)="onAudioEnded()"></audio>
      }
      <ox-waveform [class]="cx('wave')" [peaks]="peaks()" [duration]="length()" [position]="time()" [disabled]="!src()" [ariaLabel]="t.seek" [formatter]="format" (seek)="seek($event)" />
      <div [class]="cx('controls')" [pBind]="ptm('controls')">
        @if (src()) {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-replay" [ariaLabel]="t.back" [attr.title]="t.back" (onClick)="seekBy(-10)" />
          <p-button type="button" severity="secondary" [text]="true" [rounded]="true" [icon]="playing() ? 'pi pi-pause' : 'pi pi-play'" [ariaLabel]="playing() ? t.pause : t.play" [attr.title]="playing() ? t.pause : t.play" (onClick)="toggle()" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-forward" [ariaLabel]="t.forward" [attr.title]="t.forward" (onClick)="seekBy(10)" />
        } @else {
          <p-progressspinner [class]="cx('spinner')" strokeWidth="6" aria-hidden="true" />
          <span [class]="cx('preparing')" [pBind]="ptm('preparing')" role="status">{{ t.preparing }}</span>
        }
        <span [class]="cx('time')" [pBind]="ptm('time')"><span>{{ timeText() }}</span> / {{ lengthText() }}</span>
        <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="muted() ? 'pi pi-volume-off' : 'pi pi-volume-up'" [ariaLabel]="muted() ? t.unmute : t.mute" [attr.title]="muted() ? t.unmute : t.mute" (onClick)="muted.set(!muted())" />
      </div>
    </div>
  `,
  providers: [AudioClipStyle, { provide: AUDIO_CLIP_INSTANCE, useExisting: OxAudioClip }, { provide: PARENT_INSTANCE, useExisting: OxAudioClip }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(keydown)': 'keepWaveformKeys($event)' },
  hostDirectives: [Bind],
})
export class OxAudioClip extends BaseComponent<AudioClipPassThrough> {
  componentName = 'OxAudioClip';
  $pcOxAudioClip: OxAudioClip | undefined = inject(AUDIO_CLIP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AudioClipStyle);

  /** The recording (a file or blob URL); `null` while it is being made ready, which the clip shows. */
  readonly src = input<string | null>(null);
  /** The waveform's bar heights, 0 to 1, left to right (measured from the file, or made up for a sample). */
  readonly peaks = input.required<readonly number[]>();
  /** Length in seconds, until the file reports its own. */
  readonly duration = input(0);
  /** The recording's name, above the waveform. */
  readonly title = input('');
  /** Starts at once. */
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Its keys work anywhere on the page while it is shown. */
  readonly hotkeys = input(true, { transform: booleanAttribute });
  /** Texts from the caller instead of the translation (any subset). */
  readonly texts = input<Partial<AudioClipTexts>>({});
  /** The picture above the title; the same as an `oxAudioClipArt` template inside the element. */
  readonly artTemplate = input<TemplateRef<unknown> | null>(null);
  /** The playhead in seconds (two-way): bind it to resume where the viewer left off. */
  readonly time = model(0);
  /** Whether it plays (two-way). */
  readonly playing = model(false);
  /** Whether the sound is off (two-way). */
  readonly muted = model(false);
  /** It played to the end. */
  readonly onEnded = output<void>();

  private readonly audio = viewChild<ElementRef<HTMLAudioElement>>('audio');
  private readonly artDirective = contentChild(OxAudioClipArt);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly realLength = signal(0);

  protected readonly format = formatClipTime;
  protected readonly text = computed<AudioClipTexts>(() => ({ ...this.translated(), ...this.texts() }));
  protected readonly artSlot = computed(() => this.artTemplate() ?? this.artDirective()?.template ?? null);
  protected readonly length = computed(() => this.realLength() || this.duration());
  protected readonly timeText = computed(() => formatClipTime(this.time()));
  protected readonly lengthText = computed(() => formatClipTime(this.length()));

  constructor() {
    super();
    effect(() => {
      const audio = this.audio()?.nativeElement;
      const playing = this.playing();
      if (!audio) return;
      if (playing && audio.paused) void audio.play().catch(() => this.playing.set(false));
      else if (!playing && !audio.paused) audio.pause();
    });
    // The playhead once a frame while playing (`timeupdate` alone moves it in quarter seconds).
    frameLoop(this.playing, () => {
      const audio = this.audio()?.nativeElement;
      if (audio) this.time.set(audio.currentTime);
    });
    afterNextRender(() => {
      if (this.autoplay()) untracked(() => this.playing.set(true));
    });
    const onKey = (event: KeyboardEvent): void => this.onHotkey(event);
    window.addEventListener('keydown', onKey, true);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('keydown', onKey, true));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Plays or pauses; at the end it plays from the start. Nothing happens before there is a `src`. */
  toggle(): void {
    if (!this.src()) return;
    if (!this.playing() && this.time() >= this.length() - 0.05) this.seek(0);
    this.playing.set(!this.playing());
  }

  /** Moves the playhead by `seconds` (negative goes back). */
  seekBy(seconds: number): void {
    this.seek(this.time() + seconds);
  }

  /** Moves the playhead to `seconds`, kept inside the recording. */
  seek(seconds: number): void {
    const next = Math.min(this.length(), Math.max(0, seconds));
    this.time.set(next);
    const audio = this.audio()?.nativeElement;
    if (audio) audio.currentTime = next;
  }

  /** The waveform's arrows are its own: a viewer around the clip (previous, next) must not also act on them. */
  protected keepWaveformKeys(event: KeyboardEvent): void {
    if (event.defaultPrevented && event.target instanceof HTMLElement && event.target.closest('[role="slider"]')) event.stopPropagation();
  }

  protected onMetadata(): void {
    const audio = this.audio()?.nativeElement;
    if (!audio) return;
    if (Number.isFinite(audio.duration)) this.realLength.set(audio.duration);
    if (this.time() > 0 && this.time() < audio.duration) audio.currentTime = this.time();
    if (this.playing() && audio.paused) void audio.play().catch(() => this.playing.set(false));
  }

  protected onTimeUpdate(): void {
    const audio = this.audio()?.nativeElement;
    if (audio) this.time.set(audio.currentTime);
  }

  protected onAudioEnded(): void {
    this.playing.set(false);
    this.onEnded.emit();
  }

  private onHotkey(event: KeyboardEvent): void {
    if (!this.hotkeys() || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest('input, textarea, [contenteditable="true"], [role="slider"]')) return;
    const action = audioKeyAction(event.key, !!target?.closest('button, a'));
    if (!action) return;
    if (action === 'toggle') this.toggle();
    else if (action === 'back') this.seekBy(-10);
    else if (action === 'forward') this.seekBy(10);
    else this.muted.set(!this.muted());
    event.preventDefault();
    event.stopPropagation();
  }

  private readTexts(): AudioClipTexts {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const result = { ...DEFAULT_TEXTS };
    for (const key of Object.keys(DEFAULT_TEXTS) as (keyof AudioClipTexts)[]) {
      const name = AUDIO_CLIP_TRANSLATION_KEYS[key];
      const value = key === 'preparing' ? translation[name] : aria[name];
      if (typeof value === 'string') result[key] = value;
    }
    return result;
  }
}
