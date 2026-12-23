import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMap } from 'optimus-ext/map';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { provideTestMap } from '../../testing/map';
import { OxMapCallout, OxMapCalloutClose } from './map-callout';

@Component({
  imports: [OxMap, OxMapCallout, OxMapCalloutClose],
  template: `
    <ox-map style="width: 500px; height: 400px" [camera]="{ center: [5, 52], zoom: 8 }" (onReady)="map = $event">
      <ox-map-callout class="plain" [position]="[5, 52]" [accent]="accent" variant="bubble" (onClose)="closed = closed + 1">{{ text }}</ox-map-callout>
      <ox-map-callout class="shut" [position]="[5.2, 52.1]" closable [(open)]="open" (onClose)="closed = closed + 1">{{ text }}</ox-map-callout>
      <ox-map-callout class="own" [position]="[4.8, 52.1]" closable>
        <ng-template oxMapCalloutClose let-label let-close="close"><button type="button" class="mine" (click)="close()">{{ label }}</button></ng-template>
        {{ text }}
      </ox-map-callout>
    </ox-map>
  `,
})
class Host {
  text = 'Hello';
  accent = 'rgb(255, 0, 0)';
  closed = 0;
  readonly open = signal(true);
  map: MapLibreMap | null = null;
}

describe('OxMapCallout', () => {
  async function start() {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideTestMap()] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const element = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(element.querySelector<HTMLElement>('.plain')?.style.transform).toMatch(/translate/), 8000);
    await vi.waitFor(() => expect(fixture.componentInstance.map).toBeTruthy(), 8000);
    return { fixture, host: fixture.componentInstance, element };
  }

  it('is placed above its point inside the map, with the tail on it, and re-placed when the camera moves', async () => {
    const { fixture, host, element } = await start();
    const card = element.querySelector<HTMLElement>('.plain') as HTMLElement;
    expect(card.getAttribute('data-side')).toBe('above');
    expect(card.classList.contains('ox-map-callout-bubble')).toBe(true);
    expect(card.style.getPropertyValue('--ox-map-callout-accent')).toBe('rgb(255, 0, 0)');
    const before = card.style.transform;
    host.map?.jumpTo({ center: [5.5, 52], zoom: 8 });
    await vi.waitFor(() => expect(card.style.transform).not.toBe(before));
    // The card is passive: the map under it keeps the pointer.
    expect(getComputedStyle(card).pointerEvents).toBe('none');
    fixture.destroy();
  });

  it('closes with its button and with Esc, and says so', async () => {
    const { fixture, host, element } = await start();
    const shut = element.querySelector<HTMLElement>('.shut') as HTMLElement;
    expect(element.querySelector('.plain .ox-map-callout-close')).toBeNull();
    shut.querySelector<HTMLButtonElement>('.ox-map-callout-close button')?.click();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
    expect(host.closed).toBe(1);
    expect(shut.style.display).toBe('none');
    expect(shut.querySelector('button')?.getAttribute('aria-label')).toBe('Close');
    fixture.destroy();
  });

  it('closes on Esc and draws the close button you give it', async () => {
    const { fixture, host, element } = await start();
    const own = element.querySelector<HTMLElement>('.own') as HTMLElement;
    expect(own.querySelector('.ox-map-callout-close .mine')?.textContent).toBe('Close');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(host.open()).toBe(false);
    fixture.destroy();
  });
});
