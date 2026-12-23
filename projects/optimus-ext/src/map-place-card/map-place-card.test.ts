import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMapPlaceCard, OxMapPlaceCardSections } from './map-place-card';
import { type MapPlaceAction, coordinateText, splitActions } from './map-place-card-model';

const PLACE: MapPlace = { id: 'p', title: 'Café Central', subtitle: 'Cafe', address: 'Dam 1, Amsterdam', position: [4.89321, 52.37312], distance: 350, href: '/p' };
const ACTIONS: readonly MapPlaceAction[] = [
  { id: 'route', label: 'Directions', icon: 'pi pi-directions', primary: true },
  { id: 'save', label: 'Save', primary: true, href: '/save' },
  { id: 'share', label: 'Share' },
  { id: 'report', label: 'Report' },
];

describe('place card model', () => {
  it('splits the actions and writes coordinates', () => {
    expect(splitActions(ACTIONS).primary.map((a) => a.id)).toEqual(['route', 'save']);
    expect(splitActions(ACTIONS).more.map((a) => a.id)).toEqual(['share', 'report']);
    expect(splitActions(ACTIONS, 1).more.map((a) => a.id)).toEqual(['save', 'share', 'report']);
    expect(coordinateText([4.89321, 52.37312])).toBe('52.37312, 4.89321');
  });
});

@Component({
  imports: [OxMapPlaceCard, OxMapPlaceCardSections],
  template: `
    <ox-map-place-card
      [place]="place()"
      [loading]="loading()"
      [point]="point()"
      [mode]="mode()"
      [closable]="true"
      [facts]="[{ icon: 'pi pi-phone', text: '020 123', href: 'tel:020123' }]"
      [actions]="actions"
      (onAction)="did.push($event.id)"
      (onClose)="closed = true"
      (onCopy)="copied = $event"
      (onWhatsHere)="asked = true"
    >
      <ng-template oxMapPlaceCardSections let-place let-mode="mode"><p class="mine">{{ place.id }} {{ mode }}</p></ng-template>
    </ox-map-place-card>
  `,
})
class Host {
  readonly place = signal<MapPlace | null>(PLACE);
  readonly loading = signal(false);
  readonly point = signal(false);
  readonly mode = signal<'compact' | 'full'>('full');
  readonly actions = ACTIONS;
  readonly did: string[] = [];
  closed = false;
  copied = '';
  asked = false;
}

describe('ox-map-place-card', () => {
  it('describes a place, reports actions, copies coordinates and shows a skeleton while loading', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const host = fixture.componentInstance;
    expect(el.querySelector('h3 a')?.getAttribute('href')).toBe('/p');
    expect(el.textContent).toContain('Dam 1, Amsterdam');
    expect(el.textContent).toContain('52.37312, 4.89321');
    expect(el.textContent).toContain('350 m away');
    expect(el.querySelector('a[href="tel:020123"]')).toBeTruthy();
    expect(el.querySelector('.mine')?.textContent).toBe('p full');
    expect(el.querySelector('[data-action=route]')).toBeTruthy();
    // A link action is a real link and still reports a plain click.
    (el.querySelector('a[data-action=save]') as HTMLElement).click();
    expect(host.did).toEqual(['save']);
    (el.querySelector('[data-action=route] button, button[data-action=route]') as HTMLElement | null)?.click();
    await fixture.whenStable();
    expect(host.did).toContain('route');
    // The rest is in a menu.
    expect(el.querySelector('[data-action=share]')).toBeNull();
    const more = el.querySelector('button[aria-label="More actions"]') as HTMLElement;
    expect([more.textContent.trim(), more.getAttribute('aria-haspopup')]).toEqual(['More', 'menu']);
    more.click();
    await fixture.whenStable();
    const item = [...document.querySelectorAll('[role=menuitem]')].find((i) => i.textContent?.includes('Share')) as HTMLElement;
    expect(item).toBeTruthy();
    item.querySelector('a, .p-menu-item-link, .p-menuitem-link')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await fixture.whenStable();
    expect(host.did).toContain('share');
    (el.querySelector('button[aria-label="Copy coordinates"]') as HTMLElement).click();
    await vi.waitFor(() => expect(host.copied).toBe('52.37312, 4.89321'));
    (el.querySelector('button[aria-label="Close"]') as HTMLElement).click();
    expect(host.closed).toBe(true);
    host.loading.set(true);
    await fixture.whenStable();
    expect(el.querySelector('[aria-busy=true]')).toBeTruthy();
    expect(el.querySelector('h3')).toBeNull();
    fixture.destroy();
  });

  it('is a bare point that asks what is here, and compact has Details instead of a photo', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    host.place.set({ id: 'pt', title: '', position: [5, 52] });
    host.point.set(true);
    host.mode.set('compact');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h3')?.textContent?.trim()).toBe('Dropped pin');
    expect(el.textContent).toContain('No address nearby');
    expect(el.querySelector('button[aria-label="Show details"]')).toBeTruthy();
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes("What's here?"))?.click();
    expect(host.asked).toBe(true);
    fixture.destroy();
  });
});
