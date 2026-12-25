import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { SliderModule } from '@openng/optimus-ui/slider';
import { map } from 'rxjs';
import { IMAGE_CROP_MAX_ZOOM, type ImageCropRect, imageCropCentre, imageCropRect } from './image-cropper-geometry';
import { ImageCropperStyle } from './image-cropper-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ImageCropperPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  view?: Record<string, unknown>;
  image?: Record<string, unknown>;
  mask?: Record<string, unknown>;
  zoom?: Record<string, unknown>;
  slider?: Record<string, unknown>;
}

/** The texts it speaks. */
export interface ImageCropperTexts {
  /** The crop window's name, with how to use it. */
  label: string;
  /** The zoom slider's name. */
  zoom: string;
}

/** The texts, as keys of Optimus's `translation.aria` (set them with `Optimus.setTranslation`). */
export const IMAGE_CROPPER_TRANSLATION_KEYS = { label: 'oxImageCropperLabel', zoom: 'oxImageCropperZoom' } as const;

const DEFAULT_TEXTS: ImageCropperTexts = { label: 'Crop the picture: drag to move, scroll or + and - to zoom', zoom: 'Zoom' };

const IMAGE_CROPPER_INSTANCE = new InjectionToken<OxImageCropper>('IMAGE_CROPPER_INSTANCE');

const KEY_STEP = 12;

/**
 * Crops a picture: the picture sits under a window (a circle or a rectangle of any aspect) that you
 * drag, zoom with the wheel, a slider, or + / - and the arrow keys. It knows no upload and no
 * encoding: give it a decoded picture (`image`, and `src` its URL) and read `rect()` (the window in
 * the picture's own pixels, also emitted through `onChange`) to draw the result on a canvas.
 *
 * ```html
 * <ox-image-cropper #crop [src]="url" [image]="img" shape="circle" />
 * <button (click)="save(crop.rect())">Use</button>
 * ```
 */
@Component({
  selector: 'ox-image-cropper',
  imports: [Bind, FormsModule, SliderModule],
  template: `
    <div
      [class]="cx('view')"
      [pBind]="ptm('view')"
      tabindex="0"
      role="group"
      [attr.aria-label]="label() ?? text().label"
      (pointerdown)="down($event)"
      (pointermove)="move($event)"
      (pointerup)="up($event)"
      (pointercancel)="up($event)"
      (wheel)="wheel($event)"
      (keydown)="key($event)"
    >
      @if (src(); as src) {
        <img
          [class]="cx('image')"
          [pBind]="ptm('image')"
          alt=""
          draggable="false"
          [src]="src"
          [style.left.px]="left()"
          [style.top.px]="top()"
          [style.width.px]="displayWidth()"
        />
      }
      <span [class]="cx('mask')" [pBind]="ptm('mask')" aria-hidden="true"></span>
    </div>
    <div [class]="cx('zoom')" [pBind]="ptm('zoom')">
      <i class="pi pi-search-minus" aria-hidden="true"></i>
      <p-slider
        [styleClass]="cx('slider')"
        [autofocus]="false"
        [min]="1"
        [max]="maxZoom()"
        [step]="0.01"
        [ariaLabel]="zoomLabel() ?? text().zoom"
        [ngModel]="zoom()"
        (ngModelChange)="setZoom($event)"
        [pt]="ptm('slider')"
      />
      <i class="pi pi-search-plus" aria-hidden="true"></i>
    </div>
  `,
  providers: [ImageCropperStyle, { provide: IMAGE_CROPPER_INSTANCE, useExisting: OxImageCropper }, { provide: PARENT_INSTANCE, useExisting: OxImageCropper }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root', { circle: shape() === 'circle' })",
    '[style.--ox-image-cropper-width.px]': 'viewWidth()',
    '[style.--ox-image-cropper-height.px]': 'viewHeight()',
  },
  hostDirectives: [Bind],
})
export class OxImageCropper extends BaseComponent<ImageCropperPassThrough> {
  componentName = 'OxImageCropper';
  $pcOxImageCropper: OxImageCropper | undefined = inject(IMAGE_CROPPER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ImageCropperStyle);

  /** The picture's URL (an object URL or `data:` URL). */
  readonly src = input<string | null>(null);
  /** The same picture, decoded: its size sets the window, and the caller draws the result from it. */
  readonly image = input<HTMLImageElement | null>(null);
  /** The window's outline: a circle masks the picture around it, a rectangle is the window itself. */
  readonly shape = input<'circle' | 'rect'>('circle');
  /** The window's width over its height; a circle is always 1. */
  readonly aspect = input(1);
  /** The window's longer side, in CSS px. */
  readonly viewSize = input(224);
  /** The largest zoom: 1 shows the largest window that fits the picture. */
  readonly maxZoom = input(IMAGE_CROP_MAX_ZOOM);
  /** The window's name; default from the translation. */
  readonly label = input<string | null>(null);
  /** The zoom slider's name; default from the translation. */
  readonly zoomLabel = input<string | null>(null);
  /** The zoom, from 1; set again to a new picture's whole view. */
  readonly zoom = model(1);
  /** The window moved or zoomed: its rect, in the picture's pixels. */
  readonly onChange = output<ImageCropRect>();

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly text = computed(() => this.translated());

  /** The window's centre in the picture's own pixels. */
  private readonly centre = signal({ x: 0, y: 0 });
  private readonly drag = signal<{ id: number; x: number; y: number } | null>(null);

  private readonly ratio = computed(() => (this.shape() === 'circle' || !(this.aspect() > 0) ? 1 : this.aspect()));
  protected readonly viewWidth = computed(() => (this.ratio() >= 1 ? this.viewSize() : this.viewSize() * this.ratio()));
  protected readonly viewHeight = computed(() => (this.ratio() >= 1 ? this.viewSize() / this.ratio() : this.viewSize()));

  private readonly natural = computed(() => {
    const image = this.image();
    return image ? { width: image.naturalWidth, height: image.naturalHeight } : { width: 1, height: 1 };
  });

  /** The window onto the picture, in its own pixels. */
  readonly rect = computed<ImageCropRect>(() => {
    const { width, height } = this.natural();
    return imageCropRect(width, height, this.zoom(), this.centre(), this.ratio(), this.maxZoom());
  });
  /** Screen px per picture px. */
  private readonly scale = computed(() => this.viewWidth() / this.rect().width);
  protected readonly left = computed(() => -this.rect().x * this.scale());
  protected readonly top = computed(() => -this.rect().y * this.scale());
  protected readonly displayWidth = computed(() => this.natural().width * this.scale());

  constructor() {
    super();
    // A new picture starts whole and centred.
    effect(() => {
      const { width, height } = this.natural();
      this.image();
      untracked(() => {
        this.zoom.set(1);
        this.centre.set({ x: width / 2, y: height / 2 });
      });
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected setZoom(value: number): void {
    if (!Number.isFinite(value)) return;
    // Zoom around the window's centre; the rect clamps the centre inside the picture.
    const centre = imageCropCentre(this.rect());
    this.zoom.set(Math.min(this.maxZoom(), Math.max(1, value)));
    const { width, height } = this.natural();
    this.centre.set(imageCropCentre(imageCropRect(width, height, this.zoom(), centre, this.ratio(), this.maxZoom())));
    this.onChange.emit(this.rect());
  }

  protected down(event: PointerEvent): void {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.drag.set({ id: event.pointerId, x: event.clientX, y: event.clientY });
  }

  protected move(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.id !== event.pointerId) return;
    this.panBy(event.clientX - drag.x, event.clientY - drag.y);
    this.drag.set({ id: event.pointerId, x: event.clientX, y: event.clientY });
  }

  protected up(event: PointerEvent): void {
    if (this.drag()?.id === event.pointerId) this.drag.set(null);
  }

  protected wheel(event: WheelEvent): void {
    event.preventDefault();
    this.setZoom(this.zoom() * Math.exp(-event.deltaY * 0.0015));
  }

  protected key(event: KeyboardEvent): void {
    const pan: Record<string, readonly [number, number]> = { ArrowLeft: [KEY_STEP, 0], ArrowRight: [-KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] };
    const step = pan[event.key];
    if (step) this.panBy(step[0], step[1]);
    else if (event.key === '+' || event.key === '=') this.setZoom(this.zoom() * 1.15);
    else if (event.key === '-') this.setZoom(this.zoom() / 1.15);
    else return;
    event.preventDefault();
  }

  /** Moves the picture by screen px: the window moves the other way over it. */
  private panBy(dx: number, dy: number): void {
    const scale = this.scale();
    const { x, y } = imageCropCentre(this.rect());
    const { width, height } = this.natural();
    this.centre.set(imageCropCentre(imageCropRect(width, height, this.zoom(), { x: x - dx / scale, y: y - dy / scale }, this.ratio(), this.maxZoom())));
    this.onChange.emit(this.rect());
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): ImageCropperTexts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[IMAGE_CROPPER_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      zoom: aria[IMAGE_CROPPER_TRANSLATION_KEYS.zoom] ?? DEFAULT_TEXTS.zoom,
    };
  }
}
