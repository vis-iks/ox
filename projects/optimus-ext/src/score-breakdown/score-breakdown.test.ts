import { TestBed } from '@angular/core/testing';
import { OxScoreBreakdown } from './score-breakdown';

function render(inputs: Record<string, unknown>): HTMLElement {
  const fixture = TestBed.createComponent(OxScoreBreakdown);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const categories = [
  { label: 'Staff', value: 9.2 },
  { label: 'Location', value: 8.4 },
  { label: 'Cleanliness', value: 9.2 },
];

describe('OxScoreBreakdown', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows the score, the verdict and the caption the caller gives', () => {
    const host = render({ score: 8.7, scoreLabel: 'Fabulous', caption: '12 reviews', locale: 'en' });
    expect(host.querySelector('.ox-score-breakdown-score')?.textContent?.trim()).toBe('8.7');
    expect(host.querySelector('.ox-score-breakdown-label')?.textContent).toBe('Fabulous');
    expect(host.querySelector('.ox-score-breakdown-caption')?.textContent).toBe('12 reviews');
  });

  it('has no verdict or caption elements when none is given', () => {
    const host = render({ score: 5, categories: [] });
    expect(host.querySelector('.ox-score-breakdown-text')).toBeNull();
    expect(host.querySelector('.ox-score-breakdown-list')).toBeNull();
  });

  it('draws a meter per category, named by its label, out of max', () => {
    const host = render({ categories, max: 10, locale: 'en' });
    const meters = host.querySelectorAll('[role="meter"]');
    expect(meters).toHaveLength(3);
    expect(meters[1].getAttribute('aria-label')).toBe('Location');
    expect(meters[1].getAttribute('aria-valuenow')).toBe('8.4');
    expect(meters[1].getAttribute('aria-valuemax')).toBe('10');
    expect(meters[1].getAttribute('aria-valuetext')).toBe('8.4');
    expect((meters[1].firstElementChild as HTMLElement).style.width).toBe('84%');
  });

  it('scales the bars by max and clamps them', () => {
    const host = render({ max: 5, categories: [{ label: 'a', value: 2.5 }, { label: 'b', value: 9 }] });
    const fills = host.querySelectorAll<HTMLElement>('.ox-score-breakdown-fill');
    expect(fills[0].style.width).toBe('50%');
    expect(fills[1].style.width).toBe('100%');
  });

  it('marks every highest category, and none when highlightTop is off', () => {
    expect(render({ categories }).querySelectorAll('.ox-score-breakdown-fill-top')).toHaveLength(2);
    expect(render({ categories, highlightTop: false }).querySelectorAll('.ox-score-breakdown-fill-top')).toHaveLength(0);
  });

  it('formats numbers with the formatter it is given, else by locale', () => {
    expect(render({ score: 4.25, formatter: (v: number) => `${v} pts` }).querySelector('.ox-score-breakdown-score')?.textContent).toBe('4.25 pts');
    expect(render({ score: 8.5, locale: 'nl' }).querySelector('.ox-score-breakdown-score')?.textContent).toBe('8,5');
  });

  it('carries its classes and passes attributes through to an element with pt', () => {
    const host = render({ categories, pt: { bar: { 'data-test': 'bar' } } });
    expect(host.classList).toContain('ox-score-breakdown');
    expect(host.querySelector('.ox-score-breakdown-bar')?.getAttribute('data-test')).toBe('bar');
  });
});
