import { Component, computed, linkedSignal, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type LngLat, type MapPlace, pathLength } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { basemapOf, type MapBasemapOption, OxMapBasemapSwitch } from 'optimus-ext/map-basemap-switch';
import { OxMapControls, OxMapScale } from 'optimus-ext/map-controls';
import { type DirectionsRequest, type DirectionsRoute, type DirectionsState, type DirectionsStop, OxMapDirections } from 'optimus-ext/map-directions';
import { OxMapFavouriteButton } from 'optimus-ext/map-favourites';
import { OxMapFilter } from 'optimus-ext/map-filter';
import { type MapLayerEntry, OxMapLayerList } from 'optimus-ext/map-layer-list';
import { OxMapMarkers } from 'optimus-ext/map-markers';
import { type MeasureValue, OxMapMeasure, OxMapMeasurePanel } from 'optimus-ext/map-measure';
import { type MapPlaceAction, type MapPlaceFact, OxMapPlaceCard } from 'optimus-ext/map-place-card';
import { OxMapPlaceList, OxMapPlaceListActions } from 'optimus-ext/map-place-list';
import { type MapRouteItem, OxMapRoute } from 'optimus-ext/map-route';
import { OxMapSearch } from 'optimus-ext/map-search';
import { OxMapCover, OxMapShell, OxShellRailItem, OxShellSidebarHead, type ShellRailItem } from 'optimus-ext/map-shell';

const FRAME = 'height: 22rem; border: 1px solid var(--p-content-border-color)';
const THUMBNAIL = 'https://a.tile.openstreetmap.org/13/4207/2692.png';

interface PlacePage {
  readonly photo?: string;
  readonly facts: readonly MapPlaceFact[];
}

const KINDS = {
  Museums: { icon: 'pi pi-building', color: 'var(--p-violet-500)' },
  Parks: { icon: 'pi pi-sun', color: 'var(--p-green-600)' },
  Sights: { icon: 'pi pi-camera', color: 'var(--p-orange-500)' },
} as const;
const site = (host: string): MapPlaceFact => ({ icon: 'pi pi-globe', text: host, href: `https://${host}` });
/** Photos from Wikimedia Commons, all public domain or CC0. */
const COMMONS = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/';
const place = (id: string, title: string, category: keyof typeof KINDS, subtitle: string, position: LngLat, address: string, facts: readonly MapPlaceFact[], photo?: string): MapPlace<PlacePage> => ({
  id, title, category, subtitle, position, address, ...KINDS[category], data: { facts, photo: photo && COMMONS + photo },
});
const PLACES: readonly MapPlace<PlacePage>[] = [
  place('dam', 'Dam Square', 'Sights', 'Square · Centrum', [4.8932, 52.3731], 'Dam, Amsterdam', [{ icon: 'pi pi-clock', text: 'Always open' }]),
  place('rijks', 'Rijksmuseum', 'Museums', 'Museum · Oud-Zuid', [4.8852, 52.36], 'Museumstraat 1, Amsterdam', [{ icon: 'pi pi-clock', text: 'Every day 09:00 to 17:00' }, site('rijksmuseum.nl')]),
  place('gogh', 'Van Gogh Museum', 'Museums', 'Museum · Oud-Zuid', [4.8811, 52.3584], 'Museumplein 6, Amsterdam', [site('vangoghmuseum.nl')], 'c/c6/Musee_van_gogh_amsterdam.JPG/960px-Musee_van_gogh_amsterdam.JPG'),
  place('vondel', 'Vondelpark', 'Parks', 'Park · Oud-West', [4.8685, 52.3579], 'Vondelpark, Amsterdam', [{ icon: 'pi pi-clock', text: 'Always open' }]),
  place('wester', 'Westerpark', 'Parks', 'Park · West', [4.8746, 52.3868], 'Westerpark, Amsterdam', [{ icon: 'pi pi-clock', text: 'Always open' }], 'd/d2/2024_I_am_at_home%2C_Westerpark%2C_Asd_%28A%29.jpg/960px-2024_I_am_at_home%2C_Westerpark%2C_Asd_%28A%29.jpg'),
  place('artis', 'Artis', 'Sights', 'Zoo · Centrum', [4.9155, 52.366], 'Plantage Kerklaan 38-40, Amsterdam', [site('artis.nl')]),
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
 * A whole map page from the parts, and the place to start one of your own. The search box stays at the top of the panel; under it are the places, or the page of the one you picked. Directions, layers and measuring are in the rail. Nothing here fetches: `results`, `routes` and `places` are where your own data goes in.
 */
@Component({
  selector: 'ox-demo-map-shell-app',
  imports: [
    OxMapShell, OxShellSidebarHead, OxMap, OxMapMarkers, OxMapRoute, OxMapMeasure, OxMapMeasurePanel, OxMapControls, OxMapScale, OxMapBasemapSwitch,
    OxMapSearch, OxMapFilter, OxMapPlaceList, OxMapPlaceListActions, OxMapFavouriteButton, OxMapPlaceCard, OxMapDirections, OxMapLayerList,
  ],
  template: `
    <div style="height: 42rem; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)">
      <ox-map-shell [items]="items" [(panel)]="panel" [sidebarTitle]="title()" [sidebarView]="selected()" railLabels>
        @if (panel() === 'explore') {
          <ng-template oxShellSidebarHead>
            <ox-map-search placeholder="Search places" [(value)]="query" [map]="view.controller" [results]="results()" (onSearch)="search($event)" (onSelect)="selected.set($event.id)" (onClear)="selected.set(null)" />
          </ng-template>
        }
        <div oxShellSidebar class="panel">
          @switch (panel()) {
            @case ('explore') {
              @if (place(); as place) {
                <ox-map-place-card [place]="place" [photo]="place.data?.photo ?? null" [facts]="place.data?.facts ?? []" [actions]="actions()" (onAction)="act($event.id)" />
              } @else {
                <ox-map-filter [map]="view.controller" [places]="places" [(selected)]="kinds" [showSummary]="false" />
                <ox-map-place-list [map]="view.controller" [places]="shown()" [(selectedId)]="selected" [showControls]="false">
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
      </ox-map-shell>
    </div>
  `,
  styles: `.panel { display: flex; flex-direction: column; gap: 0.75rem; }`,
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
  readonly results = signal<readonly MapPlace<PlacePage>[]>([]);
  readonly place = computed(() => PLACES.find((place) => place.id === this.selected()) ?? null);
  readonly shown = computed(() => PLACES.filter((place) => !this.kinds().length || this.kinds().includes(place.category ?? '')));
  readonly markers = computed(() => this.shown().map(({ id, position, title, color, icon }) => ({ id, position, label: title, color, icon: icon?.replace('pi ', '') })));
  readonly actions = computed<readonly MapPlaceAction[]>(() => {
    const saved = this.saved().includes(this.selected() ?? '');
    return [
      { id: 'directions', label: 'Directions', icon: 'pi pi-directions', primary: true },
      { id: 'save', label: saved ? 'Saved' : 'Save', icon: saved ? 'pi pi-star-fill' : 'pi pi-star', primary: true },
      { id: 'share', label: 'Share', icon: 'pi pi-share-alt', primary: true },
    ];
  });
  /** The box says the name of the open place, and clearing it goes back to the list. */
  readonly query = linkedSignal(() => this.place()?.title ?? '');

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
    { value: 'streets', label: 'Streets', basemap: 'https://tiles.openfreemap.org/styles/liberty', thumbnail: THUMBNAIL },
    { value: 'light', label: 'Light', basemap: 'https://tiles.openfreemap.org/styles/positron', thumbnail: THUMBNAIL, toned: true },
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
    if (action === 'share') return void navigator.clipboard?.writeText(`${place.title}, ${place.address}`);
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
