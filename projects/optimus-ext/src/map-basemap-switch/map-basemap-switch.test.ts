import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMapBasemapSwitch, OxMapBasemapThumb } from './map-basemap-switch';
import { type MapBasemapOption, basemapOf, nextOption, resolveLayout, tileThumbnail } from './map-basemap-switch-model';

const TILES = 'https://tiles.example.test/{z}/{x}/{y}.png';
const OPTIONS: MapBasemapOption[] = [
  { value: 'streets', label: 'Streets', basemap: 'https://tiles.example.test/styles/liberty' },
  { value: 'aerial', label: 'Aerial', basemap: { tiles: [TILES, 'https://b.example.test/{z}/{x}/{y}.png'], attribution: 'Example' } },
  { value: 'topo', label: 'Topo', basemap: ['https://c.example.test/{z}/{x}/{y}.png'], thumbnail: 'https://thumbs.example.test/topo.png' },
];

describe('basemap switch model', () => {
  it('chooses how to offer the options', () => {
    expect([0, 1, 2, 3].map((n) => resolveLayout('auto', n))).toEqual(['none', 'none', 'toggle', 'panel']);
    expect(resolveLayout('toggle', 5)).toBe('toggle');
    expect(resolveLayout('menu', 1)).toBe('none');
  });

  it('goes back to the basemap used before, else the first other one', () => {
    expect(nextOption(OPTIONS, 'topo', 'aerial')?.value).toBe('aerial');
    expect(nextOption(OPTIONS, 'topo', null)?.value).toBe('streets');
    expect(nextOption(OPTIONS, 'streets', 'streets')?.value).toBe('aerial');
    expect(nextOption(OPTIONS, null, null)?.value).toBe('streets');
    expect(nextOption([OPTIONS[0]], 'streets', null)).toBeNull();
  });

  it('finds the basemap of a value', () => {
    expect(basemapOf(OPTIONS, 'streets')).toBe('https://tiles.example.test/styles/liberty');
    expect(basemapOf(OPTIONS, 'nope')).toBeNull();
    expect(basemapOf(OPTIONS, null)).toBeNull();
  });

  it('draws a thumbnail from a tile of the basemap, never from a style', () => {
    expect(tileThumbnail(TILES, [4.9, 52.37], 3)).toBe('https://tiles.example.test/3/4/2.png');
    expect(tileThumbnail([TILES], [4.9, 52.37], 3)).toBe('https://tiles.example.test/3/4/2.png');
    expect(tileThumbnail({ tiles: TILES, scheme: 'tms' }, [4.9, 52.37], 3)).toBe('https://tiles.example.test/3/4/5.png');
    expect(tileThumbnail('https://a.example.test/{s}/{z}/{x}/{y}.png', [0, 0], 1)).toBe('https://a.example.test/a/1/1/1.png');
    expect(tileThumbnail('https://tiles.example.test/styles/liberty')).toBeNull();
    expect(tileThumbnail({ version: 8, sources: {}, layers: [] })).toBeNull();
    expect(tileThumbnail('https://x.test/{quadkey}')).toBeNull();
    expect(tileThumbnail(null)).toBeNull();
  });
});

@Component({
  imports: [OxMapBasemapSwitch, OxMapBasemapThumb],
  template: `
    <ox-map-basemap-switch [options]="options()" [(value)]="value" [layout]="layout()" (onChange)="chosen.push($event.value)">
      @if (own()) {
        <ng-template oxMapBasemapThumb let-view><b class="own-thumb">{{ view.option.value }}</b></ng-template>
      }
    </ox-map-basemap-switch>
  `,
})
class Host {
  readonly options = signal<readonly MapBasemapOption[]>(OPTIONS.slice(0, 2));
  readonly value = signal<string | null>('streets');
  readonly layout = signal<'auto' | 'toggle' | 'menu' | 'panel'>('auto');
  readonly own = signal(false);
  readonly chosen: string[] = [];
}

describe('map basemap switch', () => {
  const start = () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, root, button: () => root.querySelector<HTMLButtonElement>('button') };
  };

  it('offers the other basemap of two, named, and swaps back and forth', async () => {
    const { host, root, button } = start();
    await vi.waitFor(() => expect(button()).toBeTruthy());
    expect(button()?.textContent?.trim()).toBe('Aerial');
    expect(button()?.getAttribute('aria-label')).toBe('Basemap: switch to Aerial');
    button()?.click();
    await vi.waitFor(() => expect(host.value()).toBe('aerial'));
    expect(host.chosen).toEqual(['aerial']);
    await vi.waitFor(() => expect(button()?.textContent?.trim()).toBe('Streets'));
    // A tile basemap has a picture of its own.
    host.value.set('streets');
    await vi.waitFor(() => expect(root.querySelector<HTMLElement>('.ox-map-basemap-switch-thumb')?.style.backgroundImage).toContain('tiles.example.test'));
  });

  it('shows nothing for one basemap', async () => {
    const { host, root } = start();
    host.options.set(OPTIONS.slice(0, 1));
    await vi.waitFor(() => expect(root.querySelector('button')).toBeNull());
  });

  it('opens a panel of all, marks the current one and chooses', async () => {
    const { host, button } = start();
    host.options.set(OPTIONS);
    await vi.waitFor(() => expect(button()?.getAttribute('aria-label')).toBe('Basemap: Streets'));
    button()?.click();
    await vi.waitFor(() => expect(document.querySelectorAll('.ox-map-basemap-switch-option')).toHaveLength(3));
    const pressed = [...document.querySelectorAll('.ox-map-basemap-switch-option')].map((o) => o.getAttribute('aria-pressed'));
    expect(pressed).toEqual(['true', 'false', 'false']);
    expect(document.querySelector('.ox-map-basemap-switch-panel-panel')).toBeTruthy();
    document.querySelectorAll<HTMLButtonElement>('.ox-map-basemap-switch-option')[2].click();
    await vi.waitFor(() => expect(host.value()).toBe('topo'));
    expect(host.chosen).toEqual(['topo']);
    // The thumbnail it was given wins.
    await vi.waitFor(() => expect(button()?.querySelector<HTMLElement>('.ox-map-basemap-switch-thumb')?.style.backgroundImage).toContain('thumbs.example.test'));
  });

  it('lists the basemaps in the menu layout, and draws the thumbnails the page gives', async () => {
    const { host, button } = start();
    host.options.set(OPTIONS);
    host.layout.set('menu');
    host.own.set(true);
    await vi.waitFor(() => expect(button()?.querySelector('.own-thumb')?.textContent).toBe('streets'));
    button()?.click();
    await vi.waitFor(() => expect(document.querySelector('.ox-map-basemap-switch-panel-menu')).toBeTruthy());
  });
});
