import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { WaveformStyle } from './waveform-style';

/** A shaded stretch of the track (seconds), with a label. */
export interface WaveformRegion {
  readonly start: number;
  readonly end: number;
  readonly label: string;
}

/** A line at one moment (seconds), with a label. */
export interface WaveformMarker {
  readonly time: number;
  readonly label: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface WaveformPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  surface?: Record<string, unknown>;
  region?: Record<string, unknown>;
  regionLabel?: Record<string, unknown>;
  svg?: Record<string, unknown>;
  bars?: Record<string, unknown>;
  barsPlayed?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  marker?: Record<string, unknown>;
  markerLabel?: Record<string, unknown>;
  playhead?: Record<string, unknown>;
}

/**
 * The two texts it speaks, as keys of Optimus's `translation.aria` (set them with
 * `Optimus.setTranslation`); `{position}` and `{duration}` are filled in `valueText`.
 */
export const WAVEFORM_TRANSLATION_KEYS = { label: 'oxWaveformLabel', valueText: 'oxWaveformValueText' } as const;

const DEFAULT_TEXTS = {
  label: 'Waveform and position',
  valueText: '{position} of {duration}',
};

const WAVEFORM_INSTANCE = new InjectionToken<OxWaveform>('WAVEFORM_INSTANCE');

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** `m:ss`, the default way a time reads in the spoken position. */
export function formatWaveformTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Where a key moves the playhead (seconds), or `null`: arrows ±5 s (Shift ±15 s), Page ±30 s, Home/End. */
export function waveformKey(key: string, position: number, duration: number, shift = false): number | null {
  const step = shift ? 15 : 5;
  const moves: Record<string, number> = {
    ArrowLeft: position - step,
    ArrowDown: position - step,
    ArrowRight: position + step,
    ArrowUp: position + step,
    PageDown: position - 30,
    PageUp: position + 30,
    Home: 0,
    End: duration,
  };
  return key in moves ? clamp(moves[key], 0, duration) : null;
}

/**
 * A seek slider drawn as a waveform: the peaks as bars, the played part highlighted, regions
 * shaded with their labels and markers as dashed lines. Click, drag or the arrow keys seek; the
 * component only emits `seek`, the owner of the position decides what to do with it.
 *
 * ```html
 * <ox-waveform [peaks]="peaks" [duration]="180" [position]="pos()" (seek)="pos.set($event)" />
 * ```
 */
@Component({
  selector: 'ox-waveform',
  imports: [Bind],
  template: `
    <div
      #surface
      [class]="cx('surface')"
      [pBind]="ptm('surface')"
      role="slider"
      tabindex="0"
      [attr.aria-label]="ariaLabel() ?? aria().label"
      aria-valuemin="0"
      [attr.aria-valuemax]="duration()"
      [attr.aria-valuenow]="position()"
      [attr.aria-valuetext]="valueText()"
      [attr.aria-disabled]="disabled()"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp()"
      (pointercancel)="onPointerUp()"
      (keydown)="onKey($event)"
    >
      @for (box of regionBoxes(); track $index) {
        <div [class]="cx('region')" [pBind]="ptm('region')" [style.left.%]="box.left" [style.width.%]="box.width">
          <span [class]="cx('regionLabel')" [pBind]="ptm('regionLabel')">{{ box.region.label }}</span>
        </div>
      }
      <svg [class]="cx('svg')" [pBind]="ptm('svg')" [attr.viewBox]="'0 0 ' + width() + ' 100'" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <clipPath [attr.id]="clipId">
            <rect x="0" y="0" [attr.width]="progressWidth()" height="100" />
          </clipPath>
        </defs>
        <g [class]="cx('bars')" [pBind]="ptm('bars')">
          @for (peak of peaks(); track $index) {
            <rect [class]="cx('bar')" [pBind]="ptm('bar')" [attr.x]="$index * 3" [attr.y]="50 - peak * 46" width="2" [attr.height]="peak * 92" />
          }
        </g>
        <g [class]="cx('barsPlayed')" [pBind]="ptm('barsPlayed')" [attr.clip-path]="'url(#' + clipId + ')'">
          @for (peak of peaks(); track $index) {
            <rect [class]="cx('bar')" [pBind]="ptm('bar')" [attr.x]="$index * 3" [attr.y]="50 - peak * 46" width="2" [attr.height]="peak * 92" />
          }
        </g>
      </svg>
      @for (line of markerLines(); track $index) {
        <div [class]="cx('marker')" [pBind]="ptm('marker')" [style.left.%]="line.left">
          <span [class]="cx('markerLabel')" [pBind]="ptm('markerLabel')">{{ line.marker.label }}</span>
        </div>
      }
      <div [class]="cx('playhead')" [pBind]="ptm('playhead')" [style.left.%]="progress() * 100"></div>
    </div>
  `,
  providers: [WaveformStyle, { provide: WAVEFORM_INSTANCE, useExisting: OxWaveform }, { provide: PARENT_INSTANCE, useExisting: OxWaveform }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxWaveform extends BaseComponent<WaveformPassThrough> {
  componentName = 'OxWaveform';
  $pcOxWaveform: OxWaveform | undefined = inject(WAVEFORM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(WaveformStyle);

  /** The bar heights, 0–1, left to right; one bar each. */
  readonly peaks = input.required<readonly number[]>();
  /** Seconds. */
  readonly duration = input.required<number>();
  /** Seconds. */
  readonly position = input(0);
  /** Shaded, labelled stretches of the track (a chapter, a spoken part). */
  readonly regions = input<readonly WaveformRegion[]>([]);
  /** Labelled lines at single moments (a comment, a cue). */
  readonly markers = input<readonly WaveformMarker[]>([]);
  /** Stops click, drag and keys from seeking; the waveform is only shown. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The accessible name; by default the `oxWaveformLabel` text. */
  readonly ariaLabel = input<string | null>(null);
  /** How a time reads in the spoken position; `m:ss` by default. */
  readonly formatter = input<(seconds: number) => string>(formatWaveformTime);
  /** The moment (seconds) the user asks for, by click, drag or key. */
  readonly seek = output<number>();

  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  protected readonly clipId = `ox-waveform-clip-${++nextId}`;
  protected readonly dragging = signal(false);

  protected readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  protected readonly width = computed(() => this.peaks().length * 3);
  protected readonly progress = computed(() => (this.duration() > 0 ? clamp(this.position() / this.duration(), 0, 1) : 0));
  protected readonly progressWidth = computed(() => this.progress() * this.width());

  protected readonly regionBoxes = computed(() =>
    this.regions().map((region) => ({ region, left: this.percent(region.start), width: this.percent(region.end) - this.percent(region.start) })),
  );
  protected readonly markerLines = computed(() => this.markers().map((marker) => ({ marker, left: this.percent(marker.time) })));

  protected readonly valueText = computed(() => {
    const format = this.formatter();
    return fill(this.aria().valueText, { position: format(this.position()), duration: format(this.duration()) });
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.disabled() || event.button !== 0) return;
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // not an active pointer (a synthetic event): dragging still works while it stays over the surface
    }
    this.dragging.set(true);
    this.seekTo(event.clientX);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.dragging()) this.seekTo(event.clientX);
  }

  protected onPointerUp(): void {
    this.dragging.set(false);
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.disabled()) return;
    const next = waveformKey(event.key, this.position(), this.duration(), event.shiftKey);
    if (next === null) return;
    event.preventDefault();
    this.seek.emit(next);
  }

  private percent(seconds: number): number {
    return this.duration() > 0 ? clamp(seconds / this.duration(), 0, 1) * 100 : 0;
  }

  private seekTo(clientX: number): void {
    const rect = this.surface().nativeElement.getBoundingClientRect();
    if (rect.width === 0) return;
    this.seek.emit(Math.round(clamp((clientX - rect.left) / rect.width, 0, 1) * this.duration() * 10) / 10);
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[WAVEFORM_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      valueText: aria[WAVEFORM_TRANSLATION_KEYS.valueText] ?? DEFAULT_TEXTS.valueText,
    };
  }
}
