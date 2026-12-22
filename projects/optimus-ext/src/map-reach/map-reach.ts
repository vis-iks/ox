import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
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
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type LngLat, type MapInset, formatDistance } from 'optimus-ext/geo';
import {
  OX_MAP,
  type MapSlot,
  drawingId,
  injectDrawing,
  injectThemeVersion,
  removeDrawing,
  resolveCssColor,
  resolvePaint,
  syncLayer,
  syncSource,
} from 'optimus-ext/maplibre';
import type { FeatureCollection } from 'geojson';
import type { Map as MapLibreMap, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import { map } from 'rxjs';
import {
  REACH_COLORS,
  REACH_MODES,
  REACH_STEP_OPTIONS,
  type ReachLegendItem,
  type ReachMode,
  type ReachModeOption,
  type ReachRequest,
  type ReachUnit,
  areaFeatures,
  areasBounds,
  originFeatures,
  reachLegend,
  reachRequest,
  sortedSteps,
} from './map-reach-model';
import { MapReachStyle } from './map-reach-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapReachPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  modes?: Record<string, unknown>;
  steps?: Record<string, unknown>;
  legend?: Record<string, unknown>;
  legendItem?: Record<string, unknown>;
  swatch?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

/**
 * The texts of `ox-map-reach`: the words are top-level keys of Optimus's `translation` (`minutes`
 * with `{n}`); the ones a screen reader gets (`label`, `modesLabel`, `stepsLabel`, `legendLabel`)
 * are under `translation.aria`.
 */
export const MAP_REACH_TRANSLATION_KEYS = {
  minutes: 'oxMapReachMinutes',
  foot: 'oxMapReachFoot',
  bike: 'oxMapReachBike',
  car: 'oxMapReachCar',
  loading: 'oxMapReachLoading',
  error: 'oxMapReachError',
  pick: 'oxMapReachPick',
  move: 'oxMapReachMove',
  empty: 'oxMapReachEmpty',
  label: 'oxMapReachLabel',
  modesLabel: 'oxMapReachModes',
  stepsLabel: 'oxMapReachSteps',
  legendLabel: 'oxMapReachLegend',
} as const;
type TextKey = keyof typeof MAP_REACH_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  minutes: '{n} min',
  foot: 'On foot',
  bike: 'By bike',
  car: 'By car',
  loading: 'Looking up the areas…',
  error: 'The areas could not be loaded.',
  pick: 'Click the map to pick a start.',
  move: 'Drag the start to move it.',
  empty: 'Nothing can be reached from here.',
  label: 'Reach',
  modesLabel: 'Travel mode',
  stepsLabel: 'Steps in minutes',
  legendLabel: 'Legend',
};
const SPOKEN: readonly TextKey[] = ['label', 'modesLabel', 'stepsLabel', 'legendLabel'];

/** What a legend entry template draws from. */
export interface ReachLegendContext {
  readonly $implicit: ReachLegendItem;
}

/** Draws one entry of the legend (its swatch and words) in place of the default; the list keeps its role and name. */
@Directive({ selector: 'ng-template[oxMapReachLegendItem]' })
export class OxMapReachLegendItem {
  readonly template = inject<TemplateRef<ReachLegendContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapReachLegendItem, context: unknown): context is ReachLegendContext {
    void context;
    return true;
  }
}

const MAP_REACH_INSTANCE = new InjectionToken<OxMapReach>('MAP_REACH_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * How far one gets from a point in so many minutes (or metres): the start (click the map, or drag
 * it), a travel mode and steps such as 5, 10 and 15 minutes, drawn as nested areas coloured near to
 * far from the theme, with a legend. It never fetches: when the question changes it reports
 * `onRequest`, and you hand the answer back as `areas`. Put it inside `ox-map`; `oxCorner` puts its
 * panel in a corner, `controls="false"` draws only the areas and the start.
 *
 * ```html
 * <ox-map [basemap]="style">
 *   <ox-map-reach oxCorner="top-left" [(origin)]="start" [areas]="areas()" [loading]="loading()" (onRequest)="ask($event)" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-reach',
  imports: [Bind, FormsModule, NgTemplateOutlet, SelectButton, SpinnerIcon],
  template: `
    @let t = texts();
    <p-selectbutton
      [class]="cx('modes')"
      [pt]="part('modes')"
      [options]="modeOptions()"
      optionLabel="label"
      optionValue="value"
      [allowEmpty]="false"
      size="small"
      [attr.aria-label]="t.modesLabel"
      [ngModel]="mode()"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="mode.set($event)"
    >
      <ng-template #item let-option>
        @if (option.icon) {
          <i [class]="option.icon" aria-hidden="true"></i>
        }
        <span>{{ option.label }}</span>
      </ng-template>
    </p-selectbutton>
    <p-selectbutton
      [class]="cx('steps')"
      [pt]="part('steps')"
      [options]="stepChoices()"
      optionLabel="label"
      optionValue="value"
      [multiple]="true"
      [allowEmpty]="false"
      size="small"
      [attr.aria-label]="t.stepsLabel"
      [ngModel]="steps()"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="setSteps($event)"
    />
    @if (legend().length) {
      <ul [class]="cx('legend')" [pBind]="ptm('legend')" [attr.aria-label]="t.legendLabel">
        @for (item of legend(); track item.step) {
          <li [class]="cx('legendItem')" [pBind]="ptm('legendItem')">
            @if (ownLegendItem(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item }" />
            } @else {
              <span [class]="cx('swatch')" [pBind]="ptm('swatch')" [style.--ox-reach-color]="item.color" aria-hidden="true"></span>
              <span>{{ item.label }}</span>
            }
          </li>
        }
      </ul>
    }
    <p [class]="cx('status', { error: !!error() })" [pBind]="ptm('status')" role="status">
      @if (loading()) {
        <svg data-p-icon="spinner" class="pi-spin" style="width: 1em; height: 1em" aria-hidden="true"></svg>{{ t.loading }}
      } @else {
        {{ status() }}
      }
    </p>
  `,
  providers: [MapReachStyle, { provide: MAP_REACH_INSTANCE, useExisting: OxMapReach }, { provide: PARENT_INSTANCE, useExisting: OxMapReach }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'group', '[attr.aria-label]': 'ariaLabel() ?? texts().label' },
  hostDirectives: [Bind],
})
export class OxMapReach extends BaseComponent<MapReachPassThrough> {
  componentName = 'OxMapReach';
  $pcOxMapReach: OxMapReach | undefined = inject(MAP_REACH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapReachStyle);

  /** The id of its sources on the MapLibre map; the layers are `<id>-fill`, `-line` and `-origin`. */
  readonly layerId = input(drawingId('reach'));
  /** Where the areas start; two-way. A click on the map sets it and dragging its dot moves it. */
  readonly origin = model<LngLat | null>(null);
  /** How one travels, an id your routing knows (`foot`, `bike`, `car`); two-way. */
  readonly mode = model<ReachMode>('bike');
  /** The steps asked for, in `unit`, such as `[5, 10, 15]`; two-way. */
  readonly steps = model<readonly number[]>([5, 10, 15]);
  /** What the steps count: `minutes` of travel or `metres` of distance. */
  readonly unit = input<ReachUnit>('minutes');
  /** The travel modes to choose from; by default on foot, by bike and by car, in the translation's words. */
  readonly modes = input<readonly ReachModeOption[] | null>(null);
  /** The steps offered as buttons. */
  readonly stepOptions = input<readonly number[]>(REACH_STEP_OPTIONS);
  /** The answer: a GeoJSON feature collection, one area per step, each with its step in `stepProperty`. */
  readonly areas = input<FeatureCollection | null>(null);
  /** The property of an area that holds its step. */
  readonly stepProperty = input('step');
  /** The answer is being worked out. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The answer failed: `true`, or a message (already translated). */
  readonly error = input<boolean | string>(false);
  /** Near to far, any CSS colours, tokens too; spread over the steps. */
  readonly colors = input<readonly string[]>(REACH_COLORS);
  /** Takes clicks and drags on the map. `false` only shows the areas. */
  readonly active = input(true, { transform: booleanAttribute });
  /** The panel (modes, steps, legend, status); `false` draws only the areas and the start. */
  readonly controls = input(true, { transform: booleanAttribute });
  /** How long the question rests before it is reported (ms), so that a quick change asks once. */
  readonly delay = input(250);
  /** Frames the areas when an answer arrives. */
  readonly fit = input(false, { transform: booleanAttribute });
  /** What covers the map when framing (`ox-map-shell`'s `coverInset()`). */
  readonly inset = input<MapInset | null>(null);
  /** The group's accessible name (already translated). */
  readonly ariaLabel = input<string | null>(null);
  /** Its place among what is drawn. */
  readonly slot = input<MapSlot>('areas');
  /** Its place in the slot: lower is further down. */
  readonly rank = input(20);
  /** `oxMapReachLegendItem` as an input, for a wrapper that passes its own content on. */
  readonly legendItemTemplate = input<TemplateRef<ReachLegendContext> | null>(null);

  /** The question changed and wants an answer: hand it back as `areas`. */
  readonly onRequest = output<ReachRequest>();

  private readonly ref = inject(OX_MAP);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly legendItem = contentChild(OxMapReachLegendItem);
  protected readonly ownLegendItem = computed(() => this.legendItemTemplate() ?? this.legendItem()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly dragged = signal<LngLat | null>(null);
  private readonly theme = injectThemeVersion();

  protected readonly modeOptions = computed<ReachModeOption[]>(() => {
    const own = this.modes();
    if (own) return [...own];
    const t = this.texts();
    return REACH_MODES.map((mode) => ({ value: mode.value, icon: mode.icon, label: t[mode.value as 'foot' | 'bike' | 'car'] }));
  });
  protected readonly stepChoices = computed(() => this.stepOptions().map((value) => ({ value, label: this.stepWords(value) })));
  /** The colours as the map can draw them: tokens resolved, again when the theme changes. */
  private readonly resolved = computed(() => {
    this.theme();
    return this.colors().map((color) => resolveCssColor(this.host, color));
  });
  protected readonly legend = computed(() => reachLegend(this.steps(), this.unit(), this.colors(), (n) => fill(this.texts().minutes, { n }), (metres) => formatDistance(metres)));
  protected readonly status = computed(() => {
    const t = this.texts();
    const error = this.error();
    if (error) return typeof error === 'string' ? error : t.error;
    if (!this.origin()) return t.pick;
    const areas = this.areas();
    return areas && !areas.features.length ? t.empty : t.move;
  });

  constructor() {
    super();
    // The question, once it rests: reported, never fetched here.
    effect((onCleanup) => {
      const request = reachRequest(this.origin(), this.mode(), this.steps(), this.unit());
      if (!request || !this.active()) return;
      const timer = setTimeout(() => untracked(() => this.onRequest.emit(request)), this.delay());
      onCleanup(() => clearTimeout(timer));
    });
    this.draw();
    effect((onCleanup) => {
      const map = this.ref.map();
      if (!map || !this.active()) return;
      untracked(() => onCleanup(this.listen(map)));
    });
    // An answer frames itself when asked to.
    let framed: FeatureCollection | null = null;
    effect(() => {
      const areas = this.areas();
      const fit = this.fit();
      const inset = this.inset();
      if (!fit || !areas || areas === framed || !this.ref.map()) return;
      const bounds = areasBounds(areas);
      if (!bounds) return;
      framed = areas;
      untracked(() => this.ref.controller.frameCamera({ center: [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2], zoom: 12, bounds }, { inset: inset ?? undefined, maxZoom: 17 }));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected part(name: keyof MapReachPassThrough): Record<string, unknown> {
    return this.ptm(name) as Record<string, unknown>;
  }

  protected setSteps(value: readonly number[] | null): void {
    const steps = sortedSteps(value ?? []);
    if (steps.length) this.steps.set(steps);
  }

  private stepWords(step: number): string {
    return this.unit() === 'minutes' ? fill(this.texts().minutes, { n: step }) : formatDistance(step);
  }

  /** Clicks pick the start and its dot can be dragged; returns what takes the listeners off again. */
  private listen(map: MapLibreMap): () => void {
    const dot = (): string => `${this.layerId()}-origin`;
    const onDot = (point: { readonly x: number; readonly y: number }): boolean => map.getLayer(dot()) !== undefined && map.queryRenderedFeatures([point.x, point.y], { layers: [dot()] }).length > 0;
    let drag = false;
    let quiet = Number.NEGATIVE_INFINITY;
    const start = (event: MapMouseEvent | MapTouchEvent): void => {
      if (!onDot(event.point)) return;
      event.preventDefault();
      drag = true;
    };
    const move = (event: MapMouseEvent | MapTouchEvent): void => {
      if (drag) this.dragged.set([event.lngLat.lng, event.lngLat.lat]);
    };
    const end = (): void => {
      const at = this.dragged();
      drag = false;
      this.dragged.set(null);
      if (!at) return;
      quiet = Date.now();
      this.origin.set(at);
    };
    const click = (event: MapMouseEvent): void => {
      if (Date.now() - quiet < 300 || onDot(event.point)) return;
      this.origin.set([event.lngLat.lng, event.lngLat.lat]);
    };
    const hover = (event: MapMouseEvent): void => {
      if (!drag) map.getCanvas().style.cursor = onDot(event.point) ? 'grab' : '';
    };
    map.on('mousedown', start);
    map.on('touchstart', start);
    map.on('mousemove', move);
    map.on('mousemove', hover);
    map.on('touchmove', move);
    map.on('mouseup', end);
    map.on('touchend', end);
    map.on('touchcancel', end);
    map.on('click', click);
    return () => {
      map.off('mousedown', start);
      map.off('touchstart', start);
      map.off('mousemove', move);
      map.off('mousemove', hover);
      map.off('touchmove', move);
      map.off('mouseup', end);
      map.off('touchend', end);
      map.off('touchcancel', end);
      map.off('click', click);
      this.dragged.set(null);
    };
  }

  /** Keeps the areas and the start on the map. */
  private draw(): void {
    let drawn = '';
    injectDrawing(
      (map) => {
        const id = this.layerId();
        const slot = this.slot();
        const rank = this.rank();
        const areas = areaFeatures(this.areas(), this.steps(), this.resolved(), this.stepProperty());
        const origin = this.dragged() ?? this.origin();
        drawn = id;
        syncSource(map, id, { type: 'geojson', data: areas });
        syncSource(map, `${id}-origin`, { type: 'geojson', data: originFeatures(origin) });
        syncLayer(map, { id: `${id}-fill`, type: 'fill', source: id, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.25 } }, slot, rank);
        syncLayer(map, { id: `${id}-line`, type: 'line', source: id, paint: { 'line-color': ['get', 'color'], 'line-width': 1.5, 'line-opacity': 0.9 } }, slot, rank + 0.1);
        syncLayer(
          map,
          resolvePaint(this.host, {
            id: `${id}-origin`,
            type: 'circle',
            source: `${id}-origin`,
            paint: { 'circle-radius': 7, 'circle-color': 'var(--p-primary-color)', 'circle-stroke-color': 'var(--p-content-background)', 'circle-stroke-width': 2.5 },
          }),
          'selection',
          rank,
        );
      },
      (map) => removeDrawing(map, [`${drawn}-origin`, `${drawn}-line`, `${drawn}-fill`], [`${drawn}-origin`, drawn]),
    );
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = (SPOKEN.includes(key) ? aria : translation)[MAP_REACH_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}
