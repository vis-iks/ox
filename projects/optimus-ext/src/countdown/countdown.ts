import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxProgressRing, type ProgressRingSeverity } from 'optimus-ext/progress-ring';
import { map } from 'rxjs';
import { CountdownStyle } from './countdown-style';

/** Attributes for each element, through `pt` (`{ face: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface CountdownPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  head?: Record<string, unknown>;
  label?: Record<string, unknown>;
  state?: Record<string, unknown>;
  row?: Record<string, unknown>;
  face?: Record<string, unknown>;
  actions?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`. Spoken ones are under `translation.aria`
 * (`start`, `pause`, `extend` with `{time}`, `reset`, `dismiss`, `left` with `{time}`); the visible
 * ones are top-level (`running`, `paused`, `done`).
 */
export const COUNTDOWN_TRANSLATION_KEYS = {
  start: 'oxCountdownStart',
  pause: 'oxCountdownPause',
  extend: 'oxCountdownExtend',
  reset: 'oxCountdownReset',
  dismiss: 'oxCountdownDismiss',
  left: 'oxCountdownLeft',
  running: 'oxCountdownRunning',
  paused: 'oxCountdownPaused',
  done: 'oxCountdownDone',
} as const;

const DEFAULT_ARIA = {
  oxCountdownStart: 'Start',
  oxCountdownPause: 'Pause',
  oxCountdownExtend: 'Add {time}',
  oxCountdownReset: 'Reset',
  oxCountdownDismiss: 'Remove',
  oxCountdownLeft: '{time} left',
};
const DEFAULT_TEXTS = {
  oxCountdownRunning: 'Running',
  oxCountdownPaused: 'Paused',
  oxCountdownDone: 'Time is up',
};

const COUNTDOWN_INSTANCE = new InjectionToken<OxCountdown>('COUNTDOWN_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/** `75` as `1:15`, `3700` as `1:01:40`: minutes and seconds, with hours from the first hour. */
export function countdownFace(seconds: number): string {
  const s = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`;
}

/** Seconds left in a countdown of `duration`, as a share gone, a whole per cent from 0 to 100. */
export function countdownPercent(duration: number, remaining: number): number {
  if (!(duration > 0)) return 100;
  return Math.round(Math.min(100, Math.max(0, (100 * (duration - remaining)) / duration)));
}

/**
 * One countdown as a compact card: what it is for, its state in words (*Running*, *Paused*, *Time
 * is up*), the time left, a ring of how much has gone, and start/pause, add time, reset and remove.
 * It keeps no clock: the page owns the time and passes `remaining` (and `running`) each tick, so
 * a countdown keeps going while this card is not on screen. `onFinish` fires once when `remaining`
 * reaches zero: the hook for a sound or a notification.
 *
 * ```html
 * <ox-countdown label="Simmer" [duration]="600" [remaining]="left()" [running]="on()"
 *   (onToggle)="toggle()" (onExtend)="add($event)" (onReset)="reset()" (onDismiss)="remove()" />
 * ```
 */
@Component({
  selector: 'ox-countdown',
  imports: [Bind, ButtonModule, OxProgressRing],
  template: `
    <div [class]="cx('head')" [pBind]="ptm('head')">
      <span [class]="cx('label')" [pBind]="ptm('label')">{{ label() }}</span>
      <span [class]="cx('state')" [pBind]="ptm('state')">{{ stateText() }}</span>
    </div>
    <div [class]="cx('row')" [pBind]="ptm('row')">
      <ox-progress-ring
        size="normal"
        [value]="percent()"
        [showValue]="false"
        [severity]="tone()"
        [doneSeverity]="null"
        [label]="label()"
        [valueText]="leftText()"
      />
      <span role="timer" [class]="cx('face')" [pBind]="ptm('face')" [attr.aria-label]="leftText()">{{ face() }}</span>
      <span [class]="cx('actions')" [pBind]="ptm('actions')">
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          [icon]="running() ? 'pi pi-pause' : 'pi pi-play'"
          [ariaLabel]="running() ? aria().oxCountdownPause : aria().oxCountdownStart"
          (onClick)="onToggle.emit()"
        />
        @if (step() > 0) {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="extendLabel()" (onClick)="onExtend.emit(step())" />
        }
        <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-refresh" [ariaLabel]="aria().oxCountdownReset" (onClick)="onReset.emit()" />
        @if (dismissible()) {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="aria().oxCountdownDismiss" (onClick)="onDismiss.emit()" />
        }
      </span>
    </div>
  `,
  providers: [CountdownStyle, { provide: COUNTDOWN_INSTANCE, useExisting: OxCountdown }, { provide: PARENT_INSTANCE, useExisting: OxCountdown }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'group', '[attr.aria-label]': 'label()' },
  hostDirectives: [Bind],
})
export class OxCountdown extends BaseComponent<CountdownPassThrough> {
  componentName = 'OxCountdown';
  $pcOxCountdown: OxCountdown | undefined = inject(COUNTDOWN_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CountdownStyle);

  /** What it is for (`Simmer`): its name, for everyone. */
  readonly label = input('');
  /** The whole time, in seconds: the ring shows how much of it has gone. */
  readonly duration = input(0);
  /** Seconds left. */
  readonly remaining = input(0);
  /** Counting down now; the page ticks `remaining` while it is. */
  readonly running = input(false, { transform: booleanAttribute });
  /** Seconds the add button adds; `0` hides the button. */
  readonly step = input(60);
  /** Show the remove button. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** How the time left reads; `1:15` by default. */
  readonly formatter = input<((seconds: number) => string) | null>(null);
  /** The language of the *Add 1 minute* label (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  /** Start or pause was pressed: the page decides which, from `running`. */
  readonly onToggle = output<void>();
  /** The add button, with `step` seconds. */
  readonly onExtend = output<number>();
  /** The reset button was pressed: put `remaining` back to `duration` (and stop, if you want to). */
  readonly onReset = output<void>();
  /** The remove button was pressed: take the countdown off the page. Only shown while `dismissible`. */
  readonly onDismiss = output<void>();
  /** `remaining` reached zero (not when it starts at zero): ring a bell. */
  readonly onFinish = output<void>();

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly aria = computed(() => this.translated().aria);
  protected readonly texts = computed(() => this.translated().texts);

  readonly done = computed(() => this.remaining() <= 0);
  protected readonly percent = computed(() => countdownPercent(this.duration(), this.remaining()));
  protected readonly tone = computed<ProgressRingSeverity>(() => (this.done() ? 'warn' : this.running() ? 'primary' : 'secondary'));
  protected readonly face = computed(() => (this.formatter() ?? countdownFace)(this.remaining()));
  protected readonly leftText = computed(() => fill(this.aria().oxCountdownLeft, { time: this.face() }));
  protected readonly stateText = computed(() => (this.done() ? this.texts().oxCountdownDone : this.running() ? this.texts().oxCountdownRunning : this.texts().oxCountdownPaused));
  protected readonly extendLabel = computed(() => fill(this.aria().oxCountdownExtend, { time: this.stepText() }));
  private readonly stepText = computed(() => {
    const step = this.step();
    const whole = step % 60 === 0;
    try {
      return new Intl.NumberFormat(this.locale(), { style: 'unit', unit: whole ? 'minute' : 'second', unitDisplay: 'long' }).format(whole ? step / 60 : step);
    } catch {
      return String(step);
    }
  });

  private readonly wasDone = signal<boolean | null>(null);

  constructor() {
    super();
    effect(() => {
      const done = this.done();
      const before = untracked(this.wasDone);
      this.wasDone.set(done);
      if (before === false && done) untracked(() => this.onFinish.emit());
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): { texts: typeof DEFAULT_TEXTS; aria: typeof DEFAULT_ARIA } {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const pick = <T extends Record<string, string>>(defaults: T, from: Readonly<Record<string, unknown>>): T => {
      const out: Record<string, string> = {};
      for (const [key, fallback] of Object.entries(defaults)) out[key] = typeof from[key] === 'string' ? (from[key] as string) : fallback;
      return out as T;
    };
    return { texts: pick(DEFAULT_TEXTS, translation), aria: pick(DEFAULT_ARIA, aria) };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_COUNTDOWN_IMPORTS = [OxCountdown] as const;
