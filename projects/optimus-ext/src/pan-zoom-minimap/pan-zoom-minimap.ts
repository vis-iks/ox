import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import {
  type Bounds,
  MINIMAP_SIZE,
  type MinimapItem,
  OX_PAN_ZOOM,
  type PanZoomController,
  fillPanZoomText,
  minimapPoint,
  minimapWorld,
  readPanZoomTexts,
  visibleWorld,
} from 'optimus-ext/pan-zoom';
import { PanZoomMinimapStyle } from './pan-zoom-minimap-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PanZoomMinimapPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  item?: Record<string, unknown>;
  frame?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
}

const PAN_ZOOM_MINIMAP_INSTANCE = new InjectionToken<OxPanZoomMinimap>('PAN_ZOOM_MINIMAP_INSTANCE');

/**
 * An overview of the whole world with the visible area framed, docked above the toolbar of
 * `ox-pan-zoom`: press or drag on it to move the view there. Pointer only: the toolbar and the
 * surface's keys are the keyboard path. It adds a button to the toolbar that hides it. Inside
 * `ox-pan-zoom` it finds the surface by itself; for another one give `panZoom`.
 *
 * ```html
 * <ox-pan-zoom>
 *   <ox-pan-zoom-minimap [items]="items" />
 * </ox-pan-zoom>
 * ```
 */
@Component({
  selector: 'ox-pan-zoom-minimap',
  imports: [Bind, ButtonModule, Tooltip],
  template: `
    @if (controller(); as pz) {
      @if (shown()) {
        <!-- custom-visual: an overview of the whole world with the visible area framed -->
        <svg
          #svg
          [class]="cx('root')"
          [pBind]="ptm('root')"
          [attr.width]="size.width"
          [attr.height]="size.height"
          [attr.viewBox]="viewBox()"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          [attr.aria-label]="label()"
          (pointerdown)="onDown($event)"
          (pointermove)="onMove($event)"
          (pointerup)="onUp()"
          (pointercancel)="onUp()"
        >
          @for (item of items(); track item.id) {
            <rect [class]="cx('item')" [pBind]="ptm('item')" [attr.x]="item.x" [attr.y]="item.y" [attr.width]="item.width" [attr.height]="item.height" [style.fill]="item.tone ?? null" />
          }
          <rect
            [class]="cx('frame')"
            [pBind]="ptm('frame')"
            [attr.x]="visible().x"
            [attr.y]="visible().y"
            [attr.width]="visible().width"
            [attr.height]="visible().height"
            [attr.stroke-width]="hairline()"
          />
        </svg>
      }
    }
    <ng-template #toggle>
      <p-button
        type="button"
        icon="pi pi-map"
        severity="secondary"
        [text]="true"
        [rounded]="true"
        styleClass="ox-pan-zoom-button"
        [pt]="{ root: ptm('toggle') }"
        [ariaLabel]="hidden() ? texts().showMinimap : texts().hideMinimap"
        [pTooltip]="hidden() ? texts().showMinimap : texts().hideMinimap"
        tooltipPosition="top"
        [showDelay]="150"
        [attr.aria-pressed]="!hidden()"
        (onClick)="hidden.set(!hidden())"
      />
    </ng-template>
  `,
  providers: [PanZoomMinimapStyle, { provide: PAN_ZOOM_MINIMAP_INSTANCE, useExisting: OxPanZoomMinimap }, { provide: PARENT_INSTANCE, useExisting: OxPanZoomMinimap }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[style.display]': "'contents'" },
  hostDirectives: [Bind],
})
export class OxPanZoomMinimap extends BaseComponent<PanZoomMinimapPassThrough> {
  componentName = 'OxPanZoomMinimap';
  $pcOxPanZoomMinimap: OxPanZoomMinimap | undefined = inject(PAN_ZOOM_MINIMAP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PanZoomMinimapStyle);

  /** The shapes to draw: one rectangle per item of the world, in world coordinates. Nothing is drawn (and no button added) when empty. */
  readonly items = input<readonly MinimapItem[]>([]);
  /** The surface's state, for use outside `ox-pan-zoom` or beside a host that owns it; inside, leave it out. */
  readonly panZoom = input<PanZoomController | null>(null);

  protected readonly size = MINIMAP_SIZE;
  protected readonly hidden = signal(false);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readPanZoomTexts(this.config.translation))), {
    initialValue: readPanZoomTexts(this.config.translation),
  });

  private readonly injected = inject(OX_PAN_ZOOM, { optional: true });
  protected readonly controller = computed<PanZoomController | null>(() => this.panZoom() ?? this.injected?.controller() ?? null);
  protected readonly shown = computed(() => !this.hidden() && this.items().length > 0);
  protected readonly label = computed(() => fillPanZoomText(this.texts().minimapLabel, { count: this.items().length }));

  protected readonly visible = computed<Bounds>(() => {
    const pz = this.controller();
    return pz ? visibleWorld(pz.view(), pz.size()) : { x: 0, y: 0, width: 0, height: 0 };
  });
  /** The world rectangle the overview shows: the items and the visible area, padded, in its aspect. */
  protected readonly world = computed<Bounds>(() => minimapWorld(this.items(), this.visible()));
  protected readonly viewBox = computed(() => {
    const w = this.world();
    return `${w.x} ${w.y} ${Math.max(1, w.width)} ${Math.max(1, w.height)}`;
  });
  /** A hairline in world units, so strokes stay 1.5 px whatever the scale. */
  protected readonly hairline = computed(() => (1.5 * this.world().width) / MINIMAP_SIZE.width);

  private readonly toggle = viewChild<TemplateRef<unknown>>('toggle');
  private readonly dragging = signal(false);

  constructor() {
    super();
    effect((onCleanup) => {
      const pz = this.controller();
      const toggle = this.toggle();
      if (!pz || !toggle || this.items().length === 0) return;
      const remove = pz.addControl(toggle);
      onCleanup(remove);
    });
  }

  protected onDown(event: PointerEvent): void {
    this.dragging.set(true);
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.moveTo(event);
  }

  protected onMove(event: PointerEvent): void {
    if (this.dragging()) this.moveTo(event);
  }

  protected onUp(): void {
    this.dragging.set(false);
  }

  private moveTo(event: PointerEvent): void {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    this.controller()?.centerOn(minimapPoint(this.world(), { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host']));
  }
}
