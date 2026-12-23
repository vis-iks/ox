import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, NgZone, ViewEncapsulation, booleanAttribute, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import type { MapMouseEvent } from 'maplibre-gl';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import {
  type MapSlot,
  OX_MAP,
  drawingId,
  injectDrawing,
  injectThemeVersion,
  installMarkerImages,
  labelLook,
  markerImageId,
  markerLabel,
  registerMarkerGlyph,
  removeDrawing,
  resolveCssColor,
  syncLayer,
  syncSource,
} from 'optimus-ext/maplibre';
import { TRANSIT_GLYPHS, TRANSIT_MODES, injectTransitTexts, transitColor, transitInk } from 'optimus-ext/transit-line';
import { map as mapTo } from 'rxjs';
import { type PlacedVehicle, VEHICLES_SLOT, type Vehicle, placeVehicles, vehicleFeatures, vehicleLayerIds, vehicleLayers } from './map-vehicles-model';
import { MapVehiclesStyle } from './map-vehicles-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapVehiclesPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
}

/** The texts, all read aloud and so under `translation.aria`: `label` (the list's name) and `item` (`{line}`, `{stop}`). */
export const MAP_VEHICLES_TRANSLATION_KEYS = { label: 'oxMapVehiclesLabel', item: 'oxMapVehiclesItem' } as const;
type TextKey = keyof typeof MAP_VEHICLES_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { label: 'Vehicles on the map', item: '{line}, next stop {stop}' };

const MAP_VEHICLES_INSTANCE = new InjectionToken<OxMapVehicles>('MAP_VEHICLES_INSTANCE');

/** How often the vehicles move, and how often for someone who asked for less motion. */
const TICK_MS = 100;
const CALM_TICK_MS = 2000;

interface ListedVehicle {
  readonly id: string;
  readonly text: string;
}

/**
 * Trains, trams and buses that move on the map. You give each vehicle its hops from stop to stop with the
 * expected times and the way in between; it is then drawn where it is at this moment, so it runs smoothly
 * between two answers of a live feed. One that only has the timetable's times (`live: false`) is faint.
 * `vehicleOfTrip` makes a vehicle of a whole trip, and `vehicleAt` says where one is without a map. The same
 * vehicles are in the page as a list for the keyboard and screen readers.
 *
 * ```html
 * <ox-map-vehicles [vehicles]="vehicles" [(selectedId)]="followed" />
 * ```
 */
@Component({
  selector: 'ox-map-vehicles',
  imports: [Bind],
  template: `
    @if (listed().length) {
      <ul [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="ariaLabel() ?? texts().label">
        @for (item of listed(); track item.id) {
          <li>
            <button type="button" [class]="cx('item')" [pBind]="ptm('item')" [attr.aria-pressed]="item.id === selectedId()" (click)="pick(item.id)">{{ item.text }}</button>
          </li>
        }
      </ul>
    }
  `,
  providers: [MapVehiclesStyle, { provide: MAP_VEHICLES_INSTANCE, useExisting: OxMapVehicles }, { provide: PARENT_INSTANCE, useExisting: OxMapVehicles }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapVehicles extends BaseComponent<MapVehiclesPassThrough> {
  componentName = 'OxMapVehicles';
  $pcOxMapVehicles: OxMapVehicles | undefined = inject(MAP_VEHICLES_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapVehiclesStyle);

  /** The id of the vehicles' source on the MapLibre map; its layers are `<id>-ring`, `-arrows` and `-points`. */
  readonly layerId = input(drawingId('vehicles'));
  /** The vehicles with their hops. */
  readonly vehicles = input<readonly Vehicle[]>([]);
  /** The moment shown, in milliseconds: for a replay, or a clock of your own. The present without it. */
  readonly now = input<number | null>(null);
  /** The names of the lines under the vehicles; they need a basemap with `glyphs`. */
  readonly labels = input(true, { transform: booleanAttribute });
  /** The selected vehicle's id, drawn with a ring; two-way. */
  readonly selectedId = model<string | null>(null);
  /** The most vehicles the page lists for the keyboard and screen readers; `0` leaves the list out. */
  readonly listLimit = input(100);
  /** The accessible name of the list (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** Its place among what is drawn. */
  readonly slot = input<MapSlot>(VEHICLES_SLOT);
  /** Its place in the slot: lower is further down. */
  readonly rank = input(200);

  /** A vehicle was picked, on the map or in the list, with where it is now. */
  readonly onSelect = output<PlacedVehicle>();

  private readonly ref = inject(OX_MAP);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly words = injectTransitTexts();
  protected readonly texts = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly clock = signal(Date.now());
  private readonly placed = computed(() => placeVehicles(this.vehicles(), this.now() ?? this.clock()));
  /** Changes only when a text does, so the list is left alone while the vehicles move. */
  protected readonly listed = computed<readonly ListedVehicle[]>(
    () =>
      this.placed()
        .slice(0, Math.max(0, this.listLimit()))
        .map(({ vehicle, at }) => ({
          id: vehicle.id,
          text: fillText(this.texts().item, { line: [this.words()[vehicle.mode], vehicle.line].filter(Boolean).join(' '), stop: at.next }),
        })),
    { equal: (a, b) => a.length === b.length && a.every((item, i) => item.id === b[i].id && item.text === b[i].text) },
  );
  private readonly theme = injectThemeVersion();

  constructor() {
    super();
    for (const mode of TRANSIT_MODES) registerMarkerGlyph(`ox-transit-${mode}`, TRANSIT_GLYPHS[mode]);

    const zone = inject(NgZone);
    effect((onCleanup) => {
      if (this.now() !== null || !this.vehicles().length || typeof window === 'undefined') return;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      untracked(() => this.clock.set(Date.now()));
      const timer = zone.runOutsideAngular(() => setInterval(() => document.hidden || this.clock.set(Date.now()), calm ? CALM_TICK_MS : TICK_MS));
      onCleanup(() => clearInterval(timer));
    });

    let drawn = '';
    injectDrawing(
      (map) => {
        this.theme();
        const id = this.layerId();
        const lettered = this.labels() && !!map.getStyle()?.glyphs;
        const slot = this.slot();
        const rank = this.rank();
        drawn = id;
        installMarkerImages(map);
        syncSource(map, id, { type: 'geojson', data: untracked(() => this.features()) });
        // The names overlap as the discs do: a name that had to give way would take its vehicle with it.
        const label = lettered ? markerLabel(labelLook(this.element, map), true) : null;
        const layers = vehicleLayers(id, { ring: this.resolve('var(--p-oxmapvehicles-ring-color, var(--p-primary-color))'), selected: this.selectedId(), label });
        layers.forEach((layer, i) => syncLayer(map, layer, slot, rank + i / 100));
      },
      (map) => removeDrawing(map, vehicleLayerIds(drawn), [drawn]),
    );

    // Moving them is only new data: the layers stay as they are.
    effect(() => {
      const map = this.ref.map();
      const data = this.features();
      const id = this.layerId();
      if (map?.getSource(id)) syncSource(map, id, { type: 'geojson', data });
    });

    effect((onCleanup) => {
      const map = this.ref.map();
      const layer = `${this.layerId()}-points`;
      if (!map) return;
      const hit = (event: MapMouseEvent): string | null =>
        map.getLayer(layer) ? ((map.queryRenderedFeatures(event.point, { layers: [layer] })[0]?.properties['id'] as string | undefined) ?? null) : null;
      const click = (event: MapMouseEvent): void => {
        const id = hit(event);
        if (id !== null) this.pick(id);
      };
      let over = false;
      const move = (event: MapMouseEvent): void => {
        const now = hit(event) !== null;
        if (now === over) return;
        over = now;
        map.getCanvas().style.cursor = over ? 'pointer' : '';
      };
      map.on('click', click);
      map.on('mousemove', move);
      onCleanup(() => {
        map.off('click', click);
        map.off('mousemove', move);
        if (over) map.getCanvas().style.cursor = '';
      });
    });
  }

  /** The disc and the arrow of a vehicle. Colours repeat, and resolving one asks the browser, so each look is made once per theme. */
  private readonly images = computed(() => {
    this.theme();
    const made = new Map<string, { readonly disc: string; readonly arrow: string }>();
    return (vehicle: Vehicle) => {
      const key = `${vehicle.mode}|${vehicle.color ?? ''}|${vehicle.textColor ?? ''}`;
      let images = made.get(key);
      if (!images) {
        const own = vehicle.color ? transitColor(vehicle.color) : null;
        const fill = this.resolve(own ?? `var(--p-oxmapvehicles-${vehicle.mode}-background, var(--p-primary-color))`);
        const ink = this.resolve(own ? (vehicle.textColor ? transitColor(vehicle.textColor) : transitInk(own)) : `var(--p-oxmapvehicles-${vehicle.mode}-color, #ffffff)`);
        const look = { text: '', fill, stroke: this.resolve('#ffffff'), ink, halo: false } as const;
        images = { disc: markerImageId({ ...look, shape: 'disc', icon: `ox-transit-${vehicle.mode}` }), arrow: markerImageId({ ...look, shape: 'arrow', icon: '' }) };
        made.set(key, images);
      }
      return images;
    };
  });
  private readonly features = computed(() => vehicleFeatures(this.placed(), this.images()));

  private resolve(css: string): string {
    return resolveCssColor(this.element, css);
  }

  /** Selects a vehicle and says so. */
  protected pick(id: string): void {
    const placed = this.placed().find(({ vehicle }) => vehicle.id === id);
    if (!placed) return;
    this.selectedId.set(id);
    this.onSelect.emit(placed);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_VEHICLES_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label', 'item']);
  }
}
