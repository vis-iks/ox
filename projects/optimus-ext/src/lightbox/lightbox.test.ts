import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxLightbox, OxLightboxInfo, OxLightboxMedia } from './lightbox';
import {
  type LightboxItem,
  advanceTo,
  clampZoom,
  lightboxKey,
  nativeZoom,
  nextInterval,
  pinchZoom,
  swipeFade,
  swipeOffset,
  swipeOutcome,
  zoomPercent,
} from './lightbox-model';

describe('lightbox model', () => {
  it('keeps the zoom between fit and the most, rounded', () => {
    expect(clampZoom(0.5)).toBe(1);
    expect(clampZoom(20)).toBe(8);
    expect(clampZoom(1.2345)).toBe(1.23);
  });

  it('shows the zoom against the real pixels, and 1:1 or twice the fit', () => {
    expect(zoomPercent(1, 500, 1000)).toBe(50);
    expect(zoomPercent(2, 500, 1000)).toBe(100);
    expect(zoomPercent(2, 0, 1000)).toBe(200);
    expect(nativeZoom(500, 1000)).toBe(2);
    expect(nativeZoom(500, 1500)).toBe(3);
    expect(nativeZoom(500, 400)).toBe(2);
    expect(nativeZoom(0, 0)).toBe(2);
  });

  it('scales a pinch by how far the fingers moved', () => {
    expect(pinchZoom(1, 100, 200)).toBe(2);
    expect(pinchZoom(2, 100, 10)).toBe(1);
  });

  it('follows a swipe sideways or down only, and decides what it asks for', () => {
    expect(swipeOffset(30, 5)).toEqual({ x: 30, y: 0 });
    expect(swipeOffset(5, -30)).toEqual({ x: 0, y: 0 });
    expect(swipeOffset(5, 30)).toEqual({ x: 0, y: 30 });
    expect(swipeFade(0)).toBe(1);
    expect(swipeFade(1000)).toBeCloseTo(0.4);
    expect(swipeOutcome(-80, 0)).toBe('next');
    expect(swipeOutcome(80, 0)).toBe('previous');
    expect(swipeOutcome(0, 120)).toBe('close');
    expect(swipeOutcome(2, 2)).toBe('tap');
    expect(swipeOutcome(30, 0)).toBeNull();
  });

  it('maps keys, panning instead of browsing when zoomed, and leaves other keys alone', () => {
    expect(lightboxKey('ArrowRight', false)).toEqual({ kind: 'step', by: 1 });
    expect(lightboxKey('ArrowRight', true)).toEqual({ kind: 'pan', x: -40, y: 0 });
    expect(lightboxKey('ArrowUp', false)).toBeNull();
    expect(lightboxKey('Escape', false)).toEqual({ kind: 'escape' });
    expect(lightboxKey('P', false)).toEqual({ kind: 'slideshow' });
    expect(lightboxKey('Delete', false)).toBeNull();
    expect(lightboxKey('f', false)).toBeNull();
  });

  it('moves a slideshow on and round, and a plain list stops at the end', () => {
    expect(advanceTo(0, 3, false)).toBe(1);
    expect(advanceTo(2, 3, true)).toBe(0);
    expect(advanceTo(2, 3, false)).toBeNull();
    expect(advanceTo(0, 0, true)).toBeNull();
    expect(nextInterval(3)).toBe(5);
    expect(nextInterval(10)).toBe(3);
  });
});

const ITEMS: readonly LightboxItem[] = ['a', 'b', 'c'].map((id) => ({
  id,
  title: `Picture ${id}`,
  width: 1600,
  height: 900,
  caption: `Caption ${id}`,
  details: [{ label: 'Size', value: '1600 × 900' }],
}));

@Component({
  imports: [OxLightbox, OxLightboxMedia, OxLightboxInfo],
  template: `
    <ox-lightbox [items]="items" [(index)]="index" [(open)]="open" [(slideshow)]="slideshow" [interval]="3" (onClose)="closed = closed + 1">
      @if (own()) {
        <ng-template oxLightboxMedia let-view><b class="own-media">{{ view.item.title }}</b></ng-template>
        <ng-template oxLightboxInfo let-view><i class="own-info">{{ view.item.caption }}</i></ng-template>
      }
    </ox-lightbox>
  `,
})
class Host {
  readonly items = ITEMS;
  readonly index = signal(0);
  readonly open = signal(true);
  readonly slideshow = signal(false);
  readonly own = signal(false);
  closed = 0;
}

function setup() {
  TestBed.configureTestingModule({ providers: [Optimus] });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const key = (name: string, extra: KeyboardEventInit = {}): void => {
    el.querySelector('[role="dialog"]')?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...extra }));
    fixture.detectChanges();
  };
  return { fixture, el, host: fixture.componentInstance, key };
}

describe('OxLightbox', () => {
  it('is a modal dialog named for the item, with its counter', () => {
    const { el } = setup();
    const dialog = el.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-label')).toBe('Preview of Picture a');
    expect(el.querySelector('.ox-lightbox-counter')?.textContent).toContain('1 of 3');
    expect(el.querySelector('.ox-lightbox-title')?.textContent).toBe('Picture a');
  });

  it('browses with the arrow keys, Home and End', () => {
    const { host, key } = setup();
    key('ArrowRight');
    expect(host.index()).toBe(1);
    key('End');
    expect(host.index()).toBe(2);
    key('ArrowRight');
    expect(host.index()).toBe(2);
    key('Home');
    expect(host.index()).toBe(0);
  });

  it('zooms with + and shows the percentage, and 0 fits again', () => {
    const { el, key } = setup();
    key('+');
    expect(el.querySelector('.ox-lightbox-stage')?.classList).toContain('ox-lightbox-zoomed');
    key('0');
    expect(el.querySelector('.ox-lightbox-stage')?.classList).not.toContain('ox-lightbox-zoomed');
  });

  it('opens and closes the info panel with I', () => {
    const { el, key } = setup();
    expect(el.querySelector('.ox-lightbox-panel')).not.toBeNull();
    key('i');
    expect(el.querySelector('.ox-lightbox-panel')).toBeNull();
  });

  it('closes with Escape (first stopping a slideshow), and says so', () => {
    const { host, key } = setup();
    key('p');
    expect(host.slideshow()).toBe(true);
    key('Escape');
    expect(host.slideshow()).toBe(false);
    expect(host.open()).toBe(true);
    key('Escape');
    expect(host.open()).toBe(false);
    expect(host.closed).toBe(1);
  });

  it('leaves keys that are not its own to the page', () => {
    const { el } = setup();
    const event = new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true });
    el.querySelector('[role="dialog"]')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('draws its own media and info through the slots', () => {
    const { fixture, el, host } = setup();
    host.own.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.own-media')?.textContent).toBe('Picture a');
    expect(el.querySelector('.own-info')?.textContent).toBe('Caption a');
  });

  it('advances a slideshow on the clock', async () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, key } = setup();
      key('p');
      fixture.detectChanges();
      TestBed.tick();
      await vi.advanceTimersByTimeAsync(3100);
      expect(host.index()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows nothing when closed', () => {
    const { fixture, el, host } = setup();
    host.open.set(false);
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });
});
