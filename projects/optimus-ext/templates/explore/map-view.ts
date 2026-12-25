import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Popover } from '@openng/optimus-ui/popover';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { type LngLat, formatArea, formatDistance, formatLngLat, haversineDistance } from 'optimus-ext/geo';
import { type MapPick, OxMap } from 'optimus-ext/map';
import type { MapBasemapOption } from 'optimus-ext/map-basemap-switch';
import { OxMapControls, OxMapControlsExtra, OxMapScale } from 'optimus-ext/map-controls';
import { OxMapFollow } from 'optimus-ext/map-follow';
import { OxMapLayerList } from 'optimus-ext/map-layer-list';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import { type MapMarkerItem, OxMapMarker, OxMapMarkers } from 'optimus-ext/map-markers';
import { type MeasureKind, type MeasureValue, OxMapMeasure } from 'optimus-ext/map-measure';
import { OxMapRoute } from 'optimus-ext/map-route';
import { OxMapToolBar } from 'optimus-ext/map-tool-bar';
import { LAYERS, cycling, linesOf, trafficAt, trams } from './layers';
import { addressAt } from './model';
import { Navigation } from './navigation';
import { Notices } from './notice';
import { Places } from './places';
import { MOVES, Timeline } from './timeline';
import { Trip } from './trip';

const AERIAL = { tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], attribution: 'Esri, Maxar, Earthstar Geographics' };

/** The map with what the open panel is about: places, a way with its stops, or a day. Right click it for more. */
@Component({
  selector: 'ox-explore-map',
  imports: [
    Button, ContextMenu, FormsModule, Navigation, OxMap, OxMapControls, OxMapControlsExtra, OxMapFollow, OxMapGeojson, OxMapLayerList, OxMapMarker, OxMapMarkers, OxMapMeasure, OxMapRoute, OxMapScale, OxMapToolBar,
    OxFocusBack, Popover, SelectButton,
  ],
  template: `
    <ox-map [basemap]="drawn()" [camera]="{ center: [4.892, 52.3675], zoom: 13 }" (onMapContext)="menuAt($event)">
      @if (shows('traffic')) { <ox-map-geojson layerId="traffic" slot="lines" [data]="traffic()" [opacity]="0.75" /> }
      @if (shows('cycling')) { <ox-map-geojson layerId="cycling" slot="lines" [data]="bikeWays()" [opacity]="0.7" /> }
      @if (shows('transit')) { <ox-map-geojson layerId="transit" slot="lines" [data]="tramWays()" [opacity]="0.85" /> }
      @if (places.panel() === 'timeline') { <ox-map-geojson layerId="moves" slot="lines" [data]="moves()" [width]="6" [selectedId]="timeline.lit()" (onFeatureClick)="timeline.lit.set($event.feature.id === undefined ? null : '' + $event.feature.id)" /> }
      @if (places.panel() === 'directions' && trip.lines().length) {
        <ox-map-route [routes]="trip.lines()" [(selectedId)]="trip.chosen" [stops]="ends()" [draggableStops]="!trip.following()" [progress]="trip.following() ? trip.along() : null" (onStopMove)="moveStop($event.stop.id, $event.position)" />
        @if (lit(); as path) { <ox-map-geojson layerId="lit" slot="selection" color="var(--p-amber-500)" [width]="8" [data]="path" [opacity]="0.8" /> }
      }
      <ox-map-markers [clusterMaxZoom]="12" [items]="markers()" [selectedId]="places.selected() ?? places.hovered()" (onSelect)="places.show($event.id)" (onHover)="places.hovered.set($event?.id ?? null)" />
      <ox-map-markers layerId="own" [cluster]="false" [items]="own()" (onSelect)="trip.to($event.label ?? 'Home', $event.position)" />
      @if (places.pin(); as pin) {
        <ox-map-marker anchor="bottom" draggable [label]="pin.name" [position]="pin.position" (onDragEnd)="places.drop($event)"><i class="pin pi pi-map-marker" aria-hidden="true"></i></ox-map-marker>
      }
      @if (you(); as you) { <ox-map-marker label="You are here" [position]="you"><span class="you"></span></ox-map-marker> }
      <ox-map-measure #measure [(value)]="drawing" [active]="measuring()" />
      @if (trip.following() && trip.here(); as here) {
        <ox-map-follow oxCorner="bottom-right" state="following" [followZoom]="16" [position]="here.position" [heading]="here.bearing" />
      }

      @if (!trip.following()) {
      <ox-map-controls oxCorner="top-right" (onLocate)="you.set($event.position)" (onLocateError)="notices.say('Your browser does not say where you are')">
        <ng-template oxMapControlsExtra>
          <p-button severity="secondary" [text]="true" icon="pi pi-clone" ariaLabel="Layers" title="Layers" (onClick)="layers.toggle($event)" />
          <p-button severity="secondary" [text]="true" icon="pi pi-arrows-h" ariaLabel="Measure" title="Measure" [pt]="{ root: { 'aria-pressed': measuring() } }" (onClick)="measuring() ? stopMeasuring() : measuring.set(true)" />
        </ng-template>
      </ox-map-controls>
      }
      <ox-map-scale oxCorner="bottom-left" />
      @if (trip.following()) {
        <ox-explore-navigation oxCorner="top" />
      } @else if (measuring()) {
        <ox-map-tool-bar oxCorner="top" title="Measure" icon="pi-arrows-h" history [hint]="measured(measure.totals())" [canUndo]="measure.canUndo()" [canRedo]="measure.canRedo()" (onUndo)="measure.undo()" (onRedo)="measure.redo()" (onDone)="stopMeasuring()">
          <p-selectbutton size="small" ariaLabel="What to measure" [options]="shapes" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="drawing().kind" (ngModelChange)="measure.setKind($event)" />
        </ox-map-tool-bar>
      } @else if (moved()) {
        <p-button oxCorner="top" class="here" severity="secondary" size="small" [rounded]="true" icon="pi pi-refresh" label="Search this area" (onClick)="searchHere()" />
      }
    </ox-map>
    <p-contextmenu #menu appendTo="body" [model]="actions()" />
    <p-popover #layers ariaLabel="Layers">
      <div class="layers">
        <p-selectbutton size="small" ariaLabel="Map" [options]="basemaps()" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="base()" (ngModelChange)="base.set($event)" />
        <ox-map-layer-list [layers]="entries()" [reorderable]="false" [showOpacity]="false" (onVisibilityChange)="toggle($event.id, $event.visible)" />
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: block; height: 100%; }
    ox-map { display: block; height: 100%; }
    .layers { display: grid; gap: 0.75rem; width: 17rem; }
    .layers p-selectbutton { display: flex; }
    .layers ::ng-deep .p-togglebutton { flex: 1; }
    .pin { display: block; color: var(--p-red-500); font-size: 2.25rem; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 40%)); }
    .you { display: block; width: 1rem; height: 1rem; border: 3px solid #fff; border-radius: 50%; background: var(--p-sky-500); box-shadow: var(--p-overlay-popover-shadow); }
    .here { filter: drop-shadow(0 2px 6px rgb(0 0 0 / 20%)); }
  `,
})
export class MapView {
  protected readonly places = inject(Places);
  protected readonly trip = inject(Trip);
  protected readonly timeline = inject(Timeline);
  protected readonly notices = inject(Notices);
  /** The street map: a style's address, or `null` for an empty ground. */
  readonly basemap = input<string | null>(null);
  protected readonly base = signal('streets');
  protected readonly basemaps = computed<MapBasemapOption<string>[]>(() => [
    { value: 'streets', label: 'Streets', basemap: this.basemap() },
    { value: 'light', label: 'Light', basemap: 'https://tiles.openfreemap.org/styles/positron', toned: true },
    { value: 'aerial', label: 'Aerial', basemap: AERIAL },
  ]);
  protected readonly drawn = computed(() => (this.basemap() ? (this.basemaps().find((own) => own.value === this.base())?.basemap ?? null) : null));
  private readonly visible = signal<ReadonlySet<string>>(new Set(['labels']));
  protected readonly entries = computed(() => LAYERS.map((layer) => ({ ...layer, visible: this.visible().has(layer.id) })));
  protected readonly traffic = computed(() => trafficAt(this.places.now().getHours()));
  protected readonly tramWays = computed(trams);
  protected readonly bikeWays = computed(cycling);

  protected readonly you = signal<LngLat | null>(null);
  protected readonly measuring = signal(false);
  protected readonly drawing = signal<MeasureValue>({ kind: 'line', points: [] });
  protected readonly shapes: { readonly value: MeasureKind; readonly label: string }[] = [{ value: 'line', label: 'Distance' }, { value: 'area', label: 'Area' }];
  private readonly map = viewChild.required(OxMap);
  private readonly menu = viewChild.required<ContextMenu>('menu');
  private readonly aim = signal<LngLat | null>(null);
  /** Where the map was when the list was made. */
  private readonly origin = signal<LngLat | null>(null);
  protected readonly moved = computed(() => {
    const camera = this.map().controller.camera();
    const from = this.origin();
    return !!camera && !!from && this.places.panel() === 'explore' && !this.places.place() && !this.places.pin() && haversineDistance(from, camera.center) > (2_400_000 / 2 ** camera.zoom);
  });

  protected readonly markers = computed<readonly MapMarkerItem[]>(() => {
    if (!this.shows('labels') || this.trip.following()) return [];
    const panel = this.places.panel();
    if (panel === 'saved') {
      const open = this.places.openList();
      const lists = this.places.lists().filter((list) => (open ? list.id === open : !this.places.hiddenLists().has(list.id)));
      return lists.flatMap((list) => list.places.flatMap(({ id }) => { const it = this.places.spot(id); return it ? [{ id, label: it.title, position: it.position, color: list.color, icon: list.icon.replace('pi ', '') }] : []; })).filter((it, index, all) => all.findIndex((own) => own.id === it.id) === index);
    }
    const visited = this.timeline.period() === 'day' ? this.timeline.visits() : this.timeline.totals().places.map((own) => own.visit);
    const spots = panel === 'timeline' ? this.places.spots().filter((it) => visited.some((visit) => visit.spot === it.id)) : panel === 'directions' ? [] : this.places.found();
    const open = this.places.place();
    return (open && !spots.includes(open) && panel === 'explore' ? [...spots, open] : spots).map(({ id, title, position, color, icon }) => ({ id, label: title, position, color, icon: icon?.replace('pi ', '') }));
  });
  protected readonly own = computed<readonly MapMarkerItem[]>(() => (this.trip.following() ? [] : [{ id: 'home', label: 'Home', icon: 'pi-home', color: 'var(--p-surface-600)', position: this.places.home().position }, { id: 'work', label: 'Work', icon: 'pi-briefcase', color: 'var(--p-surface-600)', position: this.places.work().position }]));
  protected readonly ends = computed(() => this.trip.stops().flatMap((stop, index, all) => (stop.position ? [{ id: stop.id, position: stop.position, label: stop.name, icon: index === all.length - 1 ? 'pi-flag' : index ? undefined : 'pi-user', color: index === all.length - 1 ? 'var(--p-primary-color)' : 'var(--p-surface-700)' }] : [])));
  protected readonly lit = computed(() => {
    const step = this.trip.step();
    const path = step === null ? null : this.trip.answer()?.turns[step]?.path;
    return path && path.length > 1 ? ({ type: 'Feature' as const, id: 'lit', properties: {}, geometry: { type: 'LineString' as const, coordinates: path.map((at) => [...at]) } }) : null;
  });
  protected readonly moves = computed(() => linesOf(this.timeline.period() === 'day' ? this.timeline.moves().map((move) => ({ id: move.id, path: move.path, color: MOVES[move.mode].color, width: 6 })) : []));
  protected readonly actions = computed<MenuItem[]>(() => {
    const at = this.aim();
    if (!at) return [];
    const address = addressAt(at);
    return [
      { label: formatLngLat(at), icon: 'pi pi-copy', command: () => { void navigator.clipboard?.writeText(`${at[1].toFixed(5)},${at[0].toFixed(5)}`); this.notices.say('Coordinates copied'); } },
      { separator: true },
      { label: 'Directions from here', icon: 'pi pi-circle', command: () => this.trip.from(address, at) },
      { label: 'Directions to here', icon: 'pi pi-map-marker', command: () => this.trip.to(address, at) },
      { label: 'Add as a stop', icon: 'pi pi-plus', command: () => this.trip.via(address, at) },
      { separator: true },
      { label: 'What is here?', icon: 'pi pi-question-circle', command: () => this.places.drop(at) },
      { label: 'Search near here', icon: 'pi pi-search', command: () => { this.places.panel.set('explore'); this.places.near(at); } },
      { label: 'Add a missing place', icon: 'pi pi-shop', command: () => this.places.edit(null, at) },
      { label: 'Measure from here', icon: 'pi pi-arrows-h', command: () => { this.drawing.set({ kind: 'line', points: [at] }); this.measuring.set(true); } },
    ];
  });

  constructor() {
    effect(() => this.places.map.set(this.map()));
    // A new list starts from where the map is now.
    effect((onCleanup) => {
      this.places.term();
      this.places.kinds();
      this.places.area();
      const timer = setTimeout(() => this.origin.set(this.map().controller.camera()?.center ?? null), 900);
      onCleanup(() => clearTimeout(timer));
    });
    effect(() => {
      if (this.places.panel() === 'timeline' && this.timeline.period() === 'day') {
        const path = this.timeline.moves().flatMap((move) => move.path);
        this.places.frame(path.length ? path : this.timeline.visits().map((visit) => visit.position));
      }
    });
  }

  protected shows(id: string): boolean {
    return this.visible().has(id);
  }

  protected toggle(id: string, on: boolean): void {
    this.visible.update((all) => new Set(on ? [...all, id] : [...all].filter((own) => own !== id)));
  }

  protected menuAt(pick: MapPick): void {
    pick.originalEvent.preventDefault();
    this.aim.set(pick.position);
    this.menu().show(pick.originalEvent);
  }

  protected moveStop(id: string, position: LngLat): void {
    this.trip.stops.update((stops) => stops.map((stop) => (stop.id === id ? { ...stop, name: addressAt(position), position } : stop)));
  }

  protected searchHere(): void {
    this.places.searchHere();
    this.origin.set(this.map().controller.camera()?.center ?? null);
  }

  protected measured({ length, area }: { readonly length: number; readonly area: number | null }): string {
    if (this.drawing().points.length < 2) return 'Click the map to add points';
    return area === null ? formatDistance(length) : `${formatArea(area)}, ${formatDistance(length)} around`;
  }

  protected stopMeasuring(): void {
    this.measuring.set(false);
    this.drawing.set({ kind: 'line', points: [] });
  }
}
