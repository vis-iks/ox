import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { EMPTY_QUERY, type Query, type QueryField, formatQuery, parseQuery } from 'optimus-ext/query';
import { FILTER_BUILDER_TRANSLATION_KEYS, OxFilterBuilder, filterBuilderOperatorKey } from './filter-builder';
import { BUILDER_OPERATORS } from './filter-builder-draft';

interface Row {
  status: string;
  points: number;
  title: string;
  created: string;
}

const FIELDS: QueryField<Row>[] = [
  { key: 'status', label: 'Status', type: 'enum', options: ['open', 'closed'], value: (r) => r.status },
  { key: 'points', label: 'Points', type: 'number', value: (r) => r.points },
  { key: 'title', label: 'Title', type: 'text', value: (r) => r.title },
  { key: 'created', label: 'Created', type: 'date', value: (r) => r.created },
];

@Component({
  imports: [OxFilterBuilder],
  template: `<ox-filter-builder [fields]="fields" [(query)]="query" [texts]="texts()" [pt]="{ root: { 'data-x': 'y' } }" />`,
})
class Host {
  readonly fields = FIELDS;
  readonly query = signal<Query>(EMPTY_QUERY);
  readonly texts = signal<Record<string, string>>({});
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function button(host: HTMLElement, text: string): HTMLButtonElement {
  const found = [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(text));
  if (!found) throw new Error(`no button "${text}"`);
  return found;
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

describe('OxFilterBuilder', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('starts an empty query with one blank row of the first field, named by its number', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement.querySelector('ox-filter-builder') as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(1);
    expect(host.querySelector('.ox-filter-builder-row')?.getAttribute('aria-label')).toBe('Condition 1');
    expect(host.querySelector('.ox-filter-builder-group')?.getAttribute('aria-label')).toBe('Condition group');
    expect(button(host, 'Apply').disabled).toBe(true);
  });

  it('shows a typed query as rows and Match all / any', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.query.set(parseQuery('status:open OR title:~disk'));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(2);
    await stable(fixture);
    const pressed = [...host.querySelectorAll('p-selectbutton p-togglebutton')].filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed.map((b) => b.textContent?.trim())).toEqual(['Any']);
  });

  it('types a text value, shows Changes not applied, and Apply sets the query', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.query.set(parseQuery('title:~disk'));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-filter-builder-dirty')).toBeNull();
    const input = host.querySelector('input.p-inputtext') as HTMLInputElement;
    expect(input.value).toBe('disk');
    type(input, 'full');
    await stable(fixture);
    expect(host.querySelector('.ox-filter-builder-dirty')?.textContent).toContain('Changes not applied');
    expect(fixture.componentInstance.query()).toEqual(parseQuery('title:~disk'));
    button(host, 'Apply').click();
    await stable(fixture);
    expect(formatQuery(fixture.componentInstance.query())).toBe('title:~full');
    expect(host.querySelector('.ox-filter-builder-dirty')).toBeNull();
  });

  it('adds a condition and a nested group, removes them, and Clear empties the query', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.query.set(parseQuery('status:open'));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    button(host, 'Add condition').click();
    await stable(fixture);
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(2);
    button(host, 'Add group').click();
    await stable(fixture);
    expect(host.querySelectorAll('.ox-filter-builder-nested').length).toBe(1);
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(4);
    (host.querySelector('.ox-filter-builder-nested .ox-filter-builder-remove button') as HTMLButtonElement).click();
    await stable(fixture);
    expect(host.querySelectorAll('.ox-filter-builder-nested').length).toBe(0);
    button(host, 'Clear').click();
    await stable(fixture);
    expect(fixture.componentInstance.query()).toEqual(EMPTY_QUERY);
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(1);
  });

  it('removes a condition with its button', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.query.set(parseQuery('status:open title:~x'));
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(2);
    (host.querySelector('.ox-filter-builder-row .ox-filter-builder-remove button') as HTMLButtonElement).click();
    await stable(fixture);
    expect(host.querySelectorAll('.ox-filter-builder-row').length).toBe(1);
  });

  it('shows two value boxes for between, a number box for a number and a date field for a date', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.query.set(parseQuery('points:1..5 created:2026-10-08'));
    await stable(fixture);
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('.ox-filter-builder-row');
    expect(rows[0].querySelectorAll('.ox-filter-builder-value p-inputnumber').length).toBe(2);
    expect(rows[0].querySelector('.ox-filter-builder-value-two')).not.toBeNull();
    expect(rows[1].querySelector('.ox-filter-builder-value p-datepicker')).not.toBeNull();
  });

  it('uses the translation, and a texts override wins over it', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    TestBed.inject(Optimus).setTranslation({ [FILTER_BUILDER_TRANSLATION_KEYS.addGroup]: 'Groep toevoegen', aria: { [FILTER_BUILDER_TRANSLATION_KEYS.group]: 'Groep' } } as never);
    await stable(fixture);
    expect(button(host, 'Groep toevoegen')).toBeTruthy();
    expect(host.querySelector('.ox-filter-builder-group')?.getAttribute('aria-label')).toBe('Groep');
    fixture.componentInstance.texts.set({ addGroup: 'Nested' });
    await stable(fixture);
    expect(button(host, 'Nested')).toBeTruthy();
  });

  it('has a text for every operator it offers', () => {
    for (const operator of new Set(Object.values(BUILDER_OPERATORS).flat())) {
      expect(FILTER_BUILDER_TRANSLATION_KEYS[filterBuilderOperatorKey(operator)]).toMatch(/^oxFilterBuilderOp/);
    }
  });
});
