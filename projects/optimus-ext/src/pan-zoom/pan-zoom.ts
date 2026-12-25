import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { PanZoomController } from './pan-zoom-controller';
import { DEFAULT_ZOOM_LIMITS, type Viewport } from './pan-zoom-model';
import { PanZoomStyle } from './pan-zoom-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PanZoomPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  world?: Record<string, unknown>;
  dock?: Record<string, unknown>;
  toolbar?: Record<string, unknown>;
  button?: Record<string, unknown>;
  zoom?: Record<string, unknown>;
}

/**
 * The texts it speaks, keys of Optimus's `translation.aria`: the toolbar's name, each button's name
 * and `minimapLabel` of the minimap part (`{count}`).
 */
export const PAN_ZOOM_TRANSLATION_KEYS = {
  label: 'oxPanZoomLabel',
  zoomIn: 'oxPanZoomZoomIn',
  zoomOut: 'oxPanZoomZoomOut',
  fit: 'oxPanZoomFit',
  reset: 'oxPanZoomReset',
  minimapLabel: 'oxPanZoomMinimapLabel',
  showMinimap: 'oxPanZoomMinimapShow',
  hideMinimap: 'oxPanZoomMinimapHide',
} as const;

/** The name of a text of `ox-pan-zoom` and its minimap part. */
export type PanZoomTextKey = keyof typeof PAN_ZOOM_TRANSLATION_KEYS;

/** The English texts, used where Optimus's translation has none. */
export const DEFAULT_PAN_ZOOM_TEXTS: Readonly<Record<PanZoomTextKey, string>> = {
  label: 'View controls',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  reset: 'Actual size (100%)',
  minimapLabel: 'Overview of {count} items; press or drag to move the view there',
  showMinimap: 'Show the overview',
  hideMinimap: 'Hide the overview',
};

/** Replaces each `{name}` of `text` by the value of `params.name`. */
export function fillPanZoomText(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** The texts from Optimus's translation, English where a key is missing. */
export function readPanZoomTexts(translation: unknown): Readonly<Record<PanZoomTextKey, string>> {
  const aria = ((translation as { aria?: Readonly<Record<string, unknown>> } | null | undefined)?.aria ?? {}) as Readonly<Record<string, unknown>>;
  return Object.fromEntries(
    (Object.keys(DEFAULT_PAN_ZOOM_TEXTS) as PanZoomTextKey[]).map((key) => {
      const value = aria[PAN_ZOOM_TRANSLATION_KEYS[key]];
      return [key, typeof value === 'string' ? value : DEFAULT_PAN_ZOOM_TEXTS[key]];
    }),
  ) as Record<PanZoomTextKey, string>;
}

/** The closest `ox-pan-zoom`, which a part such as `ox-pan-zoom-minimap` finds by injection. */
export const OX_PAN_ZOOM = new InjectionToken<OxPanZoom>('OX_PAN_ZOOM');

/** What the toolbar's template gets: the state to read and drive, the percentage and the button names. */
export interface PanZoomControlsView {
  readonly $implicit: PanZoomController;
  /** The scale as a whole percentage. */
  readonly percent: number;
  readonly texts: Readonly<Record<PanZoomTextKey, string>>;
}

/**
 * Draws the toolbar in place of the default zoom buttons: your own buttons, a slider. Call the
 * controller's `zoomIn()`, `zoomOut()`, `fit()` and `reset()`.
 */
@Directive({ selector: 'ng-template[oxPanZoomControls]' })
export class OxPanZoomControls {
  readonly template = inject<TemplateRef<PanZoomControlsView>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxPanZoomControls, context: unknown): context is PanZoomControlsView {
    void context;
    return true;
  }
}

/** What the overview template gets: the state a minimap draws. */
export interface PanZoomOverviewView {
  readonly $implicit: PanZoomController;
}

/**
 * Draws what sits above the toolbar: an overview (`ox-pan-zoom-minimap`, with the controller it
 * needs as `[panZoom]`), a legend. The same as projecting the part inside `ox-pan-zoom`.
 */
@Directive({ selector: 'ng-template[oxPanZoomOverview]' })
export class OxPanZoomOverview {
  readonly template = inject<TemplateRef<PanZoomOverviewView>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxPanZoomOverview, context: unknown): context is PanZoomOverviewView {
    void context;
    return true;
  }
}

const PAN_ZOOM_INSTANCE = new InjectionToken<OxPanZoom>('PAN_ZOOM_INSTANCE');

/** Elements that are a control of their own: a press on them is not a pan, and their keys are theirs. */
const OWN_CONTROLS = 'input, textarea, select, button, [contenteditable="true"]';

/**
 * A surface the viewer pans and zooms: drag the background, turn the wheel, pinch with two fingers,
 * press `+` `-` `0` `F` (and the arrow keys when the surface itself has focus). What is inside is
 * the world and moves with it; a toolbar with zoom, fit and actual size sits in the corner, and
 * parts such as `ox-pan-zoom-minimap` dock above it. The surface owns no content: a graph, an
 * image, a diagram. Give it a size (it fills nothing by itself).
 *
 * Content marked `oxPanZoomFixed` stays where it is while the world moves (an empty-state line).
 *
 * ```html
 * <ox-pan-zoom style="height: 24rem" focusable>
 *   <img src="map.png" alt="" />
 *   <ox-pan-zoom-minimap [items]="items" />
 * </ox-pan-zoom>
 * ```
 */
@Component({
  selector: 'ox-pan-zoom',
  imports: [Bind, ButtonModule, Tooltip, NgTemplateOutlet],
  template: `
    <div [class]="cx('world')" [pBind]="ptm('world')" [style.transform]="controller().transform()">
      <ng-content />
    </div>
    <ng-content select="[oxPanZoomFixed]" />
    <div [class]="cx('dock')" [pBind]="ptm('dock')" (pointerdown)="$event.stopPropagation()">
      @if (ownOverview(); as overview) {
        <ng-container [ngTemplateOutlet]="overview" [ngTemplateOutletContext]="{ $implicit: controller() }" />
      }
      <ng-content select="ox-pan-zoom-minimap" />
      @if (controls()) {
        @if (ownControls(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="controlsView()" />
        } @else {
          <div [class]="cx('toolbar')" [pBind]="ptm('toolbar')" role="toolbar" [attr.aria-label]="texts().label">
            <p-button
              type="button"
              icon="pi pi-search-minus"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [styleClass]="cx('button')"
              [pt]="{ root: ptm('button') }"
              [ariaLabel]="texts().zoomOut"
              [pTooltip]="texts().zoomOut + ' — −'"
              tooltipPosition="top"
              [showDelay]="150"
              (onClick)="controller().zoomOut()"
            />
            <span [class]="cx('zoom')" [pBind]="ptm('zoom')" aria-live="polite">{{ percent() }}%</span>
            <p-button
              type="button"
              icon="pi pi-search-plus"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [styleClass]="cx('button')"
              [pt]="{ root: ptm('button') }"
              [ariaLabel]="texts().zoomIn"
              [pTooltip]="texts().zoomIn + ' — +'"
              tooltipPosition="top"
              [showDelay]="150"
              (onClick)="controller().zoomIn()"
            />
            <p-button
              type="button"
              icon="pi pi-expand"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [styleClass]="cx('button')"
              [pt]="{ root: ptm('button') }"
              [ariaLabel]="texts().fit"
              [pTooltip]="texts().fit + ' — F'"
              tooltipPosition="top"
              [showDelay]="150"
              (onClick)="controller().fit()"
            />
            <p-button
              type="button"
              icon="pi pi-replay"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [styleClass]="cx('button')"
              [pt]="{ root: ptm('button') }"
              [ariaLabel]="texts().reset"
              [pTooltip]="texts().reset + ' — 0'"
              tooltipPosition="top"
              [showDelay]="150"
              (onClick)="controller().reset()"
            />
            @for (extra of controller().extraControls(); track extra) {
              <ng-container [ngTemplateOutlet]="extra" />
            }
          </div>
        }
      }
    </div>
  `,
  providers: [
    PanZoomStyle,
    { provide: PAN_ZOOM_INSTANCE, useExisting: OxPanZoom },
    { provide: PARENT_INSTANCE, useExisting: OxPanZoom },
    { provide: OX_PAN_ZOOM, useExisting: OxPanZoom },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '[attr.tabindex]': 'focusable() ? 0 : null',
    '[attr.role]': 'ariaLabel() ? "group" : null',
    '[attr.aria-label]': 'ariaLabel()',
    '(wheel)': 'onWheel($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerUp($event)',
    '(keydown)': 'onKeyDown($event)',
  },
  hostDirectives: [Bind],
})
export class OxPanZoom extends BaseComponent<PanZoomPassThrough> {
  componentName = 'OxPanZoom';
  $pcOxPanZoom: OxPanZoom | undefined = inject(PAN_ZOOM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PanZoomStyle);

  /**
   * The state to drive the surface with; by default its own. A host that draws its own world gives
   * one it created, so parts and its own code share it.
   */
  readonly panZoom = input<PanZoomController | null>(null);
  /** The smallest scale: 0.2 is 20 %. */
  readonly minZoom = input(DEFAULT_ZOOM_LIMITS.min);
  /** The largest scale: 3 is 300 %. */
  readonly maxZoom = input(DEFAULT_ZOOM_LIMITS.max);
  /** The smallest scale the automatic fit goes to, so a big world starts readable at its beginning instead of as a speck. */
  readonly readableZoom = input(0.6);
  /** The toolbar with zoom out, the scale, zoom in, fit and actual size. */
  readonly controls = input(true, { transform: booleanAttribute });
  /** The wheel zooms about the pointer; switch it off where the page should scroll over the surface. */
  readonly wheelZoom = input(true, { transform: booleanAttribute });
  /** Makes the surface a tab stop, so its keys work with nothing inside it focused; the arrow keys then pan. */
  readonly focusable = input(false, { transform: booleanAttribute });
  /** CSS selector of what inside the surface a press must leave alone (a node a host drags itself). */
  readonly panIgnore = input('');
  /** The accessible name of the surface (already translated); none when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxPanZoomControls` as an input, for a wrapper that passes its own content on. */
  readonly controlsTemplate = input<TemplateRef<PanZoomControlsView> | null>(null);
  /** `oxPanZoomOverview` as an input, for a wrapper that passes its own content on. */
  readonly overviewTemplate = input<TemplateRef<PanZoomOverviewView> | null>(null);

  /** The view changed: panned, zoomed or fitted. */
  readonly onViewChange = output<Viewport>();
  /** A press and release on the background that was not a drag (a host deselects with it). */
  readonly onSurfaceClick = output<void>();

  private readonly controlsSlot = contentChild(OxPanZoomControls);
  private readonly overviewSlot = contentChild(OxPanZoomOverview);
  protected readonly ownControls = computed(() => this.controlsTemplate() ?? this.controlsSlot()?.template ?? null);
  protected readonly ownOverview = computed(() => this.overviewTemplate() ?? this.overviewSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readPanZoomTexts(this.config.translation))), {
    initialValue: readPanZoomTexts(this.config.translation),
  });

  private readonly own = new PanZoomController(DEFAULT_ZOOM_LIMITS, 0.6);
  /** The state in use: the `panZoom` given, or the surface's own. */
  readonly controller = computed(() => this.panZoom() ?? this.own);
  protected readonly percent = computed(() => Math.round(this.controller().view().k * 100));
  protected readonly controlsView = computed<PanZoomControlsView>(() => ({ $implicit: this.controller(), percent: this.percent(), texts: this.texts() }));

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly pressed = signal<number | null>(null);

  constructor() {
    super();
    effect(() => {
      const controller = this.controller();
      controller.limits.set({ min: this.minZoom(), max: this.maxZoom() });
      controller.readableZoom.set(this.readableZoom());
    });
    effect(() => this.controller().observe(this.element, this.destroyRef));
    effect(() => this.onViewChange.emit(this.controller().view()));
  }

  /** The world point under a pointer event, for a host that places things where the viewer pointed. */
  toWorld(event: { clientX: number; clientY: number }): { x: number; y: number } {
    return this.controller().toWorld(event, this.element);
  }

  protected onWheel(event: WheelEvent): void {
    if (!this.wheelZoom()) return;
    this.controller().onWheel(event, this.element);
  }

  protected onPointerDown(event: PointerEvent): void {
    const target = event.target as Element | null;
    const ignore = this.panIgnore();
    if (target?.closest('.ox-pan-zoom-dock') || (ignore && target?.closest(ignore))) return;
    this.pressed.set(event.button === 0 ? event.pointerId : null);
    this.controller().onPointerDown(event, this.element);
  }

  protected onPointerMove(event: PointerEvent): void {
    this.controller().onPointerMove(event, this.element);
  }

  protected onPointerUp(event: PointerEvent): void {
    const dragged = this.controller().onPointerUp(event);
    const clicked = this.pressed() === event.pointerId && !dragged && event.type === 'pointerup';
    if (this.pressed() === event.pointerId) this.pressed.set(null);
    if (clicked) this.onSurfaceClick.emit();
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented) return;
    const target = event.target as Element | null;
    if (target?.closest(OWN_CONTROLS)) return;
    if (this.controller().onKey(event, target === this.element)) event.preventDefault();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
