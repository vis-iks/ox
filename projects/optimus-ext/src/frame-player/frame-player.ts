import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, effect, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SliderModule } from '@openng/optimus-ui/slider';
import { map } from 'rxjs';
import { FramePlayerStyle } from './frame-player-style';

/** One frame of an animation: when it shows, and whether it is after "now" (a forecast, a planned state). */
export interface FramePlayerFrame {
  readonly id: string;
  /** Epoch milliseconds. */
  readonly time: number;
  /** Drawn after the "now" mark. */
  readonly future?: boolean;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface FramePlayerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  group?: Record<string, unknown>;
  buttons?: Record<string, unknown>;
  button?: Record<string, unknown>;
  time?: Record<string, unknown>;
  clock?: Record<string, unknown>;
  relative?: Record<string, unknown>;
  track?: Record<string, unknown>;
  slider?: Record<string, unknown>;
  ticks?: Record<string, unknown>;
  tick?: Record<string, unknown>;
  scale?: Record<string, unknown>;
  scaleNow?: Record<string, unknown>;
}

/** Every text the player shows or speaks. */
export interface FramePlayerTexts {
  /** The group's name. */
  label: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  loop: string;
  /** The scrubber's name. */
  scrub: string;
  /** Tooltips of the previous, next and play buttons (they may name the key). */
  previousHint: string;
  nextHint: string;
  playHint: string;
  /** The frame is at "now", also the mark's name on the scale. */
  now: string;
  /** `{minutes}` before "now". */
  ago: string;
  /** `{minutes}` after "now". */
  ahead: string;
  /** No frames. */
  empty: string;
}

/**
 * The texts, as keys of Optimus's `translation`: spoken ones in `aria` (`label`, `previous`, `next`,
 * `play`, `pause`, `loop`, `scrub` and the three hints), visible ones at the top level (`now`, `ago`
 * and `ahead` with `{minutes}`, `empty`). Set them with `Optimus.setTranslation`.
 */
export const FRAME_PLAYER_TRANSLATION_KEYS = {
  label: 'oxFramePlayerLabel',
  previous: 'oxFramePlayerPrevious',
  next: 'oxFramePlayerNext',
  play: 'oxFramePlayerPlay',
  pause: 'oxFramePlayerPause',
  loop: 'oxFramePlayerLoop',
  scrub: 'oxFramePlayerScrub',
  previousHint: 'oxFramePlayerPreviousHint',
  nextHint: 'oxFramePlayerNextHint',
  playHint: 'oxFramePlayerPlayHint',
  now: 'oxFramePlayerNow',
  ago: 'oxFramePlayerAgo',
  ahead: 'oxFramePlayerAhead',
  empty: 'oxFramePlayerEmpty',
} as const;

const DEFAULT_TEXTS: FramePlayerTexts = {
  label: 'Frames',
  previous: 'Previous frame',
  next: 'Next frame',
  play: 'Play',
  pause: 'Pause',
  loop: 'Loop',
  scrub: 'Frame',
  previousHint: 'Previous frame (←)',
  nextHint: 'Next frame (→)',
  playHint: 'Play or pause (Space)',
  now: 'Now',
  ago: '{minutes} min ago',
  ahead: 'In {minutes} min',
  empty: 'No frames',
};

const SPOKEN: readonly (keyof FramePlayerTexts)[] = ['label', 'previous', 'next', 'play', 'pause', 'loop', 'scrub', 'previousHint', 'nextHint', 'playHint'];

const FRAME_PLAYER_INSTANCE = new InjectionToken<OxFramePlayer>('FRAME_PLAYER_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** Where a key press came from that the player must leave alone: typing, a button, the slider. */
function ownedElsewhere(event: KeyboardEvent): boolean {
  const target = event.target;
  if (!(target instanceof HTMLElement) || event.ctrlKey || event.metaKey || event.altKey) return true;
  if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return true;
  return !!target.closest('[role="slider"], [role="dialog"], [role="menu"], [role="listbox"]');
}

/**
 * Plays a sequence of timed frames: a replay, a timelapse, an animation. Step back, play or pause,
 * step on; a scrubber over every frame with the part after "now" marked; the frame's time and how
 * far it is from now; loop on or off. Space plays or pauses and the left and right arrows step,
 * while focus is in the player, or anywhere on the page with `globalKeys` (typing is left alone).
 * The caller draws the frames; `[(index)]`, `[(playing)]` and `[(loop)]` are its state.
 *
 * ```html
 * <ox-frame-player [frames]="frames" [(index)]="i" [(playing)]="playing" locale="en" />
 * ```
 */
@Component({
  selector: 'ox-frame-player',
  imports: [Bind, FormsModule, ButtonModule, SliderModule],
  template: `
    @let t = text();
    <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-label]="ariaLabel() ?? t.label">
      <div [class]="cx('buttons')" [pBind]="ptm('buttons')">
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          icon="pi pi-step-backward"
          [styleClass]="cx('button')"
          [ariaLabel]="t.previous"
          [attr.title]="t.previousHint"
          [disabled]="!count() || (!loop() && current() === 0)"
          (onClick)="step(-1)"
        />
        <p-button
          type="button"
          size="small"
          [rounded]="true"
          [icon]="playing() ? 'pi pi-pause' : 'pi pi-play'"
          [styleClass]="cx('button')"
          [ariaLabel]="playing() ? t.pause : t.play"
          [attr.title]="t.playHint"
          [disabled]="count() < 2"
          (onClick)="toggle()"
        />
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          icon="pi pi-step-forward"
          [styleClass]="cx('button')"
          [ariaLabel]="t.next"
          [attr.title]="t.nextHint"
          [disabled]="!count() || (!loop() && current() === count() - 1)"
          (onClick)="step(1)"
        />
      </div>
      <div [class]="cx('time')" [pBind]="ptm('time')">
        @if (frame(); as f) {
          <strong [class]="cx('clock')" [pBind]="ptm('clock')">{{ clock(f.time) }}</strong>
          <span [class]="cx('relative', { future: f.future })" [pBind]="ptm('relative')">{{ relativeText() }}</span>
        } @else {
          <span [class]="cx('relative', {})" [pBind]="ptm('relative')">{{ t.empty }}</span>
        }
      </div>
      <div [class]="cx('track')" [pBind]="ptm('track')">
        <p-slider
          [autofocus]="false"
          [min]="0"
          [max]="max()"
          [step]="1"
          [disabled]="count() < 2"
          [ariaLabel]="t.scrub"
          [ngModel]="current()"
          (ngModelChange)="seek($event)"
          [pt]="sliderPt()"
        />
        <div [class]="cx('ticks')" [pBind]="ptm('ticks')" aria-hidden="true">
          @for (f of frames(); track f.id; let i = $index) {
            <span
              [class]="cx('tick', { future: f.future, now: i === nowIndex(), active: i === current() })"
              [pBind]="ptm('tick')"
              [style.left.%]="position(i)"
            ></span>
          }
        </div>
        <div [class]="cx('scale')" [pBind]="ptm('scale')" aria-hidden="true">
          @if (frames().length) {
            <span>{{ clock(frames()[0].time) }}</span>
            @if (nowIndex() > 0 && nowIndex() < frames().length - 1) {
              <span [class]="cx('scaleNow')" [pBind]="ptm('scaleNow')" [style.left.%]="position(nowIndex())">{{ t.now }}</span>
            }
            <span>{{ clock(frames()[frames().length - 1].time) }}</span>
          }
        </div>
      </div>
      <p-button
        type="button"
        size="small"
        severity="secondary"
        [text]="!loop()"
        [rounded]="true"
        icon="pi pi-replay"
        [styleClass]="cx('button')"
        [ariaLabel]="t.loop"
        [attr.aria-pressed]="loop()"
        [attr.title]="t.loop"
        (onClick)="loop.set(!loop())"
      />
    </div>
  `,
  providers: [FramePlayerStyle, { provide: FRAME_PLAYER_INSTANCE, useExisting: OxFramePlayer }, { provide: PARENT_INSTANCE, useExisting: OxFramePlayer }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '(keydown)': 'onKey($event, false)',
    '(document:keydown)': 'onKey($event, true)',
  },
  hostDirectives: [Bind],
})
export class OxFramePlayer extends BaseComponent<FramePlayerPassThrough> {
  componentName = 'OxFramePlayer';
  $pcOxFramePlayer: OxFramePlayer | undefined = inject(FRAME_PLAYER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(FramePlayerStyle);

  /** The frames in time order; the caller draws each one from the `index`. */
  readonly frames = input<readonly FramePlayerFrame[]>([]);
  /** The frame on show. */
  readonly index = model(0);
  /** Whether it steps through the frames on its own (two-way); it stops on a manual step or, without `loop`, at the last frame. */
  readonly playing = model(false);
  /** Whether playing and stepping wrap from the last frame to the first (two-way). */
  readonly loop = model(true);
  /** Milliseconds each frame stays while playing. */
  readonly interval = input(600);
  /** Extra milliseconds on the last frame before a loop starts again. */
  readonly endPause = input(1400);
  /** The instant "now" (epoch ms) offsets are counted from; the last frame not marked `future` when null. */
  readonly now = input<number | null>(null);
  /** Shows clock times at this offset from UTC (a place's own time); the browser's zone when null. */
  readonly utcOffsetSeconds = input<number | null>(null);
  /** The language of the clock times; the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** Builds a frame's clock text itself; by default hours and minutes in `locale`. */
  readonly timeFormatter = input<((time: number) => string) | null>(null);
  /** Space and the arrows work anywhere on the page, not only with focus in the player. */
  readonly globalKeys = input(false, { transform: booleanAttribute });
  /** The group's accessible name; default from the translation. */
  readonly ariaLabel = input<string | null>(null);
  /** Texts from the caller instead of the translation (any subset). */
  readonly texts = input<Partial<FramePlayerTexts>>({});

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly text = computed<FramePlayerTexts>(() => ({ ...this.translated(), ...this.texts() }));
  protected readonly count = computed(() => this.frames().length);
  protected readonly max = computed(() => Math.max(0, this.count() - 1));
  protected readonly current = computed(() => Math.min(Math.max(0, this.index()), this.max()));
  protected readonly frame = computed<FramePlayerFrame | null>(() => this.frames()[this.current()] ?? null);
  /** The last frame that is not after "now". */
  protected readonly nowIndex = computed(() => {
    let last = -1;
    this.frames().forEach((frame, i) => {
      if (!frame.future) last = i;
    });
    return last < 0 ? 0 : last;
  });
  private readonly nowTime = computed(() => this.now() ?? this.frames()[this.nowIndex()]?.time ?? 0);
  protected readonly offsetMinutes = computed(() => {
    const frame = this.frame();
    return frame ? Math.round((frame.time - this.nowTime()) / 60_000) : 0;
  });
  protected readonly relativeText = computed(() => {
    const t = this.text();
    const minutes = this.offsetMinutes();
    if (minutes === 0) return t.now;
    return fill(minutes > 0 ? t.ahead : t.ago, { minutes: Math.abs(minutes) });
  });
  protected readonly sliderPt = computed(() => ({
    ...this.ptm('slider'),
    handle: { 'aria-valuetext': this.frame() ? this.clock(this.frame()!.time) : undefined },
  }));
  private readonly formatter = computed(() => {
    const offset = this.utcOffsetSeconds();
    const format = new Intl.DateTimeFormat(this.locale(), { hour: '2-digit', minute: '2-digit', ...(offset === null ? {} : { timeZone: 'UTC' }) });
    return (time: number): string => format.format(new Date(offset === null ? time : time + offset * 1000));
  });

  constructor() {
    super();
    // While playing: on to the next frame after `interval`, and from the last back to the first
    // after `endPause` (or stop there without loop).
    effect((onCleanup) => {
      if (!this.playing() || this.count() < 2) return;
      const index = this.current();
      const last = index >= this.max();
      if (last && !this.loop()) {
        this.playing.set(false);
        return;
      }
      const timer = setTimeout(() => this.index.set(last ? 0 : index + 1), last ? this.interval() + this.endPause() : this.interval());
      onCleanup(() => clearTimeout(timer));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected position(i: number): number {
    return this.max() ? (i / this.max()) * 100 : 0;
  }

  protected clock(time: number): string {
    return (this.timeFormatter() ?? this.formatter())(time);
  }

  toggle(): void {
    if (this.count() < 2) return;
    // Play from the start when it stands on the last frame without loop.
    if (!this.playing() && !this.loop() && this.current() >= this.max()) this.index.set(0);
    this.playing.set(!this.playing());
  }

  step(delta: number): void {
    const count = this.count();
    if (!count) return;
    this.playing.set(false);
    const next = this.current() + delta;
    this.index.set(this.loop() ? (next + count) % count : Math.min(Math.max(0, next), count - 1));
  }

  protected seek(value: number | number[] | null): void {
    if (typeof value !== 'number') return;
    this.playing.set(false);
    this.index.set(value);
  }

  protected onKey(event: KeyboardEvent, fromDocument: boolean): void {
    // The document listener handles keys from outside the player; the host's from inside.
    const inside = event.target instanceof Node && this.host.nativeElement.contains(event.target);
    if (fromDocument && (!this.globalKeys() || inside)) return;
    if (event.defaultPrevented || ownedElsewhere(event)) return;
    if (event.key === ' ') this.toggle();
    else if (event.key === 'ArrowLeft') this.step(-1);
    else if (event.key === 'ArrowRight') this.step(1);
    else return;
    event.preventDefault();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): FramePlayerTexts {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const result = { ...DEFAULT_TEXTS };
    for (const key of Object.keys(DEFAULT_TEXTS) as (keyof FramePlayerTexts)[]) {
      const name = FRAME_PLAYER_TRANSLATION_KEYS[key];
      const value = SPOKEN.includes(key) ? aria[name] : translation[name];
      if (typeof value === 'string') result[key] = value;
    }
    return result;
  }
}
