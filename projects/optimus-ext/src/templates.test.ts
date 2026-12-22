import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { draftOf, hourLater, spanOf } from '../templates/agenda';
import { lineCents, vatPerRate } from '../templates/ledger';

const TEMPLATES = {
  agenda: async () => (await import('../templates/agenda')).AgendaPage,
  'code-review': async () => (await import('../templates/code-review')).CodeReviewPage,
  conversation: async () => (await import('../templates/conversation')).ConversationPage,
  ledger: async () => (await import('../templates/ledger')).LedgerPage,
  'media-library': async () => (await import('../templates/media-library')).MediaLibraryPage,
  'story-player': async () => (await import('../templates/story-player')).StoryPlayerPage,
};

/** The example pages (`templates/`) are copied as they are: each renders, without an error. */
describe('templates', () => {
  for (const [name, load] of Object.entries(TEMPLATES)) {
    it(`${name} renders`, async () => {
      TestBed.configureTestingModule({ providers: [provideOptimus({})] });
      const fixture = TestBed.createComponent<unknown>(await load());
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).textContent?.trim()).not.toBe('');
      fixture.destroy();
    });
  }

  it('adds up the ledger in cents, the VAT per rate', () => {
    const line = (quantity: number, price: number, vat: number) => ({ id: 0, text: 'x', account: '1', quantity, price, vat });
    expect(lineCents(line(3, 0.1, 21))).toBe(30);
    expect(vatPerRate([line(1, 0.03, 21), line(1, 0.03, 21), line(1, 10, 9)])).toEqual([{ rate: 21, base: 6, vat: 1 }, { rate: 9, base: 1000, vat: 90 }]);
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
