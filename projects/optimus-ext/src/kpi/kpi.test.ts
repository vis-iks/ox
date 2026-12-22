import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxKpi } from './kpi';

function render(inputs: Record<string, unknown>) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxKpi);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxKpi', () => {
  it('shows the label, the value and the unit', () => {
    const { host } = render({ label: 'Latency', value: '42', unit: 'ms' });
    expect(host.classList).toContain('ox-kpi');
    expect(host.querySelector('.ox-kpi-label')?.textContent).toBe('Latency');
    expect(host.querySelector('.ox-kpi-number')?.textContent).toBe('42');
    expect(host.querySelector('.ox-kpi-unit')?.textContent).toBe('ms');
  });

  it('colours the change by tone, with an arrow and a spoken direction', () => {
    const good = render({ label: 'Revenue', value: '10', delta: { text: '+4.2%', direction: 'up', tone: 'good' } }).host;
    expect(good.querySelector('.ox-kpi-delta')?.classList).toContain('ox-kpi-delta-good');
    expect(good.querySelector('.ox-kpi-delta .pi')?.classList).toContain('pi-arrow-up-right');
    expect(good.querySelector('.ox-kpi-sr-only')?.textContent).toBe('Up');
    expect(good.querySelector('.ox-kpi-delta')?.textContent).toContain('+4.2%');
    expect(good.querySelector('.ox-kpi-delta-line')?.textContent).toContain('vs previous period');
    const bad = render({ value: '1', delta: { text: '-3%', direction: 'down', tone: 'bad' }, comparison: 'vs last week' }).host;
    expect(bad.querySelector('.ox-kpi-delta')?.classList).toContain('ox-kpi-delta-bad');
    expect(bad.querySelector('.ox-kpi-delta-line')?.textContent).toContain('vs last week');
  });

  it('shows a note, or says there is nothing to compare, when there is no change', () => {
    expect(render({ value: '1', note: 'of which overdue 2' }).host.querySelector('.ox-kpi-muted')?.textContent).toBe('of which overdue 2');
    expect(render({ value: '1', noPrevious: true }).host.querySelector('.ox-kpi-muted')?.textContent).toBe('No earlier value to compare');
    expect(render({ value: '1' }).host.querySelector('.ox-kpi-muted')).toBeNull();
  });

  it('draws a trend with ox-sparkline and a target line', () => {
    const { host } = render({ label: 'CPU', value: '1', trend: [1, 3, 2], target: '5', progress: '20%' });
    expect(host.querySelector('ox-sparkline')).not.toBeNull();
    expect(host.querySelector('.ox-kpi-target')?.textContent).toBe('Target 5 · 20% reached');
  });

  it('marks a stale card with its reason', () => {
    const { host } = render({ value: '1', stale: 'The feed is late' });
    expect(host.classList).toContain('ox-kpi-stale');
    expect(host.querySelector('p-tag')?.textContent).toContain('Stale');
    expect(host.querySelector('.ox-kpi-reason')?.textContent).toBe('The feed is late');
    expect(render({ value: '1' }).host.querySelector('p-tag')).toBeNull();
  });

  it('shows a skeleton while loading and an alert on an error, instead of the value', () => {
    const loading = render({ value: '1', loading: true }).host;
    expect(loading.querySelector('[role="status"]')?.getAttribute('aria-label')).toBe('Loading…');
    expect(loading.querySelector('p-skeleton')).not.toBeNull();
    expect(loading.querySelector('.ox-kpi-number')).toBeNull();
    const error = render({ value: '1', error: 'Could not load' }).host;
    expect(error.querySelector('[role="alert"]')?.textContent).toContain('Could not load');
  });

  it("takes its texts from Optimus's translation", () => {
    TestBed.resetTestingModule();
    TestBed.inject(Optimus).setTranslation({ oxKpiStale: 'Verouderd' } as never);
    const fixture = TestBed.createComponent(OxKpi);
    fixture.componentRef.setInput('stale', 'x');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('p-tag')?.textContent).toContain('Verouderd');
  });

  it('passes attributes through to an element with pt', () => {
    expect(render({ value: '1', pt: { number: { 'data-test': 'n' } } }).host.querySelector('.ox-kpi-number')?.getAttribute('data-test')).toBe('n');
  });
});
