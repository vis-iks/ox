import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxProgressRing, PROGRESS_RING_TRANSLATION_KEYS, ringPercent } from './progress-ring';

function render(inputs: Record<string, unknown>): HTMLElement {
  const fixture = TestBed.createComponent(OxProgressRing);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('OxProgressRing', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a progress bar with a value and a name', () => {
    const host = render({ value: 3, max: 4, label: 'Goal', locale: 'en' });
    expect(host.getAttribute('role')).toBe('progressbar');
    expect(host.getAttribute('aria-valuemin')).toBe('0');
    expect(host.getAttribute('aria-valuemax')).toBe('100');
    expect(host.getAttribute('aria-valuenow')).toBe('75');
    expect(host.getAttribute('aria-label')).toBe('Goal');
    expect(host.getAttribute('aria-valuetext')).toBe('75 %');
  });

  it('speaks valueText when given', () => {
    expect(render({ value: 3, max: 4, label: 'Goal', valueText: '3 of 4 days' }).getAttribute('aria-valuetext')).toBe('3 of 4 days');
  });

  it("takes the spoken per cent from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [PROGRESS_RING_TRANSLATION_KEYS.value]: '{value} procent' } } as never);
    const fixture = TestBed.createComponent(OxProgressRing);
    fixture.componentRef.setInput('value', 40);
    fixture.componentRef.setInput('label', 'Doel');
    fixture.componentRef.setInput('locale', 'nl');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('aria-valuetext')).toBe('40 procent');

    config.setTranslation({ aria: { [PROGRESS_RING_TRANSLATION_KEYS.value]: '{value} percent' } } as never);
    fixture.detectChanges();
    expect(host.getAttribute('aria-valuetext')).toBe('40 percent');
  });

  it('clamps and rounds the per cent', () => {
    expect(ringPercent(150)).toBe(100);
    expect(ringPercent(-5)).toBe(0);
    expect(ringPercent(null)).toBe(0);
    expect(ringPercent(1, 3)).toBe(33);
    expect(ringPercent(1, 0)).toBe(0);
  });

  it('draws the arc only above zero', () => {
    expect(render({ value: 0, label: 'x' }).querySelector('.ox-progress-ring-arc')).toBeNull();
    expect(render({ value: 10, label: 'x' }).querySelector('.ox-progress-ring-arc')).not.toBeNull();
  });

  it('shows the per cent, or nothing when showValue is off or the ring is small', () => {
    expect(render({ value: 60, label: 'x', locale: 'en' }).querySelector('.ox-progress-ring-value')?.textContent).toContain('60');
    expect(render({ value: 60, label: 'x', showValue: false }).querySelector('.ox-progress-ring-value')).toBeNull();
    expect(render({ value: 60, label: 'x', size: 'small' }).querySelector('.ox-progress-ring-content')).toBeNull();
  });

  it('formats the per cent with the formatter it is given', () => {
    const host = render({ value: 60, label: 'x', formatter: (v: number) => `${v}!` });
    expect(host.querySelector('.ox-progress-ring-value')?.textContent).toContain('60!');
    expect(host.getAttribute('aria-valuetext')).toBe('60! %');
  });

  it('carries size and severity as classes on the host', () => {
    const host = render({ value: 50, label: 'x', size: 'large', severity: 'warn' });
    expect(host.classList).toContain('ox-progress-ring');
    expect(host.classList).toContain('ox-progress-ring-large');
    expect(host.classList).toContain('ox-progress-ring-warn');
  });

  it('switches to doneSeverity at 100 %, unless it is null', () => {
    expect(render({ value: 100, label: 'x', severity: 'warn' }).classList).toContain('ox-progress-ring-success');
    expect(render({ value: 100, label: 'x', severity: 'warn', doneSeverity: null }).classList).toContain('ox-progress-ring-warn');
    expect(render({ value: 99, label: 'x' }).classList).not.toContain('ox-progress-ring-success');
  });

  it('projects content into the middle', () => {
    @Component({ imports: [OxProgressRing], template: `<ox-progress-ring [value]="3" [max]="5" [label]="'Lessons'">3/5</ox-progress-ring>` })
    class Host {}
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const content = (fixture.nativeElement as HTMLElement).querySelector('.ox-progress-ring-content');
    expect(content?.textContent?.trim()).toBe('3/5');
    expect(content?.querySelector('.ox-progress-ring-value')).toBeNull();
  });

  it('passes attributes through to an element with pt', () => {
    const host = render({ value: 10, label: 'x', pt: { svg: { 'data-test': 'ring' }, arc: { 'data-arc': '1' } } });
    expect(host.querySelector('svg')?.getAttribute('data-test')).toBe('ring');
    expect(host.querySelector('.ox-progress-ring-arc')?.getAttribute('data-arc')).toBe('1');
  });
});
