import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type HistogramRange, OxHistogramSlider, histogramBars, histogramStep } from './histogram-slider';

@Component({
  imports: [OxHistogramSlider],
  template: `<ox-histogram-slider ariaLabel="Price" [min]="0" [max]="200" [bins]="[2, 4, 0, 1]" [format]="euro" [(value)]="value" [pt]="{ root: { 'data-x': 'y' } }" />`,
})
class Host {
  readonly value = signal<HistogramRange>([null, 100]);
  readonly euro = (n: number): string => `€ ${n}`;
}

async function render() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement.querySelector('ox-histogram-slider') as HTMLElement };
}

describe('OxHistogramSlider', () => {
  it('scales the bars to the tallest and marks those in the range', () => {
    expect(histogramBars([2, 4, 0, 1], 0, 200, 0, 90)).toEqual([
      { height: 0.5, inside: true },
      { height: 1, inside: true },
      { height: 0, inside: false },
      { height: 0.25, inside: false },
    ]);
    expect([5000, 500, 50, 5].map(histogramStep)).toEqual([10, 1, 0.5, 0.1]);
  });

  it('draws the bars and names both handles with their value', async () => {
    const { host } = await render();
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelectorAll('.ox-histogram-slider-bar')).toHaveLength(4);
    const handles = [...host.querySelectorAll('[role="slider"]')];
    expect(handles.map((h) => h.getAttribute('aria-label'))).toEqual(['Price, from', 'Price, up to']);
    expect(handles.map((h) => h.getAttribute('aria-valuetext'))).toEqual(['€ 0', '€ 100']);
    expect(host.querySelector('.ox-histogram-slider-labels')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('€ 0€ 100');
  });

  it('moves a handle from the keyboard, and opens the side when it reaches the end', async () => {
    const { fixture, host } = await render();
    const [from, until] = [...host.querySelectorAll<HTMLElement>('[role="slider"]')];
    from.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual([1, 100]);
    until.dispatchEvent(new KeyboardEvent('keydown', { code: 'End', key: 'End', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()[1]).toBeNull();
  });

  it('shows only the slider without bins', async () => {
    const fixture = TestBed.createComponent(OxHistogramSlider);
    fixture.detectChanges();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-histogram-slider-bars')).toBeNull();
  });
});
