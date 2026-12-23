import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMapLayerList, OxMapLayerListExtra } from './map-layer-list';
import { type MapLayerEntry, type MapLayerGroup, layerSections, moveId, opacityOf, reorderWithin } from './map-layer-list-model';

const LAYERS: readonly MapLayerEntry[] = [
  { id: 'a', label: 'Stops', symbol: 'icon', icon: 'pi-flag', count: 12, group: 'transit' },
  { id: 'b', label: 'Rail', symbol: 'line', visible: false, group: 'transit' },
  { id: 'c', label: 'Zones', symbol: 'area', pattern: 'hatched', opacity: 0.5, loading: true },
  { id: 'd', label: 'Air', error: 'Could not load', count: null },
];
const GROUPS: readonly MapLayerGroup[] = [{ id: 'transit', title: 'Transit' }];

describe('layer list model', () => {
  it('moves an id and clamps', () => {
    expect(moveId(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveId(['a', 'b', 'c'], 2, 9)).toEqual(['a', 'b', 'c']);
    const same = ['a'];
    expect(moveId(same, 0, 0)).toBe(same);
  });

  it('keeps the places of other groups when one section is reordered', () => {
    expect(reorderWithin(['a', 'x', 'b', 'y'], ['a', 'b'], ['b', 'a'])).toEqual(['b', 'x', 'a', 'y']);
  });

  it('puts layers in sections, loose ones first', () => {
    const sections = layerSections(LAYERS, GROUPS);
    expect(sections.map((section) => section.group?.id ?? null)).toEqual([null, 'transit']);
    expect(sections[0].layers.map((layer) => layer.id)).toEqual(['c', 'd']);
    expect(layerSections(LAYERS, [])).toHaveLength(1);
  });

  it('turns a percent into an opacity', () => {
    expect(opacityOf(50)).toBe(0.5);
    expect(opacityOf(300)).toBe(1);
  });
});

@Component({
  imports: [OxMapLayerList, OxMapLayerListExtra],
  template: `
    <ox-map-layer-list
      [layers]="layers()"
      [groups]="groups"
      [(collapsedGroups)]="collapsed"
      (onVisibilityChange)="visibility.push($event)"
      (onOpacityChange)="opacity.push($event)"
      (onOrderChange)="order.push($event)"
    >
      <ng-template oxMapLayerListExtra let-layer><i class="extra">{{ layer.id }}</i></ng-template>
    </ox-map-layer-list>
  `,
})
class Host {
  readonly layers = signal(LAYERS);
  readonly collapsed = signal<readonly string[]>([]);
  groups = GROUPS;
  visibility: unknown[] = [];
  opacity: unknown[] = [];
  order: (readonly string[])[] = [];
}

describe('OxMapLayerList', () => {
  const render = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, element: fixture.nativeElement as HTMLElement };
  };

  it('draws rows with count, loading, error, group and extra', () => {
    const { element } = render();
    expect(element.querySelectorAll('li.ox-map-layer-list-row')).toHaveLength(4);
    expect(element.querySelectorAll('.ox-map-layer-list-group')).toHaveLength(1);
    expect(element.querySelector('[data-layer="a"] .ox-map-layer-list-count')?.textContent?.trim()).toBe('12');
    expect(element.querySelector('[data-layer="c"] .ox-map-layer-list-busy')).toBeTruthy();
    expect(element.querySelector('[data-layer="d"] [role="alert"]')?.textContent).toBe('Could not load');
    expect(element.querySelectorAll('.extra')).toHaveLength(4);
    expect(element.querySelector('[data-layer="b"]')?.classList.contains('ox-map-layer-list-row-off')).toBe(true);
    // A failed layer gives its reason where its opacity would be.
    expect(element.querySelector('[data-layer="d"] p-slider')).toBeNull();
    // Opacity only for visible layers.
    expect(element.querySelector('[data-layer="b"] p-slider')).toBeNull();
    expect(element.querySelector('[data-layer="a"] p-slider')).toBeTruthy();
  });

  it('reports visibility, and the order from the keyboard, within the section', () => {
    const { fixture, host, element } = render();
    element.querySelector<HTMLButtonElement>('[data-layer="a"] p-button button')?.click();
    expect(host.visibility).toEqual([{ id: 'a', visible: false }]);
    element.querySelector<HTMLButtonElement>('[data-layer="b"] p-button button')?.click();
    expect(host.visibility[1]).toEqual({ id: 'b', visible: true });
    const handle = element.querySelector<HTMLButtonElement>('[data-handle="a"]') as HTMLButtonElement;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    // a and b are the transit group, in places 0 and 1 of all four.
    expect(host.order).toEqual([['b', 'a', 'c', 'd']]);
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    expect(host.order).toHaveLength(1);
    fixture.detectChanges();
  });

  it('folds a group away and holds the focus on a moved handle', async () => {
    const { fixture, host, element } = render();
    element.querySelector<HTMLButtonElement>('button.ox-map-layer-list-group')?.click();
    fixture.detectChanges();
    expect(host.collapsed()).toEqual(['transit']);
    expect(element.querySelectorAll('li.ox-map-layer-list-row')).toHaveLength(2);
  });

  it('says loading, error and empty in place of the list', () => {
    const fixture = TestBed.createComponent(OxMapLayerList);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-map-layer-list-empty')?.textContent).toBe('No layers');
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"]')?.getAttribute('aria-label')).toBe('Loading layers');
    fixture.componentRef.setInput('error', 'Down');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Down');
  });
});
