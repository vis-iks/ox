import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type AnnouncementActionEvent, OX_ANNOUNCEMENT_STORAGE, OxAnnouncement, OxAnnouncementContent } from './announcement';
import { type AnnouncementStorage, announcementStorageKey, isAnnouncementDismissed, isAnnouncementInWindow, nextAnnouncementBoundary, parseAnnouncementTime, rememberAnnouncementDismissal, safeAnnouncementUrl } from './announcement-model';

const NOW = Date.parse('2026-11-08T12:00:00.000Z');

class MemoryStorage implements AnnouncementStorage {
  readonly values = new Map<string, string>();
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

class BlockedStorage implements AnnouncementStorage {
  getItem(): string | null {
    throw new Error('blocked');
  }
  setItem(): void {
    throw new Error('blocked');
  }
}

describe('announcement model', () => {
  it('shows inside the period, from included and until excluded', () => {
    expect(isAnnouncementInWindow('2026-11-08T11:00:00Z', '2026-11-08T13:00:00Z', NOW)).toBe(true);
    expect(isAnnouncementInWindow('2026-11-08T12:00:00Z', null, NOW)).toBe(true);
    expect(isAnnouncementInWindow(null, '2026-11-08T12:00:00Z', NOW)).toBe(false);
    expect(isAnnouncementInWindow(null, null, NOW)).toBe(true);
    expect(isAnnouncementInWindow(NOW + 1, null, NOW)).toBe(false);
  });

  it('hides a time it cannot read and a period that ends before it starts', () => {
    expect(parseAnnouncementTime('2026-02-30T12:00:00.000Z')).toBeNull();
    expect(parseAnnouncementTime('soon')).toBeNull();
    expect(isAnnouncementInWindow('not-a-timestamp', null, NOW)).toBe(false);
    expect(isAnnouncementInWindow('2026-11-08T13:00:00Z', '2026-11-08T12:00:00Z', NOW)).toBe(false);
  });

  it('reads dates, offsets, numbers and Dates', () => {
    expect(parseAnnouncementTime('2026-11-08')).toBe(Date.parse('2026-11-08T00:00:00Z'));
    expect(parseAnnouncementTime('2026-11-08T13:00:00+01:00')).toBe(NOW);
    expect(parseAnnouncementTime('2026-11-08T12:00:00')).toBe(NOW);
    expect(parseAnnouncementTime(NOW)).toBe(NOW);
    expect(parseAnnouncementTime(new Date(NOW))).toBe(NOW);
    expect(parseAnnouncementTime(new Date('x'))).toBeNull();
  });

  it('names the next moment the window changes', () => {
    expect(nextAnnouncementBoundary(NOW + 5, NOW + 9, NOW)).toBe(NOW + 5);
    expect(nextAnnouncementBoundary(NOW - 5, NOW + 9, NOW)).toBe(NOW + 9);
    expect(nextAnnouncementBoundary(NOW - 5, null, NOW)).toBeNull();
  });

  it('keeps ids and namespaces apart in the key, and treats a blocked storage as a convenience failure', () => {
    expect(announcementStorageKey('a', 'x')).not.toBe(announcementStorageKey('a', 'y'));
    expect(announcementStorageKey('a:b', 'c')).not.toBe(announcementStorageKey('a', 'b:c'));
    const storage = new MemoryStorage();
    rememberAnnouncementDismissal(storage, 'k');
    expect(isAnnouncementDismissed(storage, 'k')).toBe(true);
    expect(isAnnouncementDismissed(storage, 'other')).toBe(false);
    expect(() => rememberAnnouncementDismissal(new BlockedStorage(), 'k')).not.toThrow();
    expect(isAnnouncementDismissed(new BlockedStorage(), 'k')).toBe(false);
  });

  it('allows only absolute http and https addresses without a password', () => {
    expect(safeAnnouncementUrl('https://example.test/releases')).toBe('https://example.test/releases');
    expect(safeAnnouncementUrl('javascript:alert(1)')).toBeNull();
    expect(safeAnnouncementUrl('/releases')).toBeNull();
    expect(safeAnnouncementUrl('https://user:password@example.test/releases')).toBeNull();
  });
});

@Component({
  imports: [OxAnnouncement],
  template: `
    <ox-announcement
      [id]="id()"
      title="Maintenance"
      message="Read-only on Sunday."
      severity="warn"
      [from]="from()"
      [until]="until()"
      [now]="now()"
      [remember]="remember()"
      [dismissed]="dismissed()"
      [dismissible]="dismissible()"
      [actionLabel]="actionLabel()"
      [href]="href()"
      (onAction)="actions.push($event)"
      (onDismiss)="dismissals.push($event)"
    />
  `,
})
class Host {
  readonly id = signal('notice-a');
  readonly from = signal<string | null>(null);
  readonly until = signal<string | null>(null);
  readonly now = signal(NOW);
  readonly remember = signal<'browser' | 'page'>('browser');
  readonly dismissed = signal(false);
  readonly dismissible = signal(true);
  readonly actionLabel = signal('');
  readonly href = signal<string | null>(null);
  readonly actions: AnnouncementActionEvent[] = [];
  readonly dismissals: string[] = [];
}

@Component({
  imports: [OxAnnouncement, OxAnnouncementContent],
  template: `
    <ox-announcement id="a" [now]="now" title="T" message="M">
      <ng-template oxAnnouncementContent let-words><em>{{ words.title }}/{{ words.message }}</em></ng-template>
    </ox-announcement>
  `,
})
class SlotHost {
  readonly now = NOW;
}

describe('OxAnnouncement', () => {
  const setup = async (storage: AnnouncementStorage | null = new MemoryStorage()) => {
    TestBed.configureTestingModule({ providers: [{ provide: OX_ANNOUNCEMENT_STORAGE, useValue: storage }] });
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, host: fixture.componentInstance, storage, box: () => root.querySelector('.p-message'), close: () => root.querySelector<HTMLButtonElement>('.ox-announcement-close') };
  };

  it('shows the words with the severity, and says it politely', async () => {
    const { root, box } = await setup();
    expect(root.textContent).toContain('Maintenance');
    expect(root.textContent).toContain('Read-only on Sunday.');
    expect(box()?.classList.contains('p-message-warn')).toBe(true);
    expect(box()?.getAttribute('role')).toBe('status');
    expect(root.querySelector('.ox-announcement-icon')?.classList.contains('pi-exclamation-triangle')).toBe(true);
  });

  it('hides outside its period and shows when the clock is inside it', async () => {
    const { fixture, host, box } = await setup();
    host.from.set('2026-11-09T00:00:00Z');
    await fixture.whenStable();
    expect(box()).toBeNull();
    host.now.set(Date.parse('2026-11-09T01:00:00Z'));
    await fixture.whenStable();
    expect(box()).not.toBeNull();
    host.until.set('2026-11-09T00:30:00Z');
    await fixture.whenStable();
    expect(box()).toBeNull();
  });

  it('remembers a close in the browser per id, and a new id shows again', async () => {
    const { fixture, host, box, close, storage } = await setup();
    close()!.click();
    await fixture.whenStable();
    expect(box()).toBeNull();
    expect(host.dismissals).toEqual(['notice-a']);
    expect(isAnnouncementDismissed(storage, announcementStorageKey('notice-a'))).toBe(true);
    host.id.set('notice-b');
    await fixture.whenStable();
    expect(box()).not.toBeNull();
    host.id.set('notice-a');
    await fixture.whenStable();
    expect(box()).toBeNull();
  });

  it('closes for the visit when the storage is blocked', async () => {
    const { fixture, box, close } = await setup(new BlockedStorage());
    close()!.click();
    await fixture.whenStable();
    expect(box()).toBeNull();
  });

  it('leaves the memory to the page: it reports the close and writes nothing', async () => {
    const { fixture, host, box, close, storage } = await setup();
    host.remember.set('page');
    await fixture.whenStable();
    close()!.click();
    await fixture.whenStable();
    expect(host.dismissals).toEqual(['notice-a']);
    expect((storage as MemoryStorage).values.size).toBe(0);
    expect(box()).toBeNull();
    host.dismissed.set(true);
    await fixture.whenStable();
    host.dismissed.set(false);
    await fixture.whenStable();
    expect(box()).not.toBeNull();
  });

  it('starts closed when the page says so, and has no close button when it is not dismissible', async () => {
    const { fixture, host, box, close } = await setup();
    host.dismissible.set(false);
    await fixture.whenStable();
    expect(close()).toBeNull();
    host.dismissible.set(true);
    host.remember.set('page');
    host.dismissed.set(true);
    await fixture.whenStable();
    expect(box()).toBeNull();
  });

  it('draws its action as a link with an address and as a button without, and reports a press', async () => {
    const { fixture, host, root } = await setup();
    host.actionLabel.set('What is new');
    await fixture.whenStable();
    expect(root.querySelector('button.ox-announcement-action')).not.toBeNull();
    host.href.set('/changelog');
    await fixture.whenStable();
    const link = root.querySelector<HTMLAnchorElement>('a.ox-announcement-action')!;
    expect(link.getAttribute('href')).toBe('/changelog');
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    expect(host.actions.map((action) => action.href)).toEqual(['/changelog']);
  });

  it('lets a template draw the words', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: OX_ANNOUNCEMENT_STORAGE, useValue: new MemoryStorage() }] });
    const fixture = TestBed.createComponent(SlotHost);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('em')?.textContent).toBe('T/M');
  });
});
