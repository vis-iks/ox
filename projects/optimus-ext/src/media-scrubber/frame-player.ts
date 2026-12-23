import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, effect, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { type FramePlayerFrame, frameDistance, frameTimeFormat } from './frame-player-model';
import { FramePlayerStyle } from './frame-player-style';
import { OxMediaScrubber, type ScrubberSpan } from './media-scrubber';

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
 * step on; a scrubber over every frame, paler after "now"; the frame's time (or date) and how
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
  imports: [Bind, ButtonModule, OxMediaScrubber, TooltipModule],
  template: `
    @let t = text();
    <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-label]="ariaLabel() ?? t.label">
      <div [class]="cx('buttons')" [pBind]="ptm('buttons')">
        <p-button
          type="button"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          [styleClass]="cx('button')"
          [pt]="{ root: ptm('button') }"
          [ariaLabel]="t.previous"
          [pTooltip]="t.previousHint"
          tooltipPosition="top"
          [showDelay]="400"
          [disabled]="!count() || (!loop() && current() === 0)"
          (onClick)="step(-1)"
        >
          <ng-template #icon><svg [class]="cx('icon')" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2.5a.75.75 0 0 1 1.5 0v4.6l7-4.7c.6-.4 1.5 0 1.5.8v9.6c0 .8-.9 1.2-1.5.8l-7-4.7v4.6a.75.75 0 0 1-1.5 0z" /></svg></ng-template>
        </p-button>
        <p-button
          type="button"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          [styleClass]="cx('play')"
          [pt]="{ root: ptm('button') }"
          [ariaLabel]="playing() ? t.pause : t.play"
          [pTooltip]="t.playHint"
          tooltipPosition="top"
          [showDelay]="400"
          [disabled]="count() < 2"
          (onClick)="toggle()"
        >
          <ng-template #icon>@if (playing()) { <svg [class]="cx('icon')" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2h1.8a.7.7 0 0 1 .7.7v10.6a.7.7 0 0 1-.7.7H4.5a.7.7 0 0 1-.7-.7V2.7a.7.7 0 0 1 .7-.7zM9.7 2h1.8a.7.7 0 0 1 .7.7v10.6a.7.7 0 0 1-.7.7H9.7a.7.7 0 0 1-.7-.7V2.7a.7.7 0 0 1 .7-.7z" /></svg> } @else { <svg [class]="cx('icon')" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2.7c0-.8.9-1.3 1.6-.9l8 5.3c.6.4.6 1.4 0 1.8l-8 5.3c-.7.4-1.6-.1-1.6-.9z" /></svg> }</ng-template>
        </p-button>
        <p-button
          type="button"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          [styleClass]="cx('button')"
          [pt]="{ root: ptm('button') }"
          [ariaLabel]="t.next"
          [pTooltip]="t.nextHint"
          tooltipPosition="top"
          [showDelay]="400"
          [disabled]="!count() || (!loop() && current() === count() - 1)"
          (onClick)="step(1)"
        >
          <ng-template #icon><svg [class]="cx('icon')" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M13 2.5a.75.75 0 0 0-1.5 0v4.6l-7-4.7c-.6-.4-1.5 0-1.5.8v9.6c0 .8.9 1.2 1.5.8l7-4.7v4.6a.75.75 0 0 0 1.5 0z" /></svg></ng-template>
        </p-button>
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
        <ox-media-scrubber
          variant="line"
          [value]="current()"
          [max]="max()"
          [round]="1"
          [disabled]="count() < 2"
          [ariaLabel]="t.scrub"
          [valueText]="spoken()"
          [spans]="aheadSpan()"
          [pt]="ptm('slider')"
          (onSeek)="seek($event)"
        />
        <div [class]="cx('ticks', { dense: count() > 40 })" [pBind]="ptm('ticks')" aria-hidden="true">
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
            <span [class]="cx('scaleEnd', { crowded: position(nowIndex()) > 0 && position(nowIndex()) < 25 })">{{ clock(frames()[0].time) }}</span>
            @if (nowIndex() > 0 && nowIndex() < frames().length - 1) {
              <span [class]="cx('scaleNow')" [pBind]="ptm('scaleNow')" [style.left.%]="position(nowIndex())">{{ t.now }}</span>
            }
            <span [class]="cx('scaleEnd', { crowded: position(nowIndex()) > 75 && position(nowIndex()) < 100 })">{{ clock(frames()[frames().length - 1].time) }}</span>
          }
        </div>
      </div>
      <p-button
        type="button"
        severity="secondary"
        [text]="true"
        [rounded]="true"
        [styleClass]="cx('loop')"
        [pt]="{ root: loopAttributes() }"
        [ariaLabel]="t.loop"
        [pTooltip]="t.loop"
        tooltipPosition="top"
        [showDelay]="400"
        (onClick)="loop.set(!loop())"
      >
        <ng-template #icon><svg [class]="cx('icon')" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 1.5 13.5 4 11 6.5M13.5 4H5a2.5 2.5 0 0 0-2.5 2.5V8M5 14.5 2.5 12 5 9.5M2.5 12H11a2.5 2.5 0 0 0 2.5-2.5V8" /></svg></ng-template>
      </p-button>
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
  /** Builds a frame's clock text itself; by default the time in `locale`, or the date when the frames are days apart. */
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
    const far = frameDistance(minutes);
    if (far) return new Intl.RelativeTimeFormat(this.locale(), { numeric: 'auto' }).format(far.value, far.unit);
    return fill(minutes > 0 ? t.ahead : t.ago, { minutes: Math.abs(minutes) });
  });
  protected readonly spoken = computed(() => (this.frame() ? this.clock(this.frame()!.time) : null));
  /** What is after "now", drawn paler on the bar. */
  protected readonly aheadSpan = computed<readonly ScrubberSpan[]>(() => (this.nowIndex() < this.max() ? [{ id: 'ahead', from: this.nowIndex(), to: this.max() }] : []));
  private readonly formatter = computed(() => {
    const offset = this.utcOffsetSeconds();
    const format = new Intl.DateTimeFormat(this.locale(), { ...frameTimeFormat(this.frames()), ...(offset === null ? {} : { timeZone: 'UTC' }) });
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

  /** The loop button's state, over what `pt` gives it. */
  protected loopAttributes(): Record<string, unknown> {
    return { ...(this.ptm('button') as Record<string, unknown> | undefined), 'aria-pressed': this.loop() };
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

  protected seek(value: number): void {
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
