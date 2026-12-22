import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxActivityAvatar, OxActivityFeed, OxActivityLine, type OxActivityLinkEvent } from './activity-feed';
import { type OxActivityItem, activityDayBucket, activityGroups, activityInitials, formatActivityExact, formatActivityTime } from './activity-feed-model';

const NOW = Date.parse('2026-11-08T12:00:00Z');
const MIN = 60_000;
const LABELS = { today: 'Today', yesterday: 'Yesterday' };

const ITEMS: readonly OxActivityItem[] = [
  { id: 'c', at: '2026-11-06T09:00:00Z', actor: { name: 'Tom de Vries' }, action: 'closed', entity: { label: 'INC-1038' } },
  { id: 'a', at: NOW - 12 * MIN, actor: { name: 'Ines Carvalho', href: '/people/ines' }, action: 'opened', entity: { label: 'INC-1042', href: '/incidents/1042' }, detail: 'checkout-api p95 above 800 ms' },
  { id: 'b', at: new Date(NOW - 20 * 60 * MIN), actor: { name: 'Ines Carvalho' }, action: 'commented on', entity: { label: 'INC-1031' } },
  { id: 'x', at: 'soon', actor: { name: 'Nobody' }, action: 'did' },
  { id: 's', at: NOW - 5 * MIN, actor: { name: 'Scheduler' }, action: 'ran', entity: { label: 'nightly-backup' }, icon: 'pi pi-cog' },
];

describe('activity feed model', () => {
  it('groups newest first by day in the zone, and leaves out a time it cannot read', () => {
    const groups = activityGroups(ITEMS, { now: NOW, timeZone: 'UTC', locale: 'en', labels: LABELS });
    expect(groups.map((group) => [group.label, group.views.map((view) => view.item.id)])).toEqual([
      ['Today', ['s', 'a']],
      ['Yesterday', ['b']],
      ['Fri, Nov 6', ['c']],
    ]);
  });

  it('moves the day boundary with the zone', () => {
    const lateEvening = Date.parse('2026-11-07T23:30:00Z');
    expect(activityDayBucket(lateEvening, NOW, 'UTC')).toBe('yesterday');
    expect(activityDayBucket(lateEvening, NOW, 'Asia/Tokyo')).toBe('today');
  });

  it('says how long ago in the largest unit, and "now" under 45 seconds', () => {
    expect(formatActivityTime(NOW - 12 * MIN, NOW, 'en')).toMatch(/12 min/);
    expect(formatActivityTime(NOW - 30_000, NOW, 'en')).toBe('now');
    expect(formatActivityTime(NOW - 36 * 60 * MIN, NOW, 'en')).toBe('yesterday');
    expect(formatActivityTime(NOW - 12 * MIN, NOW, 'nl')).toMatch(/12 min/);
    expect(formatActivityExact(NOW, 'en', 'Europe/Amsterdam')).toMatch(/13:00/);
  });

  it('makes initials', () => {
    expect(activityInitials('Ada Lovelace')).toBe('AL');
    expect(activityInitials('dev')).toBe('DE');
  });
});

@Component({
  imports: [OxActivityFeed],
  template: `<ox-activity-feed [items]="items()" [now]="now" timeZone="UTC" [loading]="loading()" [error]="error()" [emptyText]="emptyText()" (onLink)="links.push($event)" />`,
})
class Host {
  readonly items = signal<readonly OxActivityItem[]>(ITEMS);
  readonly now = NOW;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly emptyText = signal<string | null>(null);
  readonly links: OxActivityLinkEvent[] = [];
}

@Component({
  imports: [OxActivityFeed, OxActivityLine, OxActivityAvatar],
  template: `
    <ox-activity-feed [items]="items" [now]="now" timeZone="UTC">
      <ng-template oxActivityAvatar let-view><b class="mine-avatar">{{ view.item.actor.name.charAt(0) }}</b></ng-template>
      <ng-template oxActivityLine let-view><i class="mine-line">{{ view.item.action }} at {{ view.relative }}</i></ng-template>
    </ox-activity-feed>
  `,
})
class SlotHost {
  readonly items = ITEMS.slice(1, 2);
  readonly now = NOW;
}

describe('OxActivityFeed', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance, root: fixture.nativeElement as HTMLElement };
  };

  it('draws a section per day with a list, and a time with its instant', async () => {
    const { root } = await setup();
    const sections = [...root.querySelectorAll('section')];
    expect(sections.map((section) => section.getAttribute('aria-label'))).toEqual(['Today', 'Yesterday', 'Fri, Nov 6']);
    expect(root.querySelectorAll('li')).toHaveLength(4);
    const time = root.querySelector('time')!;
    expect(time.getAttribute('datetime')).toBe(new Date(NOW - 5 * MIN).toISOString());
    expect(time.textContent).toMatch(/5 min/);
    expect(time.getAttribute('tabindex')).toBe('0');
  });

  it('uses an icon for the system and the initials for a person', async () => {
    const { root } = await setup();
    const rows = [...root.querySelectorAll('li')];
    expect(rows[0].querySelector('.ox-activity-feed-system')).not.toBeNull();
    expect(rows[1].querySelector('.p-avatar')?.textContent?.trim()).toBe('IC');
  });

  it('makes a name and an entity with an address links and reports a press', async () => {
    const { root, host } = await setup();
    const links = [...root.querySelectorAll<HTMLAnchorElement>('a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/people/ines', '/incidents/1042']);
    for (const link of links) {
      link.addEventListener('click', (event) => event.preventDefault());
      link.click();
    }
    expect(host.links.map((link) => [link.target, link.href, link.item.id])).toEqual([
      ['actor', '/people/ines', 'a'],
      ['entity', '/incidents/1042', 'a'],
    ]);
  });

  it('shows loading, error and empty states instead of the list', async () => {
    const { fixture, host, root } = await setup();
    host.loading.set(true);
    await fixture.whenStable();
    expect(root.querySelector('ox-empty-state')).not.toBeNull();
    expect(root.querySelector('li')).toBeNull();
    host.loading.set(false);
    host.error.set('The feed failed to load.');
    await fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('The feed failed to load.');
    host.error.set(null);
    host.items.set([]);
    await fixture.whenStable();
    expect(root.textContent).toContain('No activity yet.');
    host.emptyText.set('Nothing here');
    await fixture.whenStable();
    expect(root.textContent).toContain('Nothing here');
  });

  it('lets templates draw the avatar and the line', async () => {
    const fixture = TestBed.createComponent(SlotHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.mine-avatar')?.textContent).toBe('I');
    expect(root.querySelector('.mine-line')?.textContent).toMatch(/opened at 12 min/);
    expect(root.querySelector('time')).not.toBeNull();
  });
});
