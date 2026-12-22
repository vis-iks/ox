import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, ViewEncapsulation, afterNextRender, booleanAttribute, computed, forwardRef, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { SignaturePadStyle } from './signature-pad-style';

/** A stroke: points as shares (0 to 1) of the surface's width and height, so it survives a resize. */
export type SignatureStroke = readonly { readonly x: number; readonly y: number }[];

/** The value changed: a stroke was added, undone or the pad cleared. `value` is the PNG data URL, or `null` when empty. */
export interface SignaturePadChangeEvent {
  readonly originalEvent: Event | null;
  readonly value: string | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SignaturePadPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  surface?: Record<string, unknown>;
  canvas?: Record<string, unknown>;
  line?: Record<string, unknown>;
  x?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  undo?: Record<string, unknown>;
  clear?: Record<string, unknown>;
}

/**
 * Its texts, as keys of Optimus's `translation`: `hint`, `undo` and `clear` are visible; the others
 * are spoken, under `translation.aria`. `{count}` is filled in.
 */
export const SIGNATURE_PAD_TRANSLATION_KEYS = {
  hint: 'oxSignaturePadHint',
  surface: 'oxSignaturePadSurface',
  undo: 'oxSignaturePadUndo',
  clear: 'oxSignaturePadClear',
  penDown: 'oxSignaturePadPenDown',
  penUp: 'oxSignaturePadPenUp',
  strokes: 'oxSignaturePadStrokes',
  empty: 'oxSignaturePadEmpty',
} as const;

const DEFAULT_TEXTS = { hint: 'Draw here', undo: 'Undo', clear: 'Clear' };
const DEFAULT_ARIA = {
  surface: 'Draw with a pointer, or press Enter to put the pen down, move it with the arrow keys and press Enter to lift it. Backspace undoes the last stroke.',
  penDown: 'Pen down',
  penUp: 'Pen up',
  strokes: '{count} strokes',
  empty: 'Empty',
};

const SIGNATURE_PAD_INSTANCE = new InjectionToken<OxSignaturePad>('SIGNATURE_PAD_INSTANCE');

export const SIGNATURE_PAD_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxSignaturePad),
  multi: true,
};

/** Pen steps of the keyboard, as shares of the surface; Shift takes the large one. */
const STEP = 0.02;
const STEP_LARGE = 0.06;

/**
 * A canvas ink in `canvas` to a PNG data URL, trimmed to its ink plus `margin` pixels; `null` when
 * the canvas holds no ink.
 */
export function trimCanvas(canvas: HTMLCanvasElement, margin = 6): string | null {
  const context = canvas.getContext('2d');
  if (!context || !canvas.width || !canvas.height) return null;
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) return null;
  const x = Math.max(0, left - margin);
  const y = Math.max(0, top - margin);
  const w = Math.min(width, right + margin + 1) - x;
  const h = Math.min(height, bottom + margin + 1) - y;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')?.drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return out.toDataURL('image/png');
}

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * The drawing surface of a signature: draw with a mouse, finger or pen, undo a stroke, clear. The
 * value is a PNG data URL, in ink on a transparent background and trimmed to the ink, or `null`
 * while the pad is empty. A form control (`ngModel`, `formControl`).
 *
 * Keyboard: the surface is one tab stop; Enter or Space puts the pen down or lifts it, the arrow
 * keys move it (Shift for larger steps), Backspace undoes a stroke, Escape lifts the pen. A text
 * alternative (a typed name) is for the caller to offer next to it.
 *
 * ```html
 * <ox-signature-pad [(ngModel)]="signature" />
 * ```
 */
@Component({
  selector: 'ox-signature-pad',
  imports: [Bind, ButtonModule],
  template: `
    <div [class]="cx('surface')" [pBind]="ptm('surface')">
      <canvas
        #pad
        [class]="cx('canvas')"
        [pBind]="ptm('canvas')"
        role="img"
        [attr.tabindex]="$disabled() ? null : 0"
        [attr.aria-label]="surfaceLabel()"
        [attr.aria-disabled]="$disabled() || null"
        (pointerdown)="down($event)"
        (pointermove)="move($event)"
        (pointerup)="up($event)"
        (pointercancel)="up($event)"
        (keydown)="onKey($event)"
        (blur)="leaveCanvas()"
      ></canvas>
      <span [class]="cx('line')" [pBind]="ptm('line')" aria-hidden="true"><span [class]="cx('x')" [pBind]="ptm('x')">×</span></span>
      @if (!strokes().length && !current()) {
        <span [class]="cx('hint')" [pBind]="ptm('hint')">{{ hint() ?? texts().hint }}</span>
      }
    </div>
    <div [class]="cx('actions')" [pBind]="ptm('actions')">
      <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-undo" [label]="texts().undo" [disabled]="$disabled() || !strokes().length" [pt]="ptm('undo')" (onClick)="undo($event)" />
      <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-eraser" [label]="texts().clear" [disabled]="$disabled() || !strokes().length" [pt]="ptm('clear')" (onClick)="clear($event)" />
    </div>
    <span [class]="cx('srOnly')" role="status" aria-live="polite">{{ status() }}</span>
  `,
  providers: [SIGNATURE_PAD_VALUE_ACCESSOR, SignaturePadStyle, { provide: SIGNATURE_PAD_INSTANCE, useExisting: OxSignaturePad }, { provide: PARENT_INSTANCE, useExisting: OxSignaturePad }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSignaturePad extends BaseEditableHolder<SignaturePadPassThrough> {
  componentName = 'OxSignaturePad';
  $pcOxSignaturePad: OxSignaturePad | undefined = inject(SIGNATURE_PAD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SignaturePadStyle);

  /** A shorter surface (initials). */
  readonly compact = input(false, { transform: booleanAttribute });
  /** The ink of the PNG, any CSS colour; by default the pad's own ink token. */
  readonly ink = input<string | null>(null);
  /** The pen's width in CSS pixels. */
  readonly penWidth = input(2.25);
  /** The PNG's size against the surface's: 2 draws it at twice the size. */
  readonly exportScale = input(2);
  /** What is being drawn (`Signature`, `Initials`): the start of the surface's spoken name, before the keyboard instructions. */
  readonly label = input<string | null>(null);
  /** The text shown while empty; by default from the translation. */
  readonly hint = input<string | null>(null);
  /** A stroke was added, undone, or the pad cleared. */
  readonly onChange = output<SignaturePadChangeEvent>();

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('pad');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The strokes made so far. */
  readonly strokes = signal<readonly SignatureStroke[]>([]);
  /** The stroke being drawn. */
  protected readonly current = signal<{ x: number; y: number }[] | null>(null);
  /** Where the keyboard pen is, once a key has moved it; `null` for a pointer user. */
  private readonly pen = signal<{ x: number; y: number } | null>(null);
  protected readonly status = signal('');

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly surfaceLabel = computed(() => (this.label() ? `${this.label()}. ${this.aria().surface}` : this.aria().surface));
  protected readonly texts = computed(() => this.translated().texts);
  protected readonly aria = computed(() => this.translated().aria);

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    // Keep the canvas's pixels in step with its size, redrawing the strokes.
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.redraw());
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
      this.redraw();
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    const next = typeof value === 'string' && value ? value : null;
    setModelValue?.(next);
    // A value from outside cannot be turned back into strokes; an empty one clears the pad.
    if (next === null && this.strokes().length) {
      this.strokes.set([]);
      this.redraw();
    }
  }

  /** Removes the last stroke. */
  undo(event: Event | null = null): void {
    if (this.$disabled() || !this.strokes().length) return;
    this.strokes.set(this.strokes().slice(0, -1));
    this.status.set(this.statusText());
    this.commit(event);
  }

  /** Removes every stroke. */
  clear(event: Event | null = null): void {
    if (this.$disabled() || (!this.strokes().length && !this.current())) return;
    this.current.set(null);
    this.strokes.set([]);
    this.status.set(this.aria().empty);
    this.commit(event);
  }

  protected down(event: PointerEvent): void {
    if (this.$disabled()) return;
    const point = this.point(event);
    if (!point) return;
    event.preventDefault();
    if (this.current()) this.endStroke(event);
    this.pen.set(null);
    try {
      (event.target as Element).setPointerCapture?.(event.pointerId);
    } catch {
      // A synthetic pointer has nothing to capture.
    }
    this.current.set([point]);
    this.redraw();
  }

  protected move(event: PointerEvent): void {
    const stroke = this.current();
    if (!stroke || this.pen()) return;
    const point = this.point(event);
    if (!point) return;
    stroke.push(point);
    this.redraw();
  }

  protected up(event: Event): void {
    if (this.pen()) return;
    this.endStroke(event);
  }

  protected leaveCanvas(): void {
    if (this.pen()) {
      this.endStroke(null);
      this.pen.set(null);
      this.redraw();
    }
    this.onModelTouched();
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.$disabled() || event.altKey || event.metaKey) return;
    const key = event.key;
    const moves: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (key in moves) {
      event.preventDefault();
      const step = event.shiftKey ? STEP_LARGE : STEP;
      const from = this.pen() ?? { x: 0.5, y: 0.5 };
      const to = { x: Math.min(1, Math.max(0, from.x + moves[key][0] * step)), y: Math.min(1, Math.max(0, from.y + moves[key][1] * step)) };
      this.pen.set(to);
      this.current()?.push(to);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (this.current()) {
        this.endStroke(event);
        this.status.set(`${this.aria().penUp}. ${this.statusText()}`);
      } else {
        const at = this.pen() ?? { x: 0.5, y: 0.5 };
        this.pen.set(at);
        this.current.set([at]);
        this.status.set(this.aria().penDown);
      }
    } else if (key === 'Escape' && this.current()) {
      event.preventDefault();
      this.endStroke(event);
      this.status.set(`${this.aria().penUp}. ${this.statusText()}`);
    } else if (key === 'Backspace' || key === 'Delete' || ((event.ctrlKey || event.metaKey) && key === 'z')) {
      event.preventDefault();
      this.undo(event);
    } else return;
    this.redraw();
  }

  private point(event: PointerEvent): { x: number; y: number } | null {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  }

  private endStroke(event: Event | null): void {
    const stroke = this.current();
    this.current.set(null);
    if (!stroke) return;
    // A tap is a dot: two points at the same place.
    this.strokes.set([...this.strokes(), stroke.length > 1 ? stroke : [stroke[0], { x: stroke[0].x + 0.002, y: stroke[0].y }]]);
    this.commit(event);
  }

  private commit(event: Event | null): void {
    this.redraw();
    const value = this.strokes().length ? this.exportImage() : null;
    this.writeModelValue(value);
    this.onModelChange(value);
    this.onChange.emit({ originalEvent: event, value });
  }

  private statusText(): string {
    const count = this.strokes().length;
    return count ? fill(this.aria().strokes, { count }) : this.aria().empty;
  }

  private draw(canvas: HTMLCanvasElement, strokes: readonly SignatureStroke[], color: string, width: number): void {
    const context = canvas.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const stroke of strokes) {
      context.beginPath();
      stroke.forEach((point, i) => {
        const x = point.x * canvas.width;
        const y = point.y * canvas.height;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.stroke();
    }
  }

  private redraw(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const current = this.current();
    const color = getComputedStyle(canvas).color || 'currentColor';
    this.draw(canvas, current ? [...this.strokes(), current] : this.strokes(), color, this.penWidth() * ratio);
    // The keyboard pen: a ring where the next point goes.
    const pen = this.pen();
    const context = canvas.getContext('2d');
    if (pen && context) {
      context.beginPath();
      context.lineWidth = ratio;
      context.strokeStyle = color;
      context.arc(pen.x * canvas.width, pen.y * canvas.height, 5 * ratio, 0, Math.PI * 2);
      context.stroke();
    }
  }

  /** The strokes in ink at `exportScale` times the surface's size, trimmed. */
  private exportImage(): string | null {
    const canvas = this.canvasRef()?.nativeElement;
    const scale = this.exportScale();
    const out = document.createElement('canvas');
    out.width = Math.max(160 * scale, (canvas?.clientWidth ?? 240 * scale) * scale);
    out.height = Math.max(60 * scale, (canvas?.clientHeight ?? 80 * scale) * scale);
    this.draw(out, this.strokes(), this.ink() ?? (canvas ? getComputedStyle(canvas).color : '') ?? 'black', this.penWidth() * scale);
    return trimCanvas(out, 8);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): { texts: typeof DEFAULT_TEXTS; aria: typeof DEFAULT_ARIA } {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const keys = SIGNATURE_PAD_TRANSLATION_KEYS;
    const text = (from: Readonly<Record<string, unknown>>, key: string, fallback: string): string => (typeof from[key] === 'string' ? (from[key] as string) : fallback);
    return {
      texts: {
        hint: text(translation, keys.hint, DEFAULT_TEXTS.hint),
        undo: text(translation, keys.undo, DEFAULT_TEXTS.undo),
        clear: text(translation, keys.clear, DEFAULT_TEXTS.clear),
      },
      aria: {
        surface: text(aria, keys.surface, DEFAULT_ARIA.surface),
        penDown: text(aria, keys.penDown, DEFAULT_ARIA.penDown),
        penUp: text(aria, keys.penUp, DEFAULT_ARIA.penUp),
        strokes: text(aria, keys.strokes, DEFAULT_ARIA.strokes),
        empty: text(aria, keys.empty, DEFAULT_ARIA.empty),
      },
    };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_SIGNATURE_PAD_IMPORTS = [OxSignaturePad] as const;
