import { Component, computed, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type MapPlace, pathLength } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { basemapOf, type MapBasemapOption, OxMapBasemapSwitch } from 'optimus-ext/map-basemap-switch';
import { OxMapControls, OxMapScale } from 'optimus-ext/map-controls';
import { type DirectionsRequest, type DirectionsRoute, type DirectionsState, type DirectionsStop, OxMapDirections } from 'optimus-ext/map-directions';
import { OxMapFavouriteButton } from 'optimus-ext/map-favourites';
import { OxMapFilter } from 'optimus-ext/map-filter';
import { type MapLayerEntry, OxMapLayerList } from 'optimus-ext/map-layer-list';
import { OxMapMarkers } from 'optimus-ext/map-markers';
import { type MeasureValue, OxMapMeasure } from 'optimus-ext/map-measure';
import { OxMapMeasurePanel } from 'optimus-ext/map-measure-panel';
import { type MapPlaceAction, OxMapPlaceCard } from 'optimus-ext/map-place-card';
import { OxMapPlaceList, OxMapPlaceListActions } from 'optimus-ext/map-place-list';
import { type MapRouteItem, OxMapRoute } from 'optimus-ext/map-route';
import { OxMapSearch } from 'optimus-ext/map-search';
import { OxMapCover, OxMapShell, OxShellRailItem, type ShellRailItem } from 'optimus-ext/map-shell';

const FRAME = 'height: 22rem; border: 1px solid var(--p-content-border-color)';
const PLACES: readonly MapPlace[] = [
  { id: 'dam', title: 'Dam Square', subtitle: 'Square · Centrum', category: 'Sights', icon: 'pi pi-star', position: [4.8932, 52.3731] },
  { id: 'rijks', title: 'Rijksmuseum', subtitle: 'Museum · Oud-Zuid', category: 'Museums', icon: 'pi pi-building', position: [4.8852, 52.36], address: 'Museumstraat 1, Amsterdam' },
  { id: 'gogh', title: 'Van Gogh Museum', subtitle: 'Museum · Oud-Zuid', category: 'Museums', icon: 'pi pi-building', position: [4.8811, 52.3584] },
  { id: 'vondel', title: 'Vondelpark', subtitle: 'Park · Oud-West', category: 'Parks', icon: 'pi pi-sun', color: 'var(--p-green-500)', position: [4.8685, 52.3579] },
  { id: 'wester', title: 'Westerpark', subtitle: 'Park · West', category: 'Parks', icon: 'pi pi-sun', color: 'var(--p-green-500)', position: [4.8746, 52.3868] },
  { id: 'artis', title: 'Artis', subtitle: 'Zoo · Centrum', category: 'Sights', icon: 'pi pi-star', position: [4.9155, 52.366] },
];

/**
 * Basic
 * A rail of icons as data, a side panel and the rest for the map. `[(panel)]` is the open panel, pressing it again folds the side panel, and `[` does too.
 */
@Component({
  selector: 'ox-demo-map-shell-basic',
  imports: [OxMapShell],
  template: `
    <div style="${FRAME}">
      <ox-map-shell [items]="items" [(panel)]="panel" [(folded)]="folded" [phone]="false">
        <div oxShellSidebar>Panel {{ panel() ?? 'none' }}</div>
        <div style="position: absolute; inset: 0; display: grid; place-items: center">The map goes here</div>
        <span oxShellStatus>{{ folded() ? 'Folded' : 'Open' }}</span>
      </ox-map-shell>
    </div>
  `,
})
export class MapShellBasicDemo {
  readonly items: readonly ShellRailItem[] = [
    { id: 'explore', label: 'Explore', icon: 'pi pi-search' },
    { id: 'filter', label: 'Filter', icon: 'pi pi-filter', badge: 2 },
    { id: 'layers', label: 'Layers', icon: 'pi pi-clone' },
    { id: 'share', label: 'Share', icon: 'pi pi-share-alt', panel: false, foot: true },
  ];
  readonly panel = signal<string | null>('explore');
  readonly folded = signal(false);
}

/**
 * Phone, inspector and cover
 * With `phone` the side panel is a bottom sheet and its height is reported. An inspector opens on the right; `oxMapCover` marks what floats over the map so `coverInset()` can keep a camera clear of it.
 */
@Component({
  selector: 'ox-demo-map-shell-phone',
  imports: [Button, OxMapShell, OxMapCover],
  template: `
    <div style="${FRAME}; max-width: 24rem">
      <ox-map-shell #shell [items]="items" [(panel)]="panel" [(inspectorOpen)]="inspector" inspectorTitle="Place" [phone]="true" sidebarTitle="Places" (onSheetHeight)="height.set($event)">
        <div oxShellSidebar>Panel</div>
        <div oxShellInspector>Details of the place</div>
        <div oxShellTop><span oxMapCover="top">Search card</span></div>
        <div style="position: absolute; right: 0.5rem; z-index: 3" [style.bottom.px]="height() + 8"><p-button size="small" severity="secondary" label="Open the inspector" (onClick)="inspector.set(true)" /></div>
        <div style="position: absolute; inset: 0; display: grid; place-items: center">Map</div>
        <span oxShellStatus>Sheet {{ height() }} px · inset top {{ shell.coverInset(0).top }}</span>
      </ox-map-shell>
    </div>
  `,
})
export class MapShellPhoneDemo {
  readonly items: readonly ShellRailItem[] = [{ id: 'explore', label: 'Explore', icon: 'pi pi-search' }];
  readonly panel = signal<string | null>('explore');
  readonly inspector = signal(false);
  readonly height = signal(0);
}

/**
 * Template
 * `oxShellRailItem` draws what is in each rail button; the button, its name and its keys stay the shell's.
 */
@Component({
  selector: 'ox-demo-map-shell-template',
  imports: [OxMapShell, OxShellRailItem],
  template: `
    <div style="${FRAME}">
      <ox-map-shell [items]="items" [(panel)]="panel" [phone]="false" sidebarTitle="Panel">
        <ng-template oxShellRailItem let-view><strong>{{ view.item.label.charAt(0) }}</strong></ng-template>
        <div oxShellSidebar>Letters instead of icons</div>
      </ox-map-shell>
    </div>
  `,
})
export class MapShellTemplateDemo {
  readonly items: readonly ShellRailItem[] = [
    { id: 'a', label: 'Alpha', icon: '' },
    { id: 'b', label: 'Beta', icon: '' },
  ];
  readonly panel = signal<string | null>('a');
}

/**
 * A map app
 * A whole map page from the parts, and the place to start one of your own: search, filter chips and a list with favourites, a card for the place picked, directions drawn on the map, layers, measuring, the controls and a choice of basemaps. Nothing here fetches: `results`, `routes` and `places` are where your own data goes in.
 */
@Component({
  selector: 'ox-demo-map-shell-app',
  imports: [
    OxMapShell, OxMap, OxMapMarkers, OxMapRoute, OxMapMeasure, OxMapMeasurePanel, OxMapControls, OxMapScale, OxMapBasemapSwitch,
    OxMapSearch, OxMapFilter, OxMapPlaceList, OxMapPlaceListActions, OxMapFavouriteButton, OxMapPlaceCard, OxMapDirections, OxMapLayerList,
  ],
  template: `
    <div style="height: 40rem; border: 1px solid var(--p-content-border-color)">
      <ox-map-shell [items]="items" [(panel)]="panel" [sidebarTitle]="title()">
        <div oxShellSidebar>
          @switch (panel()) {
            @case ('explore') {
              @if (place(); as place) {
                <ox-map-place-card style="display: block" [place]="place" [actions]="actions" [closable]="true" (onAction)="act($event.id)" (onClose)="selected.set(null)" />
              } @else {
                <ox-map-search placeholder="Search places" [map]="view.controller" [results]="results()" (onSearch)="search($event)" (onSelect)="selected.set($event.id)" />
                <ox-map-filter style="margin-block: 0.75rem 0.25rem" [map]="view.controller" [places]="places" [(selected)]="kinds" [showSummary]="false" />
                <ox-map-place-list [map]="view.controller" [places]="shown()" [(selectedId)]="selected">
                  <ng-template oxMapPlaceListActions let-item>
                    <ox-map-favourite-button [place]="item" [savedIn]="saved().includes(item.id) ? ['saved'] : []" (onToggle)="toggle(item.id)" />
                  </ng-template>
                </ox-map-place-list>
              }
            }
            @case ('directions') {
              <ox-map-directions [map]="view.controller" [(stops)]="stops" [(mode)]="mode" [(selectedId)]="chosen" [routes]="answers()" [state]="state()" (onRequest)="route($event)" />
            }
            @case ('layers') {
              <ox-map-layer-list [layers]="layers()" [reorderable]="false" [showOpacity]="false" (onVisibilityChange)="show($event.id, $event.visible)" />
            }
            @case ('measure') {
              <ox-map-measure-panel [measure]="measure" />
            }
          }
        </div>

        <ox-map #view [basemap]="basemap()" [camera]="{ center: [4.888, 52.369], zoom: 12.5 }" style="display: block; height: 100%">
          @if (visible('places')) {
            <ox-map-markers [items]="markers()" [(selectedId)]="selected" (onSelect)="panel.set('explore')" />
          }
          @if (visible('route') && complete()) {
            <ox-map-route [routes]="lines()" [(selectedId)]="chosen" />
          }
          <ox-map-measure #measure [(value)]="drawing" [active]="panel() === 'measure'" />
          <ox-map-controls oxCorner="top-right" />
          <ox-map-scale oxCorner="bottom-left" />
          <ox-map-basemap-switch oxCorner="bottom-right" [options]="basemaps" [(value)]="base" />
        </ox-map>
        <span oxShellStatus>{{ shown().length }} places · {{ saved().length }} saved</span>
      </ox-map-shell>
    </div>
  `,
})
export class MapShellAppDemo {
  readonly items: readonly ShellRailItem[] = [
    { id: 'explore', label: 'Explore', icon: 'pi pi-search' },
    { id: 'directions', label: 'Directions', icon: 'pi pi-directions' },
    { id: 'layers', label: 'Layers', icon: 'pi pi-clone' },
    { id: 'measure', label: 'Measure', icon: 'pi pi-arrows-h' },
  ];
  readonly panel = signal<string | null>('explore');
  readonly title = computed(() => this.items.find((item) => item.id === this.panel())?.label ?? '');

  // Places: the list, the markers and the card show the same selection.
  readonly places = PLACES;
  readonly selected = signal<string | null>(null);
  readonly kinds = signal<readonly string[]>([]);
  readonly saved = signal<readonly string[]>(['rijks']);
  readonly results = signal<readonly MapPlace[]>([]);
  readonly place = computed(() => PLACES.find((place) => place.id === this.selected()) ?? null);
  readonly shown = computed(() => PLACES.filter((place) => !this.kinds().length || this.kinds().includes(place.category ?? '')));
  readonly markers = computed(() => this.shown().map(({ id, position, title, color }) => ({ id, position, label: title, color, icon: 'pi-map-marker' })));
  readonly actions: readonly MapPlaceAction[] = [
    { id: 'directions', label: 'Directions', icon: 'pi pi-directions', primary: true },
    { id: 'save', label: 'Save', icon: 'pi pi-heart', primary: true },
  ];

  // Directions: your router answers `onRequest`; here a straight line between the stops.
  readonly stops = signal<readonly DirectionsStop[]>([
    { id: 'a', name: 'Central Station', position: [4.9003, 52.3791] },
    { id: 'b', name: 'Rijksmuseum', position: [4.8852, 52.36] },
  ]);
  readonly mode = signal('bike');
  readonly chosen = signal<string | null>(null);
  readonly answers = signal<readonly DirectionsRoute[]>([]);
  readonly state = signal<DirectionsState>('idle');
  readonly lines = signal<readonly MapRouteItem[]>([]);
  readonly complete = computed(() => !!this.stops()[0]?.position && !!this.stops().at(-1)?.position);

  readonly layers = signal<readonly MapLayerEntry[]>([
    { id: 'places', label: 'Places', symbol: 'icon', icon: 'pi-map-marker', color: 'var(--p-primary-color)', count: PLACES.length },
    { id: 'route', label: 'Route', symbol: 'line', color: 'var(--p-blue-500)' },
  ]);
  readonly drawing = signal<MeasureValue>({ kind: 'line', points: [] });

  /** A style, or raster tiles as one URL or an array of servers. */
  readonly basemaps: MapBasemapOption[] = [
    { value: 'streets', label: 'Streets', basemap: 'https://tiles.openfreemap.org/styles/liberty' },
    { value: 'light', label: 'Light', basemap: 'https://tiles.openfreemap.org/styles/positron' },
  ];
  readonly base = signal<string | null>('streets');
  readonly basemap = computed(() => basemapOf(this.basemaps, this.base()));

  search(text: string): void {
    const word = text.trim().toLowerCase();
    this.results.set(word ? PLACES.filter((place) => place.title.toLowerCase().includes(word)) : []);
  }

  toggle(id: string): void {
    this.saved.update((saved) => (saved.includes(id) ? saved.filter((one) => one !== id) : [...saved, id]));
  }

  act(action: string): void {
    const place = this.place();
    if (!place) return;
    if (action === 'save') return this.toggle(place.id);
    this.stops.update(([from]) => [from, { id: place.id, name: place.title, position: place.position }]);
    this.panel.set('directions');
  }

  route(request: DirectionsRequest): void {
    const path = request.stops.flatMap((stop) => (stop.position ? [stop.position] : []));
    const distance = pathLength(path);
    this.answers.set([{ id: 'direct', distance, duration: distance / ({ foot: 1.4, bike: 4.5 }[request.mode] ?? 8), summary: 'In a straight line' }]);
    this.lines.set([{ id: 'direct', label: 'In a straight line', path }]);
    this.state.set('ready');
  }

  visible(id: string): boolean {
    return this.layers().find((layer) => layer.id === id)?.visible !== false;
  }

  show(id: string, visible: boolean): void {
    this.layers.update((all) => all.map((layer) => (layer.id === id ? { ...layer, visible } : layer)));
  }
}
