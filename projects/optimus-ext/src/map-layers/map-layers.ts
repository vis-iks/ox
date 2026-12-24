import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, output, untracked } from '@angular/core';
import type { LngLat } from 'optimus-ext/geo';
import {
  OX_MAP,
  type MapSlot,
  drawingId,
  injectDrawing,
  injectThemeVersion,
  rasterStyle,
  removeDrawing,
  resolveCssColor,
  resolvePaint,
  syncLayer,
  syncSource,
} from 'optimus-ext/maplibre';
import type { LayerSpecification, MapGeoJSONFeature, MapLayerMouseEvent, MapMouseEvent, SourceSpecification } from 'maplibre-gl';
import { type MapData, NO_FEATURES, heatRamp, shapeLayers, tokenColors } from './map-layers-model';

/** A feature of a layer under the pointer. */
export interface MapFeaturePick {
  readonly feature: MapGeoJSONFeature;
  readonly position: LngLat;
  readonly originalEvent: MouseEvent;
}

/**
 * Raster tiles over the basemap: an aerial photo, a rain radar, a plan. `tiles` is one URL template
 * or an array of servers with the same tiles; several layers are several `ox-map-tiles`.
 *
 * ```html
 * <ox-map-tiles [tiles]="['https://a.example/{z}/{x}/{y}.png', 'https://b.example/{z}/{x}/{y}.png']" [opacity]="0.6" />
 * ```
 */
@Component({ selector: 'ox-map-tiles', template: '', changeDetection: ChangeDetectionStrategy.OnPush, host: { style: 'display: none' } })
export class OxMapTiles {
  /** The layer's id on the MapLibre map, when you want to name it. */
  readonly layerId = input(drawingId('tiles'));
  /** A `{z}/{x}/{y}` URL template, or several of the same layer on different servers. */
  readonly tiles = input<string | readonly string[]>([]);
  /** The credit the tiles ask for. */
  readonly attribution = input<string>();
  /** CSS pixels of a tile's side. */
  readonly tileSize = input(256);
  /** The first zoom that has tiles. */
  readonly minZoom = input<number>();
  /** The deepest zoom that has tiles; further in they are scaled up. */
  readonly maxZoom = input<number>();
  /** `tms` counts rows from the bottom. */
  readonly scheme = input<'xyz' | 'tms'>('xyz');
  /** 0 to 1. */
  readonly opacity = input(1);
  /** `false` hides it and keeps its tiles. */
  readonly visible = input(true);
  /** Its place among what is drawn; by default under the basemap's labels. */
  readonly slot = input<MapSlot>('below-labels');
  /** Its place in the slot: lower is further down. */
  readonly rank = input<number>();

  constructor() {
    let drawn = '';
    injectDrawing(
      (map) => {
        const id = this.layerId();
        const opacity = this.opacity();
        const visible = this.visible();
        drawn = id;
        const style = rasterStyle({ tiles: this.tiles(), attribution: this.attribution(), tileSize: this.tileSize(), minZoom: this.minZoom(), maxZoom: this.maxZoom(), scheme: this.scheme() }, id);
        syncSource(map, id, style.sources[id]);
        syncLayer(map, { id, type: 'raster', source: id, layout: { visibility: visible ? 'visible' : 'none' }, paint: { 'raster-opacity': opacity } }, this.slot(), this.rank());
      },
      (map) => removeDrawing(map, [drawn], [drawn]),
    );
  }
}

/**
 * GeoJSON on the map: areas, lines and points in one go, in the theme's colour. A feature's own
 * `color`, `width`, `radius` or `fillOpacity` property wins over the layer's. A
 * click or hover on a feature is reported; `selectedId` draws one stronger. For full control of the drawing use `ox-map-layer`.
 *
 * ```html
 * <ox-map-geojson [data]="districts" color="var(--p-primary-color)" [selectedId]="district()" (onFeatureClick)="district.set($event.feature.id)" />
 * ```
 */
@Component({ selector: 'ox-map-geojson', template: '', changeDetection: ChangeDetectionStrategy.OnPush, host: { style: 'display: none' } })
export class OxMapGeojson {
  /** The source's id on the MapLibre map; its layers are `<id>-fill`, `-line` and `-point`. */
  readonly layerId = input(drawingId('geojson'));
  /** GeoJSON, or the URL of it. Each feature needs an `id` to be selected. */
  readonly data = input<MapData | null>(null);
  /** Any CSS colour, tokens too. */
  readonly color = input('var(--p-primary-color)');
  /** How solid an area is, 0 to 1. */
  readonly fillOpacity = input(0.2);
  /** How solid the whole drawing is, 0 to 1: areas, lines and points together. */
  readonly opacity = input(1);
  /** Line width in pixels. */
  readonly width = input(2);
  /** Dashes and gaps in line widths, `[2, 1]`. */
  readonly dash = input<readonly number[] | null>(null);
  /** Radius of a point in pixels. */
  readonly radius = input(6);
  /** The property that is each feature's id, when the features have no `id`. */
  readonly idProperty = input<string>();
  /** The selected feature's id, drawn stronger. */
  readonly selectedId = input<string | number | null>(null);
  /** Its place among what is drawn. */
  readonly slot = input<MapSlot>('areas');
  /** Its place in the slot: lower is further down. */
  readonly rank = input<number>();
  /** A click on a feature. */
  readonly onFeatureClick = output<MapFeaturePick>();
  /** The feature under the pointer, `null` when it leaves. */
  readonly onFeatureHover = output<MapFeaturePick | null>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const ref = inject(OX_MAP);
    const theme = injectThemeVersion();
    let drawn = '';
    const ids = (id: string): string[] => [`${id}-fill`, `${id}-line`, `${id}-point`];
    injectDrawing(
      (map) => {
        theme();
        const id = this.layerId();
        const idProperty = this.idProperty();
        const style = { color: this.color(), fillOpacity: this.fillOpacity(), width: this.width(), dash: this.dash(), radius: this.radius(), opacity: this.opacity() };
        const selected = this.selectedId();
        drawn = id;
        syncSource(map, id, { type: 'geojson', data: tokenColors(this.data() ?? NO_FEATURES, (color) => resolveCssColor(this.host, color)), ...(idProperty ? { promoteId: idProperty } : {}) });
        shapeLayers(id, style).forEach((layer, i) => syncLayer(map, resolvePaint(this.host, layer), this.slot(), (this.rank() ?? 100) + i / 100));
        map.removeFeatureState({ source: id });
        if (selected !== null) map.setFeatureState({ source: id, id: selected }, { selected: true });
      },
      (map) => removeDrawing(map, ids(drawn), [drawn]),
    );
    effect((onCleanup) => {
      const map = ref.map();
      const layers = ids(this.layerId());
      if (!map) return;
      const pick = (event: MapMouseEvent): MapFeaturePick | null => {
        const feature = map.queryRenderedFeatures(event.point, { layers: layers.filter((id) => map.getLayer(id)) })[0];
        return feature ? { feature, position: [event.lngLat.lng, event.lngLat.lat], originalEvent: event.originalEvent } : null;
      };
      let over: string | number | undefined | null = null;
      const click = (event: MapMouseEvent): void => {
        const hit = pick(event);
        if (hit) this.onFeatureClick.emit(hit);
      };
      const move = (event: MapLayerMouseEvent | MapMouseEvent): void => {
        const hit = pick(event);
        const id = hit ? (hit.feature.id ?? -1) : null;
        if (id === over) return;
        over = id;
        this.onFeatureHover.emit(hit);
      };
      untracked(() => {
        map.on('click', click);
        map.on('mousemove', move);
      });
      onCleanup(() => {
        map.off('click', click);
        map.off('mousemove', move);
      });
    });
  }
}

/**
 * Where points are dense: a glow from `colors`, weaker to stronger.
 *
 * ```html
 * <ox-map-heatmap [data]="incidents" weight="severity" [radius]="24" />
 * ```
 */
@Component({ selector: 'ox-map-heatmap', template: '', changeDetection: ChangeDetectionStrategy.OnPush, host: { style: 'display: none' } })
export class OxMapHeatmap {
  /** The source's and layer's id on the MapLibre map. */
  readonly layerId = input(drawingId('heatmap'));
  /** GeoJSON points, or the URL of them. */
  readonly data = input<MapData | null>(null);
  /** The numeric property that says how much a point counts; every point counts the same without. */
  readonly weight = input<string>();
  /** How far a point glows, pixels. */
  readonly radius = input(20);
  /** 0 to 1. */
  readonly opacity = input(0.8);
  /** From sparse to dense, any CSS colours. */
  readonly colors = input<readonly string[]>(['var(--p-sky-300)', 'var(--p-emerald-400)', 'var(--p-amber-400)', 'var(--p-red-500)']);
  /** Its place among what is drawn; by default under the basemap's labels. */
  readonly slot = input<MapSlot>('below-labels');
  /** Its place in the slot: lower is further down. */
  readonly rank = input<number>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const theme = injectThemeVersion();
    let drawn = '';
    injectDrawing(
      (map) => {
        theme();
        const id = this.layerId();
        const weight = this.weight();
        drawn = id;
        syncSource(map, id, { type: 'geojson', data: this.data() ?? NO_FEATURES });
        const layer: LayerSpecification = {
          id,
          type: 'heatmap',
          source: id,
          paint: {
            'heatmap-radius': this.radius(),
            'heatmap-opacity': this.opacity(),
            'heatmap-weight': weight ? ['to-number', ['get', weight], 0] : 1,
            'heatmap-color': heatRamp(this.colors()),
          },
        };
        syncLayer(map, resolvePaint(host, layer), this.slot(), this.rank());
      },
      (map) => removeDrawing(map, [drawn], [drawn]),
    );
  }
}

/**
 * One MapLibre layer as you write it in a style, kept on the map through basemap swaps: the way to
 * draw what the ready-made layers do not. Colours may be CSS (`var(--p-red-500)`) and follow the theme.
 *
 * ```html
 * <ox-map-layer [source]="{ type: 'vector', url: tilejson }" [layer]="{ id: 'trees', type: 'circle', 'source-layer': 'trees', paint: { 'circle-color': 'var(--p-green-500)' } }" />
 * ```
 */
@Component({ selector: 'ox-map-layer', template: '', changeDetection: ChangeDetectionStrategy.OnPush, host: { style: 'display: none' } })
export class OxMapLayer {
  /** The layer, as MapLibre's style specification has it; its `source` may be left out when `source` is given. */
  readonly layer = input<(Omit<LayerSpecification, 'source'> & { readonly source?: string }) | null>(null);
  /** The source it draws from; leave it out for one that is already on the map. */
  readonly source = input<SourceSpecification | null>(null);
  /** Its place among what is drawn. */
  readonly slot = input<MapSlot>('markers');
  /** Its place in the slot: lower is further down. */
  readonly rank = input<number>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const theme = injectThemeVersion();
    let drawn: { readonly layer: string; readonly source: string | null } | null = null;
    injectDrawing(
      (map) => {
        theme();
        const layer = this.layer();
        const source = this.source();
        const slot = this.slot();
        const rank = this.rank();
        if (drawn && drawn.layer !== layer?.id) {
          removeDrawing(map, [drawn.layer], drawn.source ? [drawn.source] : []);
          drawn = null;
        }
        if (!layer) return;
        const id = layer.source ?? layer.id;
        if (source) syncSource(map, id, source);
        syncLayer(map, resolvePaint(host, { ...layer, ...(layer.type === 'background' ? {} : { source: id }) } as LayerSpecification), slot, rank);
        drawn = { layer: layer.id, source: source ? id : null };
      },
      (map) => {
        if (drawn) removeDrawing(map, [drawn.layer], drawn.source ? [drawn.source] : []);
      },
    );
  }
}
