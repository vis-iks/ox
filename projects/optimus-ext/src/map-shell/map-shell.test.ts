import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxMapCover, OxMapShell, OxShellRailItem, OxShellSidebarHead } from './map-shell';
import { type ShellRailItem, hasBadge, mapCoverInset, railPress, shellKey } from './map-shell-model';

const ITEMS: readonly ShellRailItem[] = [
  { id: 'explore', label: 'Explore', icon: 'pi pi-search' },
  { id: 'filter', label: 'Filter', icon: 'pi pi-filter', badge: 3 },
  { id: 'share', label: 'Share', icon: 'pi pi-share-alt', panel: false },
  { id: 'status', label: 'Status', icon: 'pi pi-heart', foot: true },
];

@Component({
  imports: [OxMapShell, OxMapCover, OxShellRailItem, OxShellSidebarHead],
  template: `
    <div style="width: 800px; height: 500px">
      <ox-map-shell
        [items]="items"
        [(panel)]="panel"
        [(folded)]="folded"
        [(inspectorOpen)]="inspector"
        inspectorTitle="Place"
        [phone]="phone()"
        [railLabels]="labels()"
        sidebarTitle="Side"
        [sidebarView]="view()"
        (onItemPress)="pressed.push($event.id)"
        (onSheetHeight)="height = $event"
      >
        <input oxShellSidebar [attr.aria-label]="'Search'" />
        <button oxShellInspector type="button">{{ 'Inspect' }}</button>
        <span oxShellTop oxMapCover="top" style="display: block; height: 40px; width: 100px">{{ 'Top' }}</span>
        <span oxShellStatus>{{ 'Status line' }}</span>
        <div id="map" style="position: absolute; inset: 0">{{ 'Map' }}</div>
        @if (ownHead()) {
          <ng-template oxShellSidebarHead let-view><b class="mine">{{ view.title }}</b></ng-template>
        }
        @if (custom) {
          <ng-template oxShellRailItem let-view><b>{{ view.item.id }}</b></ng-template>
        }
      </ox-map-shell>
    </div>
  `,
})
class Host {
  readonly items = ITEMS;
  readonly panel = signal<string | null>(null);
  readonly folded = signal(false);
  readonly inspector = signal(false);
  readonly phone = signal<boolean | null>(false);
  readonly labels = signal(false);
  readonly view = signal<string | null>(null);
  readonly ownHead = signal(false);
  custom = false;
  pressed: string[] = [];
  height = -1;
}

describe('map shell model', () => {
  it('opens a panel, and the open one folds and unfolds', () => {
    expect(railPress(null, false, 'a')).toEqual({ panel: 'a', folded: false });
    expect(railPress('a', false, 'a')).toEqual({ panel: 'a', folded: true });
    expect(railPress('a', true, 'a')).toEqual({ panel: 'a', folded: false });
    expect(railPress('a', true, 'b')).toEqual({ panel: 'b', folded: false });
  });

  it('leaves out an empty badge', () => {
    expect([hasBadge(0), hasBadge(null), hasBadge(''), hasBadge(2), hasBadge('!')]).toEqual([false, false, false, true, true]);
  });

  it('answers keys that are not typing, modified or in a menu', () => {
    const base = { defaultPrevented: false, target: document.body, ctrlKey: false, metaKey: false, altKey: false };
    expect(shellKey({ ...base, key: '[' })).toBe('fold');
    expect(shellKey({ ...base, key: 'Escape' })).toBe('escape');
    expect(shellKey({ ...base, key: '[', ctrlKey: true })).toBeNull();
    expect(shellKey({ ...base, key: '[', target: document.createElement('input') })).toBeNull();
    expect(shellKey({ ...base, key: 'Escape', defaultPrevented: true })).toBeNull();
    const menu = document.createElement('div');
    menu.setAttribute('role', 'menu');
    const item = menu.appendChild(document.createElement('button'));
    expect(shellKey({ ...base, key: 'Escape', target: item })).toBeNull();
  });
});

describe('OxMapShell', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: HTMLElement;
  const press = async (id: string): Promise<void> => {
    host.querySelector<HTMLButtonElement>(`[data-ox-rail="${id}"] button`)?.click();
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    host = fixture.nativeElement as HTMLElement;
  });
  afterEach(() => fixture.destroy());

  it('draws the rail from data, the foot at its bottom, and a badge', () => {
    const groups = [...host.querySelectorAll('.ox-map-shell-rail-group')].map((group) => [...group.querySelectorAll('[data-ox-rail]')].map((one) => one.getAttribute('data-ox-rail')));
    expect(groups).toEqual([['explore', 'filter', 'share'], ['status']]);
    expect(host.querySelector('[data-ox-rail="filter"] .ox-map-shell-badge')?.textContent).toBe('3');
    expect(host.querySelector('[data-ox-rail="explore"] .ox-map-shell-badge')).toBeNull();
    expect(host.querySelector('nav')?.getAttribute('aria-label')).toBe('Panels');
    expect(host.querySelector('button[aria-label="Explore"]')).toBeTruthy();
  });

  it('opens the panel of an icon, folds with the open one, and a command opens none', async () => {
    await press('explore');
    expect(fixture.componentInstance.panel()).toBe('explore');
    expect(host.querySelector('ox-side-sheet h2')?.textContent).toBe('Side');
    await press('explore');
    expect(fixture.componentInstance.folded()).toBe(true);
    expect(host.querySelector('ox-side-sheet')?.classList).toContain('ox-side-sheet-folded');
    await press('filter');
    expect([fixture.componentInstance.panel(), fixture.componentInstance.folded()]).toEqual(['filter', false]);
    await press('share');
    expect(fixture.componentInstance.panel()).toBe('filter');
    expect(fixture.componentInstance.pressed).toEqual(['explore', 'explore', 'filter', 'share']);
    expect(host.querySelector('[data-ox-rail="filter"] button')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('writes the labels under the icons, except on a phone', async () => {
    const button = (): HTMLElement => host.querySelector('[data-ox-rail=explore] button') as HTMLElement;
    const tip = (): string => host.querySelector('[data-ox-rail=explore] [title], [data-ox-rail=explore][title]')?.getAttribute('title') ?? '';
    expect([button().textContent.trim(), tip()]).toEqual(['', 'Explore']);
    fixture.componentInstance.labels.set(true);
    await fixture.whenStable();
    expect([button().textContent.trim(), tip()]).toEqual(['Explore', '']);
    fixture.componentInstance.phone.set(true);
    await fixture.whenStable();
    expect(button().textContent.trim()).toBe('');
  });

  it('puts your own head on the side panel, which keeps its name', async () => {
    fixture.componentInstance.ownHead.set(true);
    await fixture.whenStable();
    const sheet = host.querySelector('ox-side-sheet') as HTMLElement;
    expect(sheet.querySelector('.mine')?.textContent).toBe('Side');
    expect(sheet.querySelector('.ox-side-sheet-title')).toBeNull();
    expect(sheet.getAttribute('aria-label')).toBe('Side');
  });

  it('folds with [ and the edge handle, but not while typing', () => {
    const key = (target: EventTarget, init: KeyboardEventInit = {}): void => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key: '[', bubbles: true, cancelable: true, ...init }));
      fixture.detectChanges();
    };
    key(document.body);
    expect(fixture.componentInstance.folded()).toBe(true);
    key(host.querySelector('input') as HTMLElement);
    expect(fixture.componentInstance.folded()).toBe(true);
    host.querySelector<HTMLButtonElement>('.ox-map-shell-edge')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.folded()).toBe(false);
  });

  it('is a bottom sheet on a phone, reports its height and marks it as covering the bottom', async () => {
    fixture.componentInstance.phone.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const sheet = host.querySelector('ox-side-sheet') as HTMLElement;
    expect(sheet.classList).toContain('ox-side-sheet-phone');
    expect(sheet.getAttribute('data-ox-map-cover')).toBe('bottom');
    // Without the theme's CSS the frame is as tall as its content: the height is a share of it.
    expect(fixture.componentInstance.height).toBeGreaterThan(0);
    expect(sheet.style.height).toBe(`${fixture.componentInstance.height}px`);
    expect(host.querySelector('.ox-map-shell-edge')).toBeNull();
  });

  it('closes the inspector with Escape from inside it', async () => {
    fixture.componentInstance.inspector.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const inside = host.querySelector('[data-ox-side-sheet="end"] button[oxShellInspector]') as HTMLElement;
    expect(inside).toBeTruthy();
    inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.inspector()).toBe(false);
  });

  it('puts the focus back on what opened a detail, when your own Back button closes it', async () => {
    const shell = fixture.debugElement.query((e) => e.componentInstance instanceof OxMapShell).componentInstance as OxMapShell;
    const opener = host.querySelector('input[oxShellSidebar]') as HTMLElement;
    fixture.componentInstance.panel.set('explore');
    fixture.detectChanges();
    await fixture.whenStable();
    opener.focus();
    fixture.componentInstance.view.set('place-1');
    fixture.detectChanges();
    await vi.waitFor(() => expect(document.activeElement).not.toBe(opener));
    shell.returnFocus();
    fixture.componentInstance.view.set(null);
    fixture.detectChanges();
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('tells how much of the map something over it covers', () => {
    const shell = fixture.debugElement.query((e) => e.componentInstance instanceof OxMapShell).componentInstance as OxMapShell;
    const inset = shell.coverInset(10);
    expect(inset.top).toBeGreaterThanOrEqual(50);
    expect(inset.top).toBeLessThan(130);
    expect(inset.bottom).toBe(10);
    const map = host.querySelector('[data-ox-shell-map]') as Element;
    expect(mapCoverInset(map, host, 0).top).toBeGreaterThanOrEqual(40);
  });

  it('draws the rail button you give it', async () => {
    fixture.destroy();
    TestBed.resetTestingModule();
    const own = TestBed.createComponent(Host);
    own.componentInstance.custom = true;
    own.autoDetectChanges();
    await own.whenStable();
    expect([...(own.nativeElement as HTMLElement).querySelectorAll('.ox-map-shell-rail b')].map((one) => one.textContent)).toEqual(['explore', 'filter', 'share', 'status']);
    own.destroy();
  });
});
