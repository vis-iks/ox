import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxMapLegend, OxMapLegendEntry, OxMapLegendSwatch } from './map-legend';
import { type MapLegendEntry, type MapLegendGroup, entryName, gradientOf, legendGroups, scaleTicks, toggleId } from './map-legend-model';

const GROUPS: readonly MapLegendGroup[] = [
  {
    id: 'layers',
    title: 'Layers',
    entries: [
      { id: 'stops', label: 'Stops', symbol: 'icon', icon: 'pi-home', color: 'rgb(0, 128, 0)', switchable: true },
      { id: 'ferry', label: 'Ferry', symbol: 'dashed', switchable: true },
      { id: 'zone', label: 'Zone', symbol: 'area', pattern: 'hatched' },
    ],
  },
  {
    id: 'values',
    title: 'Values',
    entries: [
      { kind: 'scale', id: 'time', label: 'Travel time', mode: 'steps', colors: ['red', 'orange', 'green'], labels: ['5', '15', '30'] },
      { kind: 'scale', id: 'heat', label: 'Density', colors: ['blue', 'red'], labels: ['low', 'high'] },
      { kind: 'sizes', id: 'size', label: 'Visitors', sizes: [{ size: 8, label: '10' }, { size: 16, label: '1000' }] },
    ],
  },
];

describe('legend model', () => {
  it('toggles an id in a list', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('puts the labels of a scale where they belong', () => {
    expect(scaleTicks({ mode: 'gradient', colors: ['a', 'b'], labels: ['low', 'high'] }).map((tick) => tick.at)).toEqual([0, 1]);
    expect(scaleTicks({ mode: 'steps', colors: ['a', 'b'], labels: ['1', '2'] }).map((tick) => tick.at)).toEqual([0.25, 0.75]);
    expect(gradientOf(['red', 'blue'])).toBe('linear-gradient(to right, red, blue)');
  });

  it('names an entry for a screen reader', () => {
    const scale = GROUPS[1].entries[1] as MapLegendEntry;
    expect(entryName(scale, '{from} to {to}')).toBe('Density: low to high');
    expect(entryName(GROUPS[0].entries[0], '')).toBe('Stops');
    expect(legendGroups([], [GROUPS[0].entries[0]])[0].title).toBeUndefined();
  });
});

@Component({
  imports: [OxMapLegend],
  template: `<ox-map-legend [title]="title" collapsible [groups]="groups" [(hidden)]="hidden" [(collapsedGroups)]="collapsed" (onToggle)="toggled = $event" />`,
})
class Host {
  title = 'Legend';
  groups = GROUPS;
  readonly hidden = signal<readonly string[]>([]);
  readonly collapsed = signal<readonly string[]>([]);
  toggled: { id: string; hidden: boolean } | null = null;
}

@Component({
  imports: [OxMapLegend, OxMapLegendEntry, OxMapLegendSwatch],
  template: `
    <ox-map-legend [entries]="entries" bare>
      <ng-template oxMapLegendEntry let-entry><b class="own">{{ entry.label }}</b></ng-template>
    </ox-map-legend>
    <ox-map-legend-swatch symbol="dotted" color="red" class="alone">{{ name }}</ox-map-legend-swatch>
  `,
})
class Templates {
  name = 'Dotted';
  entries: readonly MapLegendEntry[] = [{ id: 'a', label: 'Alpha', symbol: 'disc' }];
}

describe('OxMapLegend', () => {
  beforeEach(() => TestBed.resetTestingModule());
  const render = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, element: fixture.nativeElement as HTMLElement };
  };

  it('draws symbols, a step scale, a gradient and sizes, each with its name', () => {
    const { element } = render();
    expect(element.querySelector('ox-map-legend')?.getAttribute('aria-label')).toBe('Legend');
    expect(element.querySelectorAll('.ox-map-legend-group')).toHaveLength(2);
    expect(element.querySelectorAll('ox-map-legend-swatch')).toHaveLength(3);
    expect(element.querySelectorAll('.ox-map-legend-step')).toHaveLength(3);
    expect(element.querySelectorAll('.ox-map-legend-bar')[1].getAttribute('style')).toContain('linear-gradient');
    expect([...element.querySelectorAll('.ox-map-legend-tick')].map((tick) => tick.textContent)).toEqual(['5', '15', '30', 'low', 'high']);
    expect(element.querySelectorAll('.ox-map-legend-circle')).toHaveLength(2);
    expect(element.querySelector('[aria-label="Density: low to high"]')?.getAttribute('role')).toBe('img');
    // The icon of the registry is drawn inside the disc.
    expect(element.querySelector('.ox-map-legend-swatch-disc path')).toBeTruthy();
    expect(element.querySelector('line[stroke-dasharray="5 3"]')).toBeTruthy();
  });

  it('switches a switchable entry off and on, two-way, and says so', () => {
    const { fixture, host, element } = render();
    const stops = element.querySelector<HTMLButtonElement>('button[aria-label="Stops"]') as HTMLButtonElement;
    expect(stops.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('div.ox-map-legend-entry')).toBeTruthy();
    stops.click();
    fixture.detectChanges();
    expect(host.hidden()).toEqual(['stops']);
    expect(host.toggled).toEqual({ id: 'stops', hidden: true });
    expect(stops.getAttribute('aria-pressed')).toBe('false');
    expect(stops.classList.contains('ox-map-legend-entry-hidden')).toBe(true);
    stops.click();
    fixture.detectChanges();
    expect(host.hidden()).toEqual([]);
  });

  it('folds a group, and the whole legend, away by their titles', () => {
    const { fixture, host, element } = render();
    const titles = [...element.querySelectorAll<HTMLButtonElement>('.ox-map-legend-group-title')];
    titles[0].click();
    fixture.detectChanges();
    expect(host.collapsed()).toEqual(['layers']);
    expect(titles[0].getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelectorAll('.ox-map-legend-entries')).toHaveLength(1);
    element.querySelector<HTMLButtonElement>('.ox-map-legend-title')?.click();
    fixture.detectChanges();
    expect(element.querySelector('.ox-map-legend-group')).toBeNull();
  });

  it('takes your own entry and draws a swatch alone', () => {
    const fixture = TestBed.createComponent(Templates);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.own')?.textContent).toBe('Alpha');
    expect(element.querySelector('.ox-map-legend-bare')).toBeTruthy();
    expect(element.querySelector('.alone line[stroke-dasharray="0.5 4"]')).toBeTruthy();
    expect(element.querySelector('.alone')?.textContent?.trim()).toBe('Dotted');
  });

  it('takes its title from the translation, also when it changes', () => {
    const fixture = TestBed.createComponent(OxMapLegend);
    fixture.componentRef.setInput('collapsible', true);
    fixture.componentRef.setInput('entries', [{ id: 'a', label: 'A', symbol: 'disc' }]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.ox-map-legend-title')?.textContent?.trim()).toBe('Legend');
    TestBed.inject(Optimus).setTranslation({ oxMapLegendTitle: 'Legenda' } as never);
    TestBed.tick();
    expect(element.querySelector('.ox-map-legend-title')?.textContent?.trim()).toBe('Legenda');
  });
});
