import { isWritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { draftOf, hourLater, spanOf } from '../templates/agenda';
import { BuildLogPage, durationText } from '../templates/build-log';
import { LogsPage } from '../templates/logs';
import { OrdersPage, totalOf } from '../templates/orders';
import { PermissionsPage, keyOf } from '../templates/permissions';
import { provideTestMap } from '../testing/map';

const TEMPLATES = {
  agenda: async () => (await import('../templates/agenda')).AgendaPage,
  'build-log': async () => (await import('../templates/build-log')).BuildLogPage,
  'code-host': async () => (await import('../templates/code-host')).CodeHostPage,
  'code-review': async () => (await import('../templates/code-review')).CodeReviewPage,
  'community-feed': async () => (await import('../templates/community-feed')).CommunityFeedPage,
  conversation: async () => (await import('../templates/conversation')).ConversationPage,
  crm: async () => (await import('../templates/crm')).CrmPage,
  hrm: async () => (await import('../templates/hrm')).HrmPage,
  explore: async () => (await import('../templates/explore')).ExplorePage,
  fleet: async () => (await import('../templates/fleet')).FleetPage,
  forum: async () => (await import('../templates/forum')).ForumPage,
  inbox: async () => (await import('../templates/inbox')).InboxPage,
  'issue-tracker': async () => (await import('../templates/issue-tracker')).IssueTrackerPage,
  ledger: async () => (await import('../templates/ledger')).LedgerPage,
  'live-stream': async () => (await import('../templates/live-stream')).LiveStreamPage,
  logs: async () => (await import('../templates/logs')).LogsPage,
  'media-library': async () => (await import('../templates/media-library')).MediaLibraryPage,
  orders: async () => (await import('../templates/orders')).OrdersPage,
  permissions: async () => (await import('../templates/permissions')).PermissionsPage,
  'photo-feed': async () => (await import('../templates/photo-feed')).PhotoFeedPage,
  ride: async () => (await import('../templates/ride')).RidePage,
  'story-player': async () => (await import('../templates/story-player')).StoryPlayerPage,
  'team-chat': async () => (await import('../templates/team-chat')).TeamChatPage,
  transit: async () => (await import('../templates/transit')).TransitPage,
  notes: async () => (await import('../templates/notes')).NotesPage,
  monitoring: async () => (await import('../templates/monitoring')).MonitoringPage,
  photos: async () => (await import('../templates/photos')).PhotosPage,
  trips: async () => (await import('../templates/trips')).TripsPage,
  passwords: async () => (await import('../templates/passwords')).PasswordsPage,
  wiki: async () => (await import('../templates/wiki')).WikiPage,
  'feedback-button': async () => (await import('../templates/feedback-button')).FeedbackPage,
};

/** The example pages (`templates/`) are copied as they are: each renders, without an error. */
describe('templates', () => {
  for (const [name, load] of Object.entries(TEMPLATES)) {
    it(`${name} renders`, async () => {
      TestBed.configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
      const fixture = TestBed.createComponent<unknown>(await load());
      // Without the tiles from the internet.
      const page = fixture.componentInstance as { basemap?: unknown };
      if (isWritableSignal(page.basemap)) page.basemap.set(null);
      else if (page.basemap) page.basemap = null;
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).textContent?.trim()).not.toBe('');
      fixture.destroy();
    });
  }

  it('opens the failed step of the build log, and the ones a search finds something in', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({})] });
    const page = TestBed.createComponent(BuildLogPage).componentInstance;
    expect(page.open()).toEqual(['test']);
    page.find('budget');
    expect(page.open()).toEqual(['build']);
    expect(page.steps().map((step) => step.lines.length)).toEqual([0, 1, 0, 0]);
    page.find('');
    expect(page.open()).toEqual(['test']);
    expect([12_400, 187_000].map(durationText)).toEqual(['12.4 s', '3 m 07 s']);
  });

  it('leaves the lines of the picked levels and services that contain the search, and counts the rest', () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(LogsPage);
    const page = fixture.componentInstance;
    const all = page.shown().length;
    page.pick('level', ['warn', 'error']);
    expect(page.shown().every((line) => line.level === 'warn' || line.level === 'error')).toBe(true);
    page.pick('service', ['payments']);
    page.search.set('declined');
    expect(new Set(page.shown().map((line) => line.message))).toEqual(new Set(['Payment declined: card expired']));
    expect(page.levels().find((option) => option.value === 'info')?.label).toMatch(/^Info \(0\)$/);
    page.clear();
    expect(page.shown()).toHaveLength(all);
    fixture.destroy();
  });

  it('shows the picked order, steps to the next one and gives the focus back to its row on Escape', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(OrdersPage);
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
    const title = () => host.querySelector('.ox-side-sheet-title');
    expect(title()?.textContent).toBe('Order 1046');
    host.querySelector<HTMLElement>('tr[data-order="1045"]')!.click();
    await fixture.whenStable();
    expect(title()?.textContent).toBe('Order 1045');
    title()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(title()).toBeNull();
    expect((document.activeElement as HTMLElement).dataset['order']).toBe('1045');
    expect(totalOf([{ product: 'Mug', quantity: 2, price: 12 }, { product: 'Lamp', quantity: 1, price: 59 }])).toBe(83);
    fixture.destroy();
  });

  it('gives and takes a whole area of permissions, except what a role always has', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({})] });
    const fixture = TestBed.createComponent(PermissionsPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    const box = (name: string) => (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!;
    expect(['admin', 'editor', 'guest'].map((role) => page.share('Files', role))).toEqual(['all', 'some', 'some']);
    box('Guest: everything under Files').click();
    await fixture.whenStable();
    expect(page.share('Files', 'guest')).toBe('all');
    expect(page.changed()).toBe(true);
    expect(box('Admin: Change roles').disabled).toBe(true);
    page.giveArea('People', 'admin', false);
    expect(page.granted().has(keyOf('people.invite', 'admin'))).toBe(false);
    expect(page.granted().has(keyOf('people.roles', 'admin'))).toBe(true);
    page.save();
    expect(page.changed()).toBe(false);
    fixture.destroy();
  });

  it('keeps the last day of an all-day event through the agenda editor', () => {
    const offsite = { id: '1', title: 'Offsite', icon: null, calendarId: 'team', start: '2026-10-15T00:00', end: '2026-10-17T00:00', allDay: true, roomId: null, location: null };
    const draft = draftOf(offsite);
    expect(draft.end).toBe('2026-10-16T00:00');
    expect(spanOf(draft)).toEqual({ start: offsite.start, end: offsite.end });
    expect(spanOf({ ...draft, allDay: false, end: draft.start })).toBeNull();
    expect(hourLater('2026-12-31T23:30')).toBe('2027-01-01T00:30');
  });
});
