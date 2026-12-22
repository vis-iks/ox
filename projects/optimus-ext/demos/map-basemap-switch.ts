import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { OxMap } from 'optimus-ext/map';
import { OxMapBasemapSwitch, OxMapBasemapThumb, type MapBasemapOption, basemapOf } from 'optimus-ext/map-basemap-switch';

const CAMERA = { center: [4.9, 52.37], zoom: 11 } as const;
const OSM = ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png', 'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png'];

/**
 * Basic
 * Two basemaps make a toggle: a thumbnail of the other one. `value` is two-way, and each option carries the basemap to draw, here a style URL and an array of tile servers.
 */
@Component({
  selector: 'ox-demo-map-basemap-switch-basic',
  imports: [OxMap, OxMapBasemapSwitch],
  template: `
    <ox-map [basemap]="basemap()" [camera]="camera">
      <ox-map-basemap-switch oxCorner="bottom-left" [options]="options" [(value)]="value" />
    </ox-map>
  `,
})
export class MapBasemapSwitchBasicDemo {
  readonly camera = CAMERA;
  readonly options: MapBasemapOption[] = [
    { value: 'streets', label: 'Streets', basemap: 'https://tiles.openfreemap.org/styles/liberty' },
    { value: 'osm', label: 'OpenStreetMap', basemap: { tiles: OSM, attribution: '© OpenStreetMap contributors' } },
  ];
  readonly value = signal<string | null>('streets');
  readonly basemap = computed(() => basemapOf(this.options, this.value()));
}

/**
 * Many basemaps
 * With more than two, a button shows the current one and opens a panel of all. `layout="menu"` makes it a list instead. A tile basemap draws a thumbnail from one of its own tiles; give `thumbnail` to any other.
 */
@Component({
  selector: 'ox-demo-map-basemap-switch-many',
  imports: [Checkbox, FormsModule, OxMap, OxMapBasemapSwitch],
  template: `
    <ox-map [basemap]="basemap()" [camera]="camera">
      <ox-map-basemap-switch oxCorner="top-left" [options]="options" [(value)]="value" [layout]="layout()" />
    </ox-map>
    <p><p-checkbox inputId="as-list" [binary]="true" [ngModel]="layout() === 'menu'" (ngModelChange)="layout.set($event ? 'menu' : 'panel')" />&ngsp;<label for="as-list">as a list</label></p>
  `,
})
export class MapBasemapSwitchManyDemo {
  readonly camera = CAMERA;
  readonly layout = signal<'panel' | 'menu'>('panel');
  readonly options: MapBasemapOption[] = [
    { value: 'streets', label: 'Streets', basemap: 'https://tiles.openfreemap.org/styles/liberty' },
    { value: 'dark', label: 'Dark', basemap: 'https://tiles.openfreemap.org/styles/dark' },
    { value: 'osm', label: 'OpenStreetMap', basemap: OSM },
    { value: 'none', label: 'Blank', basemap: null },
  ];
  readonly value = signal<string | null>('streets');
  readonly basemap = computed(() => basemapOf(this.options, this.value()));
}

/**
 * Template
 * `oxMapBasemapThumb` draws the picture of each basemap, in the toggle, the opener and the panel; the button around it keeps its name and focus.
 */
@Component({
  selector: 'ox-demo-map-basemap-switch-template',
  imports: [OxMap, OxMapBasemapSwitch, OxMapBasemapThumb],
  template: `
    <ox-map [basemap]="basemap()" [camera]="camera">
      <ox-map-basemap-switch oxCorner="bottom-left" [options]="options" [(value)]="value">
        <ng-template oxMapBasemapThumb let-view>
          <span class="swatch" [style.background]="view.option.value === 'dark' ? '#222' : '#eed'" [style.height.rem]="2.5" [style.width.%]="100"></span>
        </ng-template>
      </ox-map-basemap-switch>
    </ox-map>
  `,
})
export class MapBasemapSwitchTemplateDemo {
  readonly camera = CAMERA;
  readonly options: MapBasemapOption[] = [
    { value: 'streets', label: 'Day', basemap: 'https://tiles.openfreemap.org/styles/liberty' },
    { value: 'dark', label: 'Night', basemap: 'https://tiles.openfreemap.org/styles/dark' },
  ];
  readonly value = signal<string | null>('streets');
  readonly basemap = computed(() => basemapOf(this.options, this.value()));
}
