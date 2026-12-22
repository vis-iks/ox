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
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type LngLat, formatDistance, pathLength, fillText, readMapTexts } from 'optimus-ext/geo';
import { OX_MAP, type MapSlot, drawingId, injectDrawing, injectThemeVersion, installMarkerImages, markerImageId, removeDrawing, resolveCssColor, syncLayer, syncSource } from 'optimus-ext/maplibre';
import type { GeoJSONSource, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import { map as mapTo } from 'rxjs';
import {
  ALTERNATIVE_COLOR,
  CASING_COLOR,
  type MapRouteItem,
  type MapRouteLeg,
  type MapRouteProgressUnit,
  type MapRouteStop,
  ROUTE_COLOR,
  legSlices,
  routeFeatures,
  routeLayerIds,
  routeLayers,
  stopFeatures,
  stopLayer,
} from './map-route-model';
import { MapRouteStyle } from './map-route-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapRoutePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  routes?: Record<string, unknown>;
  route?: Record<string, unknown>;
  stops?: Record<string, unknown>;
  stop?: Record<string, unknown>;
}

/**
 * The texts of `ox-map-route`, all spoken (under `translation.aria`): the names of the two lists,
 * `routeName` (`{n}`, for a route without a label), `stopName` (`{n}`), and the keys of a
 * movable stop.
 */
export const MAP_ROUTE_TRANSLATION_KEYS = {
  routes: 'oxMapRouteRoutes',
  stops: 'oxMapRouteStops',
  routeName: 'oxMapRouteRoute',
  stopName: 'oxMapRouteStop',
  move: 'oxMapRouteMove',
} as const;
type TextKey = keyof typeof MAP_ROUTE_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  routes: 'Routes',
  stops: 'Stops',
  routeName: 'Route {n}',
  stopName: 'Stop {n}',
  move: 'Move it with the arrow keys.',
};

/** What a route's entry in the list gets. */
export interface MapRouteEntryContext {
  readonly $implicit: MapRouteItem;
  readonly index: number;
  readonly selected: boolean;
  /** Its name: the label, or `Route 2`. */
  readonly name: string;
  /** Metres along the road. */
  readonly distance: number;
}

/** What a stop's entry in the list gets. */
export interface MapRouteStopContext {
  readonly $implicit: MapRouteStop;
  readonly index: number;
  /** Its name: the label, or `Stop 2`. */
  readonly name: string;
}

/** A stop that was moved. */
export interface MapRouteStopMove {
  readonly stop: MapRouteStop;
  readonly position: LngLat;
}

/** Draws each route's entry in the list that stands for the canvas. */
@Directive({ selector: 'ng-template[oxMapRouteEntry]' })
export class OxMapRouteEntry {
  readonly template = inject<TemplateRef<MapRouteEntryContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapRouteEntry, context: unknown): context is MapRouteEntryContext {
    void context;
    return true;
  }
}

/** Draws each stop's entry in the list that stands for the canvas. */
@Directive({ selector: 'ng-template[oxMapRouteStop]' })
export class OxMapRouteStop {
  readonly template = inject<TemplateRef<MapRouteStopContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapRouteStop, context: unknown): context is MapRouteStopContext {
    void context;
    return true;
  }
}

const MAP_ROUTE_INSTANCE = new InjectionToken<OxMapRoute>('MAP_ROUTE_INSTANCE');

/**
 * A route on the map: a line with an edge that keeps it apart from the basemap's roads, the
 * alternatives beside it (a click chooses one, `selectedId` is two-way), the stops numbered or with
 * icons, arrows that show the direction, and `progress`, which draws the part that is done paler.
 * The pointer over a stretch between two stops highlights that leg (`onLegHover`). With
 * `draggableStops` a stop can be pulled to a new place; the page routes again and gives the
 * new line. The routes and stops are also in the page as lists of buttons, for the keyboard and
 * screen readers (the arrow keys move a stop that can be dragged).
 *
 * ```html
 * <ox-map-route [routes]="options" [(selectedId)]="chosen" [stops]="stops" [progress]="driven" progressUnit="metres" />
 * ```
 */
@Component({
  selector: 'ox-map-route',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (routes().length > 1) {
      <ul [class]="cx('routes')" [pBind]="ptm('routes')" [attr.aria-label]="texts().routes">
        @for (entry of entries(); track entry.route.id) {
          <li>
            <button type="button" [class]="cx('route')" [pBind]="ptm('route')" [attr.aria-pressed]="entry.selected" (click)="choose(entry.route)">
              @if (ownRoute(); as own) {
                <ng-container
                  [ngTemplateOutlet]="own"
                  [ngTemplateOutletContext]="{ $implicit: entry.route, index: entry.index, selected: entry.selected, name: entry.name, distance: entry.distance }"
                />
              } @else {
                {{ entry.name }}, {{ entry.length }}
              }
            </button>
          </li>
        }
      </ul>
    }
    @if (stops().length) {
      <ol [class]="cx('stops')" [pBind]="ptm('stops')" [attr.aria-label]="texts().stops">
        @for (stop of stops(); track stop.id; let index = $index) {
          <li>
            <button
              type="button"
              [class]="cx('stop')"
              [pBind]="ptm('stop')"
              [attr.aria-description]="draggableStops() ? texts().move : null"
              (click)="onStopSelect.emit(stop)"
              (keydown)="onStopKey($event, stop)"
            >
              @if (ownStop(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: stop, index, name: stopName(stop, index) }" />
              } @else {
                {{ stopName(stop, index) }}
              }
            </button>
          </li>
        }
      </ol>
    }
  `,
  providers: [MapRouteStyle, { provide: MAP_ROUTE_INSTANCE, useExisting: OxMapRoute }, { provide: PARENT_INSTANCE, useExisting: OxMapRoute }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapRoute extends BaseComponent<MapRoutePassThrough> {
  componentName = 'OxMapRoute';
  $pcOxMapRoute: OxMapRoute | undefined = inject(MAP_ROUTE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapRouteStyle);

  /** The id of the line source on the MapLibre map; its layers start with it, the stops' are `<id>-stops`. */
  readonly layerId = input(drawingId('route'));
  /** The ways: one, or several with the chosen one drawn on top. */
  readonly routes = input<readonly MapRouteItem[]>([]);
  /** The chosen route's id; two-way. The first route is the chosen one while it is `null`. */
  readonly selectedId = model<string | null>(null);
  /** The places on the way, in order. */
  readonly stops = input<readonly MapRouteStop[]>([]);
  /** Numbers on the stops' discs (an `icon` of a stop replaces its number). */
  readonly numbered = input(true, { transform: booleanAttribute });
  /** Arrows along the chosen route that show which way it goes. */
  readonly arrows = input(true, { transform: booleanAttribute });
  /** How far along the chosen route it is: the part behind is drawn paler. `null` for none. */
  readonly progress = input<number | null>(null);
  /** Whether `progress` is a share of the route (0 to 1) or metres along it. */
  readonly progressUnit = input<MapRouteProgressUnit>('fraction');
  /** The pointer over a leg, the stretch between two stops, highlights it. */
  readonly legHover = input(true, { transform: booleanAttribute });
  /** A stop can be pulled to another place, or moved with the arrow keys in the list; the page routes again. */
  readonly draggableStops = input(false, { transform: booleanAttribute });
  /** Pixels an arrow key moves a stop; with shift, four times as far. */
  readonly step = input(10);
  /** Its place among what is drawn. */
  readonly slot = input<MapSlot>('lines');
  /** Its place in the slot: lower is further down. */
  readonly rank = input<number>();
  /** `oxMapRouteEntry` as an input, for a wrapper that passes its own content on. */
  readonly routeTemplate = input<TemplateRef<MapRouteEntryContext> | null>(null);
  /** `oxMapRouteStop` as an input, for a wrapper that passes its own content on. */
  readonly stopTemplate = input<TemplateRef<MapRouteStopContext> | null>(null);

  /** A route was chosen by a click on it (or in the list). */
  readonly onRouteSelect = output<MapRouteItem>();
  /** A stop was clicked (or chosen in the list). */
  readonly onStopSelect = output<MapRouteStop>();
  /** The leg under the pointer, `null` when it leaves. */
  readonly onLegHover = output<MapRouteLeg | null>();
  /** A stop was let go (or moved with a key) at a new place. */
  readonly onStopMove = output<MapRouteStopMove>();

  private readonly routeChild = contentChild(OxMapRouteEntry);
  private readonly stopChild = contentChild(OxMapRouteStop);
  protected readonly ownRoute = computed(() => this.routeTemplate() ?? this.routeChild()?.template ?? null);
  protected readonly ownStop = computed(() => this.stopTemplate() ?? this.stopChild()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });

  /** The route that is chosen: `selectedId`, else the first. */
  readonly chosen = computed(() => this.routes().find((route) => route.id === this.selectedId()) ?? this.routes()[0] ?? null);
  /** The chosen route's legs: the stretches between its stops. */
  readonly legs = computed(() => {
    const route = this.chosen();
    return route && this.legHover() ? legSlices(route.path, this.stops()) : [];
  });
  protected readonly entries = computed(() => {
    const chosen = this.chosen();
    return this.routes().map((route, index) => {
      const distance = pathLength(route.path);
      return {
        route,
        index,
        selected: route === chosen,
        distance,
        name: route.label ?? fillText(this.texts().routeName, { n: index + 1 }),
        length: formatDistance(distance),
      };
    });
  });

  private readonly ref = inject(OX_MAP);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly hoveredLeg = signal<number | null>(null);
  /** The stop being pulled and where it is now. */
  private readonly pulled = signal<{ readonly id: string; readonly position: LngLat } | null>(null);

  constructor() {
    super();
    const theme = injectThemeVersion();
    let drawn = '';
    injectDrawing(
      (map) => {
        theme();
        const id = this.layerId();
        const chosen = this.chosen();
        const legs = this.legs();
        drawn = id;
        installMarkerImages(map);
        const resolve = (css: string): string => resolveCssColor(this.element, css);
        const color = resolve(chosen?.color ?? ROUTE_COLOR);
        syncSource(map, id, {
          type: 'geojson',
          data: routeFeatures(this.routes(), chosen?.id ?? null, { progress: this.progress(), unit: this.progressUnit(), legs, look: { resolve } }),
        });
        const arrow = this.arrows() ? markerImageId({ shape: 'arrow', icon: '', text: '', fill: resolve('#ffffff'), stroke: color, ink: color, halo: false }) : null;
        const hovered = untracked(() => this.hoveredLeg());
        routeLayers(id, { alternative: resolve(ALTERNATIVE_COLOR), casing: resolve(CASING_COLOR), arrow, hoveredLeg: hovered, doneOpacity: 0.45 }).forEach((layer, i) =>
          syncLayer(map, layer, this.slot(), (this.rank() ?? 100) + i / 100),
        );
        syncSource(map, `${id}-stops`, { type: 'geojson', data: stopFeatures(this.stops(), { numbered: this.numbered(), color, look: { resolve } }) });
        syncLayer(map, stopLayer(id), 'markers', (this.rank() ?? 100) + 0.5);
      },
      (map) => removeDrawing(map, [...routeLayerIds(drawn), `${drawn}-stops`], [drawn, `${drawn}-stops`]),
    );

    // The leg under the pointer: only its highlight changes.
    effect(() => {
      const hovered = this.hoveredLeg();
      const map = this.ref.map();
      const leg = `${this.layerId()}-leg`;
      if (map?.getLayer(leg)) map.setFilter(leg, ['all', ['==', ['get', 'kind'], 'leg'], ['==', ['get', 'index'], hovered ?? -1]]);
    });

    // A stop being pulled follows the pointer without drawing the routes again.
    effect(() => {
      const pulled = this.pulled();
      const stops = untracked(() => this.stops());
      const map = this.ref.map();
      const source = map?.getSource(`${this.layerId()}-stops`) as GeoJSONSource | undefined;
      if (!map || !source) return;
      const resolve = (css: string): string => resolveCssColor(this.element, css);
      const moved = stops.map((stop) => (pulled?.id === stop.id ? { ...stop, position: pulled.position } : stop));
      const color = resolve(untracked(() => this.chosen())?.color ?? ROUTE_COLOR);
      void source.setData(stopFeatures(moved, { numbered: untracked(() => this.numbered()), color, look: { resolve } }));
    });

    effect((onCleanup) => {
      const map = this.ref.map();
      const id = this.layerId();
      if (!map) return;
      const present = (...layers: string[]): string[] => layers.filter((layer) => map.getLayer(layer));
      const near = (event: MapMouseEvent | MapTouchEvent, layers: string[]) => {
        if (!layers.length) return undefined;
        const { x, y } = event.point;
        return map.queryRenderedFeatures([[x - 6, y - 6], [x + 6, y + 6]], { layers })[0];
      };
      const stopAt = (event: MapMouseEvent | MapTouchEvent): MapRouteStop | undefined => {
        const found = near(event, present(`${id}-stops`))?.properties as { readonly id?: string } | undefined;
        return found?.id === undefined ? undefined : untracked(() => this.stops()).find((stop) => stop.id === found.id);
      };
      let justDragged = false;
      const click = (event: MapMouseEvent): void => {
        if (justDragged) return;
        const stop = stopAt(event);
        if (stop) {
          this.onStopSelect.emit(stop);
          return;
        }
        const alternative = near(event, present(`${id}-alt`))?.properties as { readonly routeId?: string } | undefined;
        const route = alternative?.routeId === undefined ? undefined : this.routes().find((one) => one.id === alternative.routeId);
        if (route) this.choose(route);
      };
      const move = (event: MapMouseEvent): void => {
        const overStop = !!near(event, present(`${id}-stops`));
        const overAlternative = !overStop && !!near(event, present(`${id}-alt`));
        map.getCanvas().style.cursor = overStop ? (this.draggableStops() ? 'grab' : 'pointer') : overAlternative ? 'pointer' : '';
        const leg = overStop ? undefined : near(event, present(`${id}-leg-hit`))?.properties as { readonly index?: number } | undefined;
        const index = leg?.index ?? null;
        if (index === untracked(() => this.hoveredLeg())) return;
        this.hoveredLeg.set(index);
        this.onLegHover.emit(index === null ? null : (this.legs()[index] ?? null));
      };
      const leave = (): void => {
        if (untracked(() => this.hoveredLeg()) === null) return;
        this.hoveredLeg.set(null);
        this.onLegHover.emit(null);
      };
      const down = (event: MapMouseEvent | MapTouchEvent): void => {
        if (!untracked(() => this.draggableStops())) return;
        const stop = stopAt(event);
        if (!stop) return;
        // The map's own drag stays out of it.
        event.preventDefault();
        let position: LngLat | null = null;
        const follow = (later: MapMouseEvent | MapTouchEvent): void => {
          position = [later.lngLat.lng, later.lngLat.lat];
          this.pulled.set({ id: stop.id, position });
        };
        const release = (): void => {
          map.off('mousemove', follow);
          map.off('touchmove', follow);
          this.pulled.set(null);
          if (!position) return;
          justDragged = true;
          setTimeout(() => (justDragged = false));
          this.onStopMove.emit({ stop, position });
        };
        map.on('mousemove', follow);
        map.on('touchmove', follow);
        map.once('mouseup', release);
        map.once('touchend', release);
      };
      map.on('click', click);
      map.on('mousemove', move);
      map.on('mouseout', leave);
      map.on('mousedown', down);
      map.on('touchstart', down);
      onCleanup(() => {
        map.off('click', click);
        map.off('mousemove', move);
        map.off('mouseout', leave);
        map.off('mousedown', down);
        map.off('touchstart', down);
        map.getCanvas().style.cursor = '';
      });
    });
  }

  /** The stop's name: its label, or `Stop 2`. */
  protected stopName(stop: MapRouteStop, index: number): string {
    return stop.label ?? fillText(this.texts().stopName, { n: index + 1 });
  }

  /** Chooses a route and says so. */
  protected choose(route: MapRouteItem): void {
    this.selectedId.set(route.id);
    this.onRouteSelect.emit(route);
  }

  /** An arrow key in the list moves a stop that can be dragged. */
  protected onStopKey(event: KeyboardEvent, stop: MapRouteStop): void {
    const map = this.ref.map();
    if (!this.draggableStops() || !map) return;
    const dx = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    const dy = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const size = this.step() * (event.shiftKey ? 4 : 1);
    const at = map.project([stop.position[0], stop.position[1]]);
    const moved = map.unproject([at.x + dx * size, at.y + dy * size]);
    this.onStopMove.emit({ stop, position: [moved.lng, moved.lat] });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_ROUTE_TRANSLATION_KEYS, DEFAULT_TEXTS, Object.keys(DEFAULT_TEXTS) as TextKey[]);
  }
}
