import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMediaScrubber } from './media-scrubber';
import { scrubberFraction, scrubberKey, scrubberValue } from './media-scrubber-model';

describe('media scrubber model', () => {
  it('converts between value and fraction, clamped, on a grid when asked', () => {
    expect(scrubberFraction(50, 0, 200)).toBe(0.25);
    expect(scrubberFraction(300, 0, 200)).toBe(1);
    expect(scrubberFraction(5, 5, 5)).toBe(0);
    expect(scrubberValue(0.25, 1000, 5000, 1000)).toBe(2000);
    expect(scrubberValue(0.333, 0, 100)).toBeCloseTo(33.3);
    expect(scrubberValue(2, 0, 10)).toBe(10);
  });

  it('moves by key within the span', () => {
    const steps = { min: 0, max: 100, step: 5, largeStep: 15, pageStep: 30 };
    expect(scrubberKey('ArrowRight', 50, steps)).toBe(55);
    expect(scrubberKey('ArrowLeft', 50, steps, true)).toBe(35);
    expect(scrubberKey('PageUp', 90, steps)).toBe(100);
    expect(scrubberKey('Home', 50, steps)).toBe(0);
    expect(scrubberKey('End', 50, steps)).toBe(100);
    expect(scrubberKey('x', 50, steps)).toBeNull();
    expect(scrubberKey('PageDown', 50, { min: 0, max: 100, step: 2 })).toBe(30);
  });
});

@Component({
  imports: [OxMediaScrubber],
  template: `<ox-media-scrubber [value]="value()" [max]="100" [limit]="limit()" [step]="5" [spans]="spans" [unavailableFrom]="limit()" valueText="x of y" (onSeek)="seeks.push($event)" />`,
})
class Host {
  readonly value = signal(20);
  readonly limit = signal<number | null>(null);
  readonly spans = [{ id: 'a', from: 10, to: 30, color: 'red' }];
  readonly seeks: number[] = [];
}

describe('OxMediaScrubber', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, slider: root.querySelector<HTMLElement>('[role=slider]')! };
  };
  const press = (slider: HTMLElement, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    slider.dispatchEvent(event);
    return event;
  };

  it('is a focusable slider with a range, a value and a spoken position', async () => {
    const { slider } = await setup();
    expect(slider.getAttribute('tabindex')).toBe('0');
    expect(slider.getAttribute('aria-valuemax')).toBe('100');
    expect(slider.getAttribute('aria-valuenow')).toBe('20');
    expect(slider.getAttribute('aria-valuetext')).toBe('x of y');
    expect(slider.getAttribute('aria-label')).toBe('Position');
  });

  it('asks for a new value by arrow key and keeps the key to itself', async () => {
    const { fixture, slider } = await setup();
    const event = press(slider, 'ArrowRight');
    expect(fixture.componentInstance.seeks).toEqual([25]);
    expect(event.defaultPrevented).toBe(true);
    expect(press(slider, 'a').defaultPrevented).toBe(false);
  });

  it('asks for the value under a click or a drag, and reports the drag', async () => {
    const { fixture, slider } = await setup();
    const box = slider.getBoundingClientRect();
    slider.dispatchEvent(new PointerEvent('pointerdown', { clientX: box.left + box.width / 2, button: 0, pointerId: 1, bubbles: true }));
    expect(fixture.componentInstance.seeks.at(-1)).toBeCloseTo(50, 0);
    slider.dispatchEvent(new PointerEvent('pointermove', { clientX: box.left + box.width * 0.75, pointerId: 1, bubbles: true }));
    expect(fixture.componentInstance.seeks.at(-1)).toBeCloseTo(75, 0);
    slider.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
    slider.dispatchEvent(new PointerEvent('pointermove', { clientX: box.left + 5, pointerId: 1, bubbles: true }));
    expect(fixture.componentInstance.seeks).toHaveLength(2);
  });

  it('cannot go past the limit, and hatches what is after it', async () => {
    const { fixture, root, slider } = await setup();
    expect(root.querySelector('.ox-media-scrubber-future')).toBeNull();
    fixture.componentInstance.limit.set(40);
    await fixture.whenStable();
    expect(root.querySelector('.ox-media-scrubber-future')).not.toBeNull();
    press(slider, 'End');
    expect(fixture.componentInstance.seeks).toEqual([40]);
    expect(root.querySelectorAll('.ox-media-scrubber-span')).toHaveLength(1);
  });
});
