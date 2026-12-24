import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { type LngLat, type MapInset, formatDistance, formatLngLat, haversineDistance } from 'optimus-ext/geo';
import { type MapPick, OxMap } from 'optimus-ext/map';
import { OxMapControls, OxMapControlsExtra, OxMapScale } from 'optimus-ext/map-controls';
import { type DrawFeature, OxMapDraw } from 'optimus-ext/map-draw';
import { OxMapFollow } from 'optimus-ext/map-follow';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import { type MapMarkerItem, OxMapMarker, OxMapMarkers } from 'optimus-ext/map-markers';
import { OxMapCover } from 'optimus-ext/map-shell';
import { OxMapToolBar } from 'optimus-ext/map-tool-bar';
import { ALARM_KINDS, Alarms } from './alarms';
import { Areas, ringOf } from './areas';
import { STATUS, iconOf } from './data';
import { Fleet, addressAt } from './fleet-store';
import { Notices } from './notice';
import { Playback } from './playback';
import { PlaybackBar } from './playback-bar';

/** The map: the vehicles now with the areas under them, an area being drawn, or a day played back. */
@Component({
  selector: 'ox-fleet-map',
  imports: [Button, ContextMenu, FormsModule, OxMap, OxMapControls, OxMapControlsExtra, OxMapCover, OxMapDraw, OxMapFollow, OxMapGeojson, OxMapMarker, OxMapMarkers, OxMapScale, OxMapToolBar, PlaybackBar],
  template: `
    <ox-map [basemap]="basemap()" [camera]="{ center: [4.896, 52.368], zoom: 13 }" (onMapContext)="menuAt($event)">
      @if (showAreas() || fleet.panel() === 'areas') {
        <ox-map-geojson layerId="areas" slot="areas" [data]="shapes()" [fillOpacity]="0.14" (onFeatureClick)="open($event.feature.id)" />
      }
      @if (drawing(); as draft) {
        <ox-map-draw once [features]="areas.drawing()" [mode]="areas.mode()" [selected]="draft.id" [color]="draft.color" (onDraw)="drawn($event)" (onEdit)="areas.drawn($event.feature)" />
      }
      @if (fleet.panel() === 'history') {
        <ox-map-geojson layerId="trips" slot="lines" [data]="lines()" />
        <ox-map-markers layerId="stops" [cluster]="false" [items]="stops()" (onSelect)="seek($event.id)" />
        @if (playback.here(); as here) {
          <ox-map-marker [position]="here.position" [label]="playback.vehicle().name"><span class="car"><i class="pi" [class]="icon(playback.vehicle().kind)" aria-hidden="true"></i></span></ox-map-marker>
        }
      } @else {
        <ox-map-markers [clusterMaxZoom]="12" [items]="markers()" [selectedId]="fleet.selected()" (onSelect)="fleet.pick($event.id)" />
        @if (alarms.open(); as open) {
          <ox-map-marker anchor="bottom" [position]="open.position" [label]="open.text"><i class="pin pi pi-map-marker" [style.color]="kinds[open.kind].color" aria-hidden="true"></i></ox-map-marker>
        }
      }
      @if (fleet.panel() === 'live' && follows(); as live) {
        <ox-map-follow oxCorner="bottom-right" [showDot]="false" [showBeam]="false" [followZoom]="15.5" [position]="live.position" [inset]="inset()" [(state)]="fleet.following" />
      }
      @if (!drawing() || areas.mode() === 'select') {
      <ox-map-controls oxCorner="top-right" (onLocateError)="notices.say('Your browser does not say where you are')">
        <ng-template oxMapControlsExtra>
          <p-button severity="secondary" [text]="true" icon="pi pi-truck" ariaLabel="All vehicles in view" title="All vehicles in view" (onClick)="overview()" />
          <p-button severity="secondary" [text]="true" icon="pi pi-map" ariaLabel="Areas" title="Areas" [pt]="{ root: { 'aria-pressed': showAreas() } }" (onClick)="showAreas.set(!showAreas())" />
        </ng-template>
      </ox-map-controls>
      }
      <ox-map-scale oxCorner="bottom-left" />
      @if (drawing() && areas.mode() !== 'select') {
        <ox-map-tool-bar oxCorner="top" icon="pi-pencil" cancelable title="Draw the area" [hint]="areas.mode() === 'circle' ? 'Click the middle, then the edge' : 'Click the corners, then the first one again'" (onCancel)="stop()" (onDone)="stop()" />
      }
      @if (fleet.panel() === 'history' && playback.trips().length && !fleet.shell()?.isPhone()) { <ox-fleet-playback oxCorner="bottom" oxMapCover="bottom" /> }
    </ox-map>
    <p-contextmenu #menu appendTo="body" [model]="actions()" />
  `,
  styles: `
    :host { display: block; height: 100%; }
    ox-map { display: block; height: 100%; }
    .car { display: grid; width: 2.25rem; height: 2.25rem; place-items: center; border: 2px solid var(--p-content-background); border-radius: 50%; background: var(--p-primary-color); box-shadow: var(--p-overlay-popover-shadow); color: var(--p-primary-contrast-color); }
    .pin { display: block; font-size: 2.25rem; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 40%)); }
  `,
})
export class FleetMap {
  protected readonly alarms = inject(Alarms);
  protected readonly areas = inject(Areas);
  protected readonly fleet = inject(Fleet);
  protected readonly notices = inject(Notices);
  protected readonly playback = inject(Playback);
  /** The street map: a style's address, or `null` for an empty ground. */
  readonly basemap = input<string | null>(null);
  protected readonly icon = iconOf;
  protected readonly kinds = ALARM_KINDS;
  protected readonly showAreas = signal(true);
  /** What the panel covers, so that a vehicle you follow stays in the part you see. */
  protected readonly inset = signal<MapInset>({ top: 0, right: 0, bottom: 0, left: 0 });
  private readonly map = viewChild.required(OxMap);
  private readonly menu = viewChild.required<ContextMenu>('menu');
  private readonly aim = signal<LngLat | null>(null);

  /** The area in the form, while its panel is open. */
  protected readonly drawing = computed(() => (this.fleet.panel() === 'areas' ? this.areas.draft() : null));
  protected readonly shapes = computed(() => ({ type: 'FeatureCollection' as const, features: [...this.areas.shapes()] }));
  protected readonly follows = computed(() => this.fleet.lives().get(this.fleet.selected() ?? '') ?? null);
  protected readonly markers = computed<readonly MapMarkerItem[]>(() => {
    const live = this.fleet.panel() === 'live' && !this.fleet.selected() ? this.fleet.found() : this.fleet.vehicles();
    return live.map((it) => {
      const own = this.fleet.lives().get(it.id)!;
      return { id: it.id, label: it.name, icon: iconOf(it.kind), color: STATUS[own.status].color, position: own.position };
    });
  });
  protected readonly lines = computed(() => {
    const now = this.playback.here()?.trip.id;
    const trips = [...this.playback.trips()].sort((a, b) => Number(a.id === now) - Number(b.id === now));
    return { type: 'FeatureCollection' as const, features: trips.map((trip) => ({ type: 'Feature' as const, id: trip.id, properties: { color: trip.id === now ? 'var(--p-primary-color)' : 'var(--p-surface-400)', width: trip.id === now ? 6 : 4 }, geometry: { type: 'LineString' as const, coordinates: trip.path.map((at) => [...at]) } })) };
  });
  protected readonly stops = computed<readonly MapMarkerItem[]>(() => [
    ...this.playback.stops().map((stop) => ({ id: String(stop.start), label: stop.at, position: stop.position, color: 'var(--p-surface-500)' })),
    ...this.playback.events().map((own) => ({ id: String(own.minute), label: own.text, position: own.position, color: ALARM_KINDS[own.kind].color, icon: 'pi-bolt' })),
  ]);
  protected readonly actions = computed<MenuItem[]>(() => {
    const at = this.aim();
    if (!at) return [];
    const near = this.fleet.vehicles().map((it) => ({ it, metres: haversineDistance(at, this.fleet.lives().get(it.id)!.position) })).sort((a, b) => a.metres - b.metres)[0];
    return [
      { label: formatLngLat(at), icon: 'pi pi-copy', command: () => { void navigator.clipboard?.writeText(`${at[1].toFixed(5)},${at[0].toFixed(5)}`); this.notices.say(`${addressAt(at)} copied`); } },
      ...(near ? [{ label: `Nearest: ${near.it.name}, ${formatDistance(near.metres)}`, icon: 'pi pi-truck', command: () => this.fleet.pick(near.it.id) }] : []),
      { label: 'New area here', icon: 'pi pi-map', command: () => { this.fleet.panel.set('areas'); this.areas.around(at); } },
    ];
  });

  constructor() {
    effect(() => this.fleet.map.set(this.map()));
    effect((onCleanup) => {
      const shell = this.fleet.shell();
      shell?.folded();
      shell?.sheet();
      if (!shell || this.fleet.following() === 'off') return;
      const timer = setTimeout(() => this.inset.set(shell.coverInset(0)), 250);
      onCleanup(() => clearTimeout(timer));
    });
    // A day that opens comes into view as a whole.
    effect(() => {
      const trips = this.playback.trips();
      if (this.fleet.panel() === 'history' && trips.length) untracked(() => this.fleet.frame(trips.flatMap((trip) => trip.path)));
    });
  }

  protected drawn(shape: DrawFeature): void {
    this.areas.drawn(shape);
    this.fleet.shell()?.folded.set(false);
  }

  protected stop(): void {
    this.areas.draft.set(null);
    this.areas.mode.set('select');
    this.fleet.shell()?.folded.set(false);
  }

  protected open(id: string | number | undefined): void {
    const area = this.areas.all().find((own) => own.id === String(id));
    if (!area || this.fleet.panel() !== 'areas' || this.areas.draft()) return;
    this.areas.open(area.id);
    this.fleet.frame(ringOf(area));
  }

  protected seek(minute: string): void {
    this.playback.minute.set(Number(minute));
  }

  protected overview(): void {
    this.fleet.following.set('off');
    this.fleet.frame([...this.fleet.lives().values()].map((own) => own.position));
  }

  protected menuAt(pick: MapPick): void {
    this.aim.set(pick.position);
    this.menu().show(pick.originalEvent);
  }
}
