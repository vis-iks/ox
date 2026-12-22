import { Component, computed, signal } from '@angular/core';
import { OxMap } from 'optimus-ext/map';
import { OxMapGeojson } from 'optimus-ext/map-layers';
import {
  type MapLayerEntry,
  type MapLayerGroup,
  OxMapLayerList,
  OxMapLayerListExtra,
  OxMapLayerListSymbol,
} from 'optimus-ext/map-layer-list';
import type { FeatureCollection } from 'geojson';

const CAMERA = { center: [5.1, 52.1], zoom: 8 } as const;
const WEST: FeatureCollection = {
  type: 'FeatureCollection',
  features: [{ type: 'Feature', id: 'w', properties: {}, geometry: { type: 'Polygon', coordinates: [[[4.3, 51.9], [4.9, 51.9], [4.9, 52.4], [4.3, 52.4], [4.3, 51.9]]] } }],
};
const EAST: FeatureCollection = {
  type: 'FeatureCollection',
  features: [{ type: 'Feature', id: 'e', properties: {}, geometry: { type: 'Polygon', coordinates: [[[5.1, 51.9], [5.8, 51.9], [5.8, 52.4], [5.1, 52.4], [5.1, 51.9]]] } }],
};
const LAYERS: readonly MapLayerEntry[] = [
  { id: 'stops', label: 'Stops', description: 'Every stop of the network', symbol: 'icon', icon: 'pi-flag', color: 'var(--p-teal-500)', count: 214, group: 'network' },
  { id: 'rail', label: 'Railway', symbol: 'line', color: 'var(--p-blue-500)', count: 18, group: 'network' },
  { id: 'ferry', label: 'Ferries', symbol: 'line', pattern: 'dashed', color: 'var(--p-blue-500)', count: 3, group: 'network' },
  { id: 'zones', label: 'Low-emission zones', symbol: 'area', pattern: 'hatched', color: 'var(--p-orange-500)', opacity: 0.6, count: 7 },
  { id: 'air', label: 'Air quality', symbol: 'heat', color: 'var(--p-red-500)', loading: true },
  { id: 'noise', label: 'Noise', symbol: 'area', color: 'var(--p-purple-500)', error: 'The noise map could not be loaded.' },
];
const GROUPS: readonly MapLayerGroup[] = [{ id: 'network', title: 'Network' }];

/**
 * Basic
 * The layers of a map in one list: symbol, name, count, an eye and an opacity slider. The page owns the state and applies what it is told.
 */
@Component({
  selector: 'ox-demo-map-layer-list-basic',
  imports: [OxMapLayerList],
  template: `<ox-map-layer-list [layers]="layers()" (onVisibilityChange)="show($event.id, $event.visible)" (onOpacityChange)="fade($event.id, $event.opacity)" (onOrderChange)="order($event)" />`,
  styles: `:host { display: block; max-width: 22rem; }`,
})
export class MapLayerListBasicDemo {
  readonly layers = signal<readonly MapLayerEntry[]>(LAYERS.filter((layer) => !layer.group));

  show(id: string, visible: boolean): void {
    this.layers.update((all) => all.map((layer) => (layer.id === id ? { ...layer, visible } : layer)));
  }

  fade(id: string, opacity: number): void {
    this.layers.update((all) => all.map((layer) => (layer.id === id ? { ...layer, opacity } : layer)));
  }

  order(ids: readonly string[]): void {
    this.layers.update((all) => ids.map((id) => all.find((layer) => layer.id === id) as MapLayerEntry));
  }
}

/**
 * On a map
 * Groups that fold away, drag or the arrow keys on the handle to change the order, loading and error per layer. The map draws what the list says.
 */
@Component({
  selector: 'ox-demo-map-layer-list-map',
  imports: [OxMap, OxMapLayerList, OxMapGeojson],
  template: `
    <ox-map [camera]="camera">
      @for (layer of drawn(); track layer.id) {
        <ox-map-geojson [layerId]="layer.id" [data]="layer.id === 'zones' ? west : east" [color]="layer.color ?? 'blue'" [opacity]="layer.opacity ?? 1" />
      }
      <ox-map-layer-list oxCorner="top-right" [layers]="layers()" [groups]="groups" (onVisibilityChange)="show($event.id, $event.visible)" (onOpacityChange)="fade($event.id, $event.opacity)" (onOrderChange)="order($event)" />
    </ox-map>
  `,
})
export class MapLayerListMapDemo {
  readonly camera = CAMERA;
  readonly west = WEST;
  readonly east = EAST;
  readonly groups = GROUPS;
  readonly layers = signal<readonly MapLayerEntry[]>(LAYERS);
  readonly drawn = computed(() => this.layers().filter((layer) => (layer.id === 'zones' || layer.id === 'noise') && layer.visible !== false));

  show(id: string, visible: boolean): void {
    this.layers.update((all) => all.map((layer) => (layer.id === id ? { ...layer, visible } : layer)));
  }

  fade(id: string, opacity: number): void {
    this.layers.update((all) => all.map((layer) => (layer.id === id ? { ...layer, opacity } : layer)));
  }

  order(ids: readonly string[]): void {
    this.layers.update((all) => ids.map((id) => all.find((layer) => layer.id === id) as MapLayerEntry));
  }
}

/**
 * Template
 * `oxMapLayerListSymbol` draws a row's symbol, `oxMapLayerListExtra` something under its name.
 */
@Component({
  selector: 'ox-demo-map-layer-list-template',
  imports: [OxMapLayerList, OxMapLayerListSymbol, OxMapLayerListExtra],
  template: `
    <ox-map-layer-list [layers]="layers" [showOpacity]="false" [reorderable]="false">
      <ng-template oxMapLayerListSymbol let-layer><i class="pi pi-map-marker" [style.color]="layer.color" aria-hidden="true"></i></ng-template>
      <ng-template oxMapLayerListExtra let-layer>@if (layer.description) { <small>{{ layer.description }}</small> }</ng-template>
    </ox-map-layer-list>
  `,
  styles: `:host { display: block; max-width: 22rem; }`,
})
export class MapLayerListTemplateDemo {
  readonly layers = LAYERS.slice(0, 3);
}
