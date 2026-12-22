import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxSparkline, SPARKLINE_TRANSLATION_KEYS } from './sparkline';

function render(inputs: Record<string, unknown>): { host: HTMLElement; svg: SVGSVGElement } {
  const fixture = TestBed.createComponent(OxSparkline);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { host, svg: host.querySelector('svg') as SVGSVGElement };
}

describe('OxSparkline', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('speaks a summary of the values in English by default', () => {
    const { svg } = render({ values: [3, 5, 1, 8, 6], label: 'Requests', locale: 'en' });
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Requests: 5 values from 3 to 6, low 1, high 8');
  });

  it('says there is no data when every value is missing', () => {
    const { svg } = render({ values: [null, null], label: 'Requests' });
    expect(svg.getAttribute('aria-label')).toBe('Requests: no data');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [SPARKLINE_TRANSLATION_KEYS.empty]: '{label}: geen gegevens' } } as never);
    const fixture = TestBed.createComponent(OxSparkline);
    fixture.componentRef.setInput('values', []);
    fixture.componentRef.setInput('label', 'Verzoeken');
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg') as SVGSVGElement;
    expect(svg.getAttribute('aria-label')).toBe('Verzoeken: geen gegevens');

    config.setTranslation({ aria: { [SPARKLINE_TRANSLATION_KEYS.empty]: '{label}: nothing yet' } } as never);
    fixture.detectChanges();
    expect(svg.getAttribute('aria-label')).toBe('Verzoeken: nothing yet');
  });

  it('formats the summary with the formatter it is given', () => {
    const { svg } = render({ values: [0.5, 0.25], label: 'Load', formatter: (v: number) => `${v * 100}%` });
    expect(svg.getAttribute('aria-label')).toBe('Load: 2 values from 50% to 25%, low 25%, high 50%');
  });

  it('draws a line, an area under it, or one bar per value', () => {
    expect(render({ values: [1, 2, 3], label: 'x' }).host.querySelectorAll('.ox-sparkline-line')).toHaveLength(1);
    expect(render({ values: [1, 2, 3], label: 'x', kind: 'area' }).host.querySelectorAll('.ox-sparkline-area')).toHaveLength(1);
    const bars = render({ values: [1, 2, 3], label: 'x', kind: 'bar' }).host;
    expect(bars.querySelectorAll('.ox-sparkline-bar')).toHaveLength(3);
    expect(bars.querySelector('.ox-sparkline-line')).toBeNull();
  });

  it('marks the lowest and highest point only when asked', () => {
    expect(render({ values: [1, 4, 2], label: 'x' }).host.querySelectorAll('.ox-sparkline-marker')).toHaveLength(0);
    expect(render({ values: [1, 4, 2], label: 'x', markers: true }).host.querySelectorAll('.ox-sparkline-marker')).toHaveLength(2);
  });

  it('carries its severity as a class on the host', () => {
    const { host } = render({ values: [1, 2], label: 'x', severity: 'danger' });
    expect(host.classList).toContain('ox-sparkline');
    expect(host.classList).toContain('ox-sparkline-danger');
  });

  it('passes attributes through to an element with pt', () => {
    const { svg } = render({ values: [1, 2], label: 'x', pt: { svg: { 'data-test': 'trend' } } });
    expect(svg.getAttribute('data-test')).toBe('trend');
  });
});
