import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type FacetGroup, type FacetSelection, facetValues, matchesFacets, toggleFacetValue, visibleFacetValues } from './facet-model';
import { FACETS_TRANSLATION_KEYS, OxFacet, OxFacets } from './facets';

const many = Array.from({ length: 10 }, (_, i) => ({ value: `v${i}`, count: 10 - i }));
const GROUPS: FacetGroup[] = [
  { key: 'color', label: 'Colour', values: [{ value: 'red', count: 3 }, { value: 'blue', label: 'Blue sky', count: 2 }] },
  { key: 'size', label: 'Size', values: many },
];

@Component({
  imports: [OxFacets],
  template: `<ox-facets [groups]="groups" [(selected)]="selected" [limit]="3" [pt]="{ root: { 'data-x': 'y' } }" />`,
})
class Host {
  readonly groups = GROUPS;
  readonly selected = signal<FacetSelection>({});
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('facet model', () => {
  it('counts values, arrays element by element, most frequent first', () => {
    const rows = [{ t: ['a', 'b'] }, { t: ['b'] }, { t: [] }, { t: ['b', ''] }];
    expect(facetValues(rows, (r) => r.t).map((v) => [v.value, v.count])).toEqual([['b', 3], ['a', 1]]);
  });

  it('ORs within a facet and ANDs across facets', () => {
    const value = (row: { c: string; s: string }, key: string) => (key === 'c' ? row.c : row.s);
    expect(matchesFacets({ c: 'red', s: 'L' }, { c: ['red', 'blue'], s: ['L'] }, value)).toBe(true);
    expect(matchesFacets({ c: 'red', s: 'S' }, { c: ['red', 'blue'], s: ['L'] }, value)).toBe(false);
    expect(matchesFacets({ c: 'red', s: 'S' }, { c: [] }, value)).toBe(true);
  });

  it('keeps a ticked value in view beyond the limit', () => {
    const shown = visibleFacetValues(GROUPS[1], { limit: 3, search: '', expanded: false, chosen: ['v8'] });
    expect(shown.values.map((v) => v.value)).toEqual(['v0', 'v1', 'v2', 'v8']);
    expect(shown.hidden).toBe(6);
  });

  it('ticks and unticks one value', () => {
    const on = toggleFacetValue({}, 'a', 'x', true);
    expect(on).toEqual({ a: ['x'] });
    expect(toggleFacetValue(on, 'a', 'x', false)).toEqual({ a: [] });
  });
});

describe('OxFacets', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('lists each group with its checkboxes, labels and counts, and passes pt to the root', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement.querySelector('ox-facets') as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelectorAll('section').length).toBe(2);
    const first = host.querySelectorAll('section')[0];
    expect(first.querySelectorAll('li').length).toBe(2);
    expect(first.querySelector('.ox-facets-label')?.textContent).toBe('red');
    expect(first.querySelectorAll('.ox-facets-label')[1].textContent).toBe('Blue sky');
    expect(first.querySelector('.ox-facets-count')?.textContent).toBe('3');
  });

  it('ticks a value into the selected model, shows a badge and clears the facet', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    (host.querySelector('section input[type="checkbox"]') as HTMLInputElement).click();
    await stable(fixture);
    expect(fixture.componentInstance.selected()).toEqual({ color: ['red'] });
    expect(host.querySelector('.ox-facets-badge')?.textContent).toBe('1');
    const clear = host.querySelector('.ox-facets-clear button') as HTMLButtonElement;
    expect(clear.textContent).toContain('Clear');
    clear.click();
    await stable(fixture);
    expect(fixture.componentInstance.selected()).toEqual({ color: [] });
    expect(host.querySelector('.ox-facets-badge')).toBeNull();
  });

  it('shows the first values, then all of them with Show more, and a search field for a long group', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const size = host.querySelectorAll('section')[1];
    expect(size.querySelectorAll('li').length).toBe(3);
    const more = size.querySelector('.ox-facets-more button') as HTMLButtonElement;
    expect(more.textContent).toContain('Show 7 more');
    expect(size.querySelector('input[type="search"]')).not.toBeNull();
    expect(host.querySelectorAll('section')[0].querySelector('input[type="search"]')).toBeNull();
    more.click();
    await stable(fixture);
    expect(size.querySelectorAll('li').length).toBe(10);
    expect(size.querySelector('.ox-facets-more button')?.textContent).toContain('Show fewer');
  });

  it('filters a group by the search text and says when nothing matches', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const size = (fixture.nativeElement as HTMLElement).querySelectorAll('section')[1];
    const search = size.querySelector('input[type="search"]') as HTMLInputElement;
    expect(search.getAttribute('aria-label')).toBe('Search Size');
    search.value = 'v9';
    search.dispatchEvent(new Event('input'));
    await stable(fixture);
    expect(size.querySelectorAll('li').length).toBe(1);
    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    await stable(fixture);
    expect(size.querySelector('.ox-facets-none')?.textContent).toBe('No matching values');
  });

  it('folds a group with its heading button', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const first = (fixture.nativeElement as HTMLElement).querySelectorAll('section')[0];
    const toggle = first.querySelector('.ox-facets-toggle') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    await stable(fixture);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(first.querySelector('ul')).toBeNull();
  });

  it('takes its texts from the translation', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const config = TestBed.inject(Optimus);
    config.setTranslation({ [FACETS_TRANSLATION_KEYS.showMore]: 'Toon {count} meer' } as never);
    await stable(fixture);
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-facets-more button')?.textContent).toContain('Toon 7 meer');
  });
});

@Component({
  imports: [OxFacets, OxFacet],
  template: `
    <ox-facets [groups]="groups" showMoreLabel="All {total}" [limit]="1" (onClear)="cleared = $event">
      <ng-template oxFacet="range" let-facet><em>{{ facet.label }} slider</em></ng-template>
      <ng-template oxFacet="stock" let-facet><b>{{ facet.label }}</b></ng-template>
    </ox-facets>
  `,
})
class OwnBodies {
  cleared = '';
  readonly groups: readonly FacetGroup[] = [
    { key: 'price', kind: 'range', label: 'Price', active: true },
    { key: 'stock', label: 'In stock', heading: false },
    { key: 'color', label: 'Colour', values: [{ value: 'red', count: 0 }, { value: 'blue', count: 2 }] },
  ];
}

describe('OxFacets with bodies of your own', () => {
  it('draws a facet by its kind or key, keeps heading and Clear, and drops the heading when asked', () => {
    const fixture = TestBed.createComponent(OwnBodies);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('em')?.textContent).toBe('Price slider');
    expect(host.querySelectorAll('h3')).toHaveLength(2);
    expect(host.querySelector('b')?.closest('section')).toBeNull();
    host.querySelector<HTMLButtonElement>('.ox-facets-clear button')?.click();
    expect(fixture.componentInstance.cleared).toBe('price');
  });

  it('dims a value that matches nothing, and can name the total', () => {
    const fixture = TestBed.createComponent(OwnBodies);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('li')?.classList).toContain('ox-facets-item-empty');
    expect(host.querySelector('.ox-facets-more')?.textContent).toContain('All 2');
  });
});
