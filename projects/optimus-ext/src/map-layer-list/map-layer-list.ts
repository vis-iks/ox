import { fillText, readMapTexts } from 'optimus-ext/geo';
import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { BarsIcon } from '@openng/optimus-ui/icons/bars';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { MessageModule } from '@openng/optimus-ui/message';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { SliderModule } from '@openng/optimus-ui/slider';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import { OxMapLegendSwatch } from 'optimus-ext/map-legend';
import { map as mapTo } from 'rxjs';
import { type MapLayerEntry, type MapLayerGroup, type MapLayerSection, layerSections, moveId, opacityOf, reorderWithin } from './map-layer-list-model';
import { MapLayerListStyle } from './map-layer-list-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapLayerListPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  section?: Record<string, unknown>;
  group?: Record<string, unknown>;
  rows?: Record<string, unknown>;
  row?: Record<string, unknown>;
  symbol?: Record<string, unknown>;
  label?: Record<string, unknown>;
  count?: Record<string, unknown>;
  busy?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  handle?: Record<string, unknown>;
  opacity?: Record<string, unknown>;
  slider?: Record<string, unknown>;
  opacityValue?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  error?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts of `ox-map-layer-list`. `empty` (visible) is a top-level key of Optimus's `translation`;
 * the others are spoken, under `translation.aria`, and take `{name}` (the layer's) and `{count}`.
 */
export const MAP_LAYER_LIST_TRANSLATION_KEYS = {
  empty: 'oxMapLayerListEmpty',
  label: 'oxMapLayerListLabel',
  loading: 'oxMapLayerListLoading',
  layerLoading: 'oxMapLayerListLayerLoading',
  show: 'oxMapLayerListShow',
  hide: 'oxMapLayerListHide',
  opacity: 'oxMapLayerListOpacity',
  count: 'oxMapLayerListCount',
  move: 'oxMapLayerListMove',
} as const;
type TextKey = keyof typeof MAP_LAYER_LIST_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  empty: 'No layers',
  label: 'Layers',
  loading: 'Loading layers',
  layerLoading: 'Loading {name}',
  show: 'Show {name}',
  hide: 'Hide {name}',
  opacity: 'Opacity of {name}',
  count: '{count} features',
  move: 'Move {name} — drag, or the arrow keys',
};

/** What a row's slots get. */
export interface MapLayerEntryContext {
  readonly $implicit: MapLayerEntry;
}

/** The viewer shows or hides a layer. */
export interface MapLayerVisibilityChange {
  readonly id: string;
  readonly visible: boolean;
}

/** The viewer sets a layer's opacity. */
export interface MapLayerOpacityChange {
  readonly id: string;
  /** 0 to 1. */
  readonly opacity: number;
}

/** Draws a row's symbol in place of the default one (`ox-map-legend-swatch` from the entry's `symbol`, `color`, `pattern` and `icon`). */
@Directive({ selector: 'ng-template[oxMapLayerListSymbol]' })
export class OxMapLayerListSymbol {
  readonly template = inject<TemplateRef<MapLayerEntryContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapLayerListSymbol, context: unknown): context is MapLayerEntryContext {
    void context;
    return true;
  }
}

/** Draws something under a row's name: its settings, a note, a legend of its own. */
@Directive({ selector: 'ng-template[oxMapLayerListExtra]' })
export class OxMapLayerListExtra {
  readonly template = inject<TemplateRef<MapLayerEntryContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapLayerListExtra, context: unknown): context is MapLayerEntryContext {
    void context;
    return true;
  }
}

const MAP_LAYER_LIST_INSTANCE = new InjectionToken<OxMapLayerList>('MAP_LAYER_LIST_INSTANCE');

/**
 * The layers of a map in one list, the top layer first: its symbol (shape and pattern, not only
 * colour), name, feature count and an eye to show or hide it, the opacity of the visible ones, and
 * a spinner while it loads, or the reason it failed in place of the opacity. The drawing order changes
 * by dragging the handle in front of the row, or from the keyboard: the handle takes focus and the
 * arrow keys move the layer, also inside its group. Layers can stand under titles that fold away. The list holds
 * nothing: the page owns the layers, applies what it is told (`onVisibilityChange`,
 * `onOpacityChange`, `onOrderChange`) and gives the new state back.
 *
 * ```html
 * <ox-map-layer-list [layers]="layers()" (onVisibilityChange)="show($event)" (onOrderChange)="order($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-layer-list',
  imports: [Bind, NgTemplateOutlet, DecimalPipe, FormsModule, CdkDropList, CdkDrag, CdkDragHandle, BarsIcon, ButtonModule, ChevronDownIcon, ExclamationTriangleIcon, MessageModule, ProgressSpinner, SkeletonModule, SliderModule, TooltipModule, OxMapLegendSwatch],
  template: `
    @if (error()) {
      <p-message severity="error" [text]="error() ?? undefined" />
    } @else if (loading()) {
      <div role="status" [attr.aria-label]="texts().loading" [attr.aria-busy]="true">
        <p-skeleton height="1.25rem" styleClass="mb-2" />
        <p-skeleton height="1.25rem" styleClass="mb-2" />
        <p-skeleton height="1.25rem" />
      </div>
    } @else if (layers().length === 0) {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().empty }}</p>
    } @else {
      @for (section of sections(); track section.group?.id ?? '') {
        <div [class]="cx('section')" [pBind]="ptm('section')" role="group" [attr.aria-label]="section.group?.title ?? texts().label">
          @if (section.group; as group) {
            <button type="button" [class]="cx('group')" [pBind]="ptm('group')" [attr.aria-expanded]="!collapsedGroups().includes(group.id)" (click)="toggleGroup(group.id)">
              <svg data-p-icon="chevron-down" [class]="cx('chevron')" aria-hidden="true"></svg>
              {{ group.title }}
            </button>
          }
          @if (!section.group || !collapsedGroups().includes(section.group.id)) {
            <ul
              [class]="cx('rows')"
              [pBind]="ptm('rows')"
              cdkDropList
              cdkDropListLockAxis="y"
              [cdkDropListDisabled]="!reorderable()"
              [attr.aria-label]="section.group?.title ?? texts().label"
              (cdkDropListDropped)="onDrop($event, section)"
            >
              @for (layer of section.layers; track layer.id; let index = $index) {
                <li [class]="cx('row', { off: layer.visible === false, movable: reorderable() })" [pBind]="ptm('row')" cdkDrag [cdkDragDisabled]="!reorderable()" [attr.data-layer]="layer.id">
                  @if (reorderable()) {
                    <button
                      type="button"
                      [class]="cx('handle')"
                      [pBind]="ptm('handle')"
                      cdkDragHandle
                      [attr.data-handle]="layer.id"
                      [attr.aria-label]="fill('move', layer)"
                      [pTooltip]="fill('move', layer)"
                      (keydown)="onHandleKey($event, section, layer, index)"
                    >
                      <svg data-p-icon="bars" aria-hidden="true"></svg>
                    </button>
                  }
                  <span [class]="cx('symbol')" [pBind]="ptm('symbol')">
                    @if (ownSymbol(); as own) {
                      <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: layer }" />
                    } @else {
                      <ox-map-legend-swatch [symbol]="layer.symbol ?? 'disc'" [pattern]="layer.pattern ?? null" [color]="layer.color ?? 'var(--p-primary-color)'" [icon]="layer.icon ?? null" />
                    }
                  </span>
                  <span [class]="cx('label')" [pBind]="ptm('label')" [pTooltip]="layer.description ?? ''" [tooltipDisabled]="!layer.description">{{ layer.label }}</span>
                  @if (layer.loading) {
                    <span [class]="cx('busy')" [pBind]="ptm('busy')" role="status" [attr.aria-label]="fill('layerLoading', layer)"><p-progress-spinner strokeWidth="6" aria-hidden="true" /></span>
                  } @else if (layer.count !== undefined && layer.count !== null) {
                    <span [class]="cx('count')" [pBind]="ptm('count')" [attr.aria-label]="fill('count', layer, { count: layer.count })">{{ layer.count }}</span>
                  }
                  <span [class]="cx('toggle')" [pBind]="ptm('toggle')">
                    <p-button
                      type="button"
                      size="small"
                      severity="secondary"
                      [text]="true"
                      [rounded]="true"
                      [icon]="layer.visible === false ? 'pi pi-eye-slash' : 'pi pi-eye'"
                      [ariaLabel]="fill(layer.visible === false ? 'show' : 'hide', layer)"
                      (onClick)="onVisibilityChange.emit({ id: layer.id, visible: layer.visible === false })"
                    />
                  </span>
                  @if (showOpacity() && layer.visible !== false && !layer.error) {
                    <span [class]="cx('opacity')" [pBind]="ptm('opacity')">
                      <p-slider
                        [class]="cx('slider')"
                        [min]="10"
                        [max]="100"
                        [step]="5"
                        [ariaLabel]="fill('opacity', layer)"
                        [ngModel]="(layer.opacity ?? 1) * 100"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setOpacity(layer.id, $event)"
                      />
                      <span [class]="cx('opacityValue')" [pBind]="ptm('opacityValue')" aria-hidden="true">{{ (layer.opacity ?? 1) * 100 | number: '1.0-0' }} %</span>
                    </span>
                  }
                  @if (ownExtra(); as extra) {
                    <div [class]="cx('extra')" [pBind]="ptm('extra')"><ng-container [ngTemplateOutlet]="extra" [ngTemplateOutletContext]="{ $implicit: layer }" /></div>
                  }
                  @if (layer.error) {
                    <p [class]="cx('error')" [pBind]="ptm('error')" role="alert"><svg data-p-icon="exclamation-triangle" aria-hidden="true"></svg>{{ layer.error }}</p>
                  }
                </li>
              }
            </ul>
          }
        </div>
      }
    }
  `,
  providers: [MapLayerListStyle, { provide: MAP_LAYER_LIST_INSTANCE, useExisting: OxMapLayerList }, { provide: PARENT_INSTANCE, useExisting: OxMapLayerList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapLayerList extends BaseComponent<MapLayerListPassThrough> {
  componentName = 'OxMapLayerList';
  $pcOxMapLayerList: OxMapLayerList | undefined = inject(MAP_LAYER_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapLayerListStyle);

  /** The layers, the top one first. */
  readonly layers = input<readonly MapLayerEntry[]>([]);
  /** Titles over some of the layers (`group` of an entry). */
  readonly groups = input<readonly MapLayerGroup[]>([]);
  /** The ids of the groups folded away; two-way. */
  readonly collapsedGroups = model<readonly string[]>([]);
  /** The layers are being read: a skeleton in place of the list. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The layers could not be read (already translated): said in place of the list. */
  readonly error = input<string | null>(null);
  /** Offer reordering: drag, and the arrow keys on the handle. */
  readonly reorderable = input(true, { transform: booleanAttribute });
  /** Show the opacity slider of visible layers. */
  readonly showOpacity = input(true, { transform: booleanAttribute });
  /** `oxMapLayerListSymbol` as an input, for a wrapper that passes its own content on. */
  readonly symbolTemplate = input<TemplateRef<MapLayerEntryContext> | null>(null);
  /** `oxMapLayerListExtra` as an input, for a wrapper that passes its own content on. */
  readonly extraTemplate = input<TemplateRef<MapLayerEntryContext> | null>(null);

  /** The viewer shows or hides a layer. */
  readonly onVisibilityChange = output<MapLayerVisibilityChange>();
  /** The viewer sets a layer's opacity. */
  readonly onOpacityChange = output<MapLayerOpacityChange>();
  /** The new drawing order of every layer, top first. */
  readonly onOrderChange = output<readonly string[]>();

  private readonly symbolChild = contentChild(OxMapLayerListSymbol);
  private readonly extraChild = contentChild(OxMapLayerListExtra);
  protected readonly ownSymbol = computed(() => this.symbolTemplate() ?? this.symbolChild()?.template ?? null);
  protected readonly ownExtra = computed(() => this.extraTemplate() ?? this.extraChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly sections = computed(() => layerSections(this.layers(), this.groups()));

  private readonly zoneInjector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** A text with the layer's name (and a count) put in. */
  protected fill(key: TextKey, layer: MapLayerEntry, more: Readonly<Record<string, string | number>> = {}): string {
    return fillText(this.texts()[key], { name: layer.label, ...more });
  }

  protected toggleGroup(id: string): void {
    const folded = this.collapsedGroups();
    this.collapsedGroups.set(folded.includes(id) ? folded.filter((one) => one !== id) : [...folded, id]);
  }

  protected setOpacity(id: string, percent: number | number[] | null): void {
    if (typeof percent === 'number') this.onOpacityChange.emit({ id, opacity: opacityOf(percent) });
  }

  protected onDrop(event: CdkDragDrop<unknown>, section: MapLayerSection): void {
    this.moveWithin(section, event.previousIndex, event.currentIndex);
  }

  protected onHandleKey(event: KeyboardEvent, section: MapLayerSection, layer: MapLayerEntry, index: number): void {
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    if (this.moveWithin(section, index, index + step)) {
      // The row moves in the DOM when the page gives the new order back, and a moved element loses focus.
      afterNextRender(() => this.element.querySelector<HTMLElement>(`[data-handle="${CSS.escape(layer.id)}"]`)?.focus(), { injector: this.zoneInjector });
    }
  }

  /** Moves a layer inside its section; the order of all the layers is reported. */
  private moveWithin(section: MapLayerSection, from: number, to: number): boolean {
    const ids = section.layers.map((layer) => layer.id);
    const next = moveId(ids, from, to);
    if (next === ids) return false;
    this.onOrderChange.emit(reorderWithin(this.layers().map((layer) => layer.id), ids, next));
    return true;
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts<TextKey>(this.config.translation, MAP_LAYER_LIST_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label', 'loading', 'layerLoading', 'show', 'hide', 'opacity', 'count', 'move']);
  }
}
