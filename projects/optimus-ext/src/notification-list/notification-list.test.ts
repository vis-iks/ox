import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxNotificationEmpty, OxNotificationGroup, OxNotificationItem, OxNotificationList, type NotificationOpenEvent } from './notification-list';
import { type NotificationItem, formatRelativeTime, groupNotifications, notificationBucket, sortNotifications, unreadCount } from './notification-list-model';

const NOW = Date.parse('2026-11-08T10:00:00.000Z');
const item = (id: string, time: string, extra: Partial<NotificationItem> = {}): NotificationItem => ({ id, title: `Title ${id}`, time, read: false, ...extra });
const ITEMS: readonly NotificationItem[] = [
  item('old', '2026-11-01T09:00:00.000Z', { read: true }),
  item('new', '2026-11-08T09:30:00.000Z', { body: 'Body text', source: 'Mail', severity: 'danger', severityLabel: 'Critical', href: '/mail/1' }),
  item('mid', '2026-11-07T20:00:00.000Z'),
];

describe('notification model', () => {
  it('sorts newest first and groups against the supplied clock and time zone', () => {
    const items = [
      item('yesterday', '2026-11-07T22:30:00.000Z'),
      item('today-old', '2026-11-07T23:30:00.000Z'),
      item('today-new', '2026-11-08T08:00:00.000Z'),
      item('earlier', '2026-11-06T12:00:00.000Z'),
      item('invalid', 'not-a-date'),
    ];
    const groups = groupNotifications(items, Date.parse('2026-11-08T10:00:00.000Z'), 'Europe/Amsterdam');
    expect(groups.map(({ key, items: rows }) => [key, rows.map(({ id }) => id)])).toEqual([
      ['today', ['today-new', 'today-old']],
      ['yesterday', ['yesterday']],
      ['earlier', ['earlier']],
    ]);
    expect(sortNotifications(items).map((own) => own.id)).toEqual(['today-new', 'today-old', 'yesterday', 'earlier']);
  });

  it('puts the day boundary in the given zone and a future time today', () => {
    const at = Date.parse('2026-11-07T23:30:00.000Z');
    expect(notificationBucket(at, NOW, 'Europe/Amsterdam')).toBe('today');
    expect(notificationBucket(at, NOW, 'UTC')).toBe('yesterday');
    expect(notificationBucket(NOW + 86_400_000 * 3, NOW, 'UTC')).toBe('today');
  });

  it('writes how long ago, and counts the unread', () => {
    expect(formatRelativeTime(NOW - 10_000, NOW, 'en')).toBe('now');
    expect(formatRelativeTime(NOW - 3 * 3_600_000, NOW, 'en')).toBe('3 hr. ago');
    expect(unreadCount(ITEMS)).toBe(2);
  });
});

@Component({
  imports: [OxNotificationList, OxNotificationItem, OxNotificationGroup],
  template: `
    <ox-notification-list [items]="items" [now]="now">
      <ng-template oxNotificationItem let-view><b class="mine">{{ view.item.id }}:{{ view.unread }}</b></ng-template>
      <ng-template oxNotificationGroup let-group><i class="grp">{{ group.label }} ({{ group.count }})</i></ng-template>
    </ox-notification-list>
  `,
})
class Slots {
  readonly items = ITEMS;
  readonly now = NOW;
}

@Component({
  imports: [OxNotificationList, OxNotificationEmpty],
  template: `<ox-notification-list [items]="[]"><ng-template oxNotificationEmpty><em class="all-done" [textContent]="'All done'"></em></ng-template></ox-notification-list>`,
})
class EmptySlot {}

@Component({
  imports: [OxNotificationList],
  template: `
    <ng-template #state><span class="skeleton" [textContent]="'Loading'"></span></ng-template>
    <ox-notification-list [items]="items" [stateTemplate]="state" />
  `,
})
class StateSlot {
  readonly items = ITEMS;
}

describe('OxNotificationList', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxNotificationList);
    for (const [name, value] of Object.entries({ items: ITEMS, now: NOW, timeZone: 'UTC', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture;
  }

  it('groups newest first, marks the unread and names the region', () => {
    const fixture = render({ pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.getAttribute('role')).toBe('region');
    expect(host.getAttribute('aria-label')).toBe('Notifications');
    expect([...host.querySelectorAll('h3')].map((h) => h.textContent?.trim())).toEqual(['Today', 'Yesterday', 'Earlier']);
    expect([...host.querySelectorAll('li')].map((li) => li.querySelector('.ox-notification-list-title')?.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['Unread: Title new', 'Unread: Title mid', 'Title old']);
    expect(host.querySelectorAll('.ox-notification-list-item-unread').length).toBe(2);
    expect(host.querySelector('.ox-notification-list-count')?.textContent).toBe('2 unread');
    expect(host.querySelector('li time')?.getAttribute('datetime')).toBe('2026-11-08T09:30:00.000Z');
    expect(host.querySelector('section[aria-labelledby]')?.getAttribute('aria-labelledby')).toBe(host.querySelector('h3')?.id);
    fixture.destroy();
  });

  it('has a real link when there is an href and reports the click', () => {
    const fixture = render();
    const opened: NotificationOpenEvent[] = [];
    fixture.componentInstance.onOpen.subscribe((event) => {
      event.event.preventDefault();
      opened.push(event);
    });
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.ox-notification-list-title')!;
    expect(link.getAttribute('href')).toBe('/mail/1');
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(opened.map((event) => event.item.id)).toEqual(['new']);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('a').length).toBe(1);
    fixture.destroy();
  });

  it('toggles one row and marks all read, and the severity has a word for a screen reader', () => {
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;
    const read: string[] = [];
    const unread: string[] = [];
    let all = 0;
    fixture.componentInstance.onMarkRead.subscribe((own) => read.push(own.id));
    fixture.componentInstance.onMarkUnread.subscribe((own) => unread.push(own.id));
    fixture.componentInstance.onMarkAllRead.subscribe(() => all++);
    const buttons = [...host.querySelectorAll<HTMLButtonElement>('li button')];
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Mark as read', 'Mark as read', 'Mark as unread']);
    buttons[0].click();
    buttons[2].click();
    host.querySelector<HTMLButtonElement>('header button')!.click();
    expect([read, unread, all]).toEqual([['new'], ['old'], 1]);
    expect(host.querySelector('.ox-notification-list-meta')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Critical · Mail');
    expect(host.querySelector('.ox-notification-list-severity-danger.pi-times-circle')).not.toBeNull();
    fixture.destroy();
  });

  it('disables "mark all read" with nothing unread, and one list or no header when asked', () => {
    const fixture = render({ items: [ITEMS[0]], grouped: false });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector<HTMLButtonElement>('header button')?.disabled).toBe(true);
    expect(host.querySelector('h3')).toBeNull();
    fixture.componentRef.setInput('showHeader', false);
    fixture.detectChanges();
    expect(host.querySelector('header')).toBeNull();
    fixture.destroy();
  });

  it('reads its words from the Optimus translation', () => {
    const fixture = TestBed.createComponent(OxNotificationList);
    const config = TestBed.inject(Optimus);
    config.setTranslation({ oxNotificationListEmpty: 'Niets nieuws.', aria: { oxNotificationListLabel: 'Meldingen' } } as never);
    fixture.componentRef.setInput('items', []);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-notification-list-empty')?.textContent).toBe('Niets nieuws.');
    expect(host.getAttribute('aria-label')).toBe('Meldingen');
    fixture.destroy();
  });

  it('replaces only a row\'s text with its slot; the row, dot, toggle and group stay', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['new:true', 'mid:true', 'old:false']);
    expect([...host.querySelectorAll('.grp')].map((e) => e.textContent)).toEqual(['Today (1)', 'Yesterday (1)', 'Earlier (1)']);
    expect(host.querySelectorAll('li').length).toBe(3);
    expect(host.querySelectorAll('li .ox-notification-list-dot').length).toBe(3);
    expect(host.querySelectorAll('li button').length).toBe(3);
    expect(host.querySelector('.ox-notification-list-title')).toBeNull();
    expect(host.querySelectorAll('h3').length).toBe(3);
    fixture.destroy();
  });

  it('draws your own empty text and keeps the header with a state in place of the list', () => {
    const empty = TestBed.createComponent(EmptySlot);
    empty.detectChanges();
    expect((empty.nativeElement as HTMLElement).querySelector('.all-done')?.textContent).toBe('All done');
    expect((empty.nativeElement as HTMLElement).querySelector('.ox-notification-list-empty')).toBeNull();
    empty.destroy();

    const state = TestBed.createComponent(StateSlot);
    state.detectChanges();
    const host = state.nativeElement as HTMLElement;
    expect(host.querySelector('.skeleton')?.textContent).toBe('Loading');
    expect(host.querySelector('li')).toBeNull();
    expect(host.querySelector('header button')).not.toBeNull();
    state.destroy();
  });
});
