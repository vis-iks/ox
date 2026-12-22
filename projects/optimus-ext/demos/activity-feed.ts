import { Component } from '@angular/core';
import { OxActivityAvatar, OxActivityFeed, OxActivityLine, type OxActivityItem } from 'optimus-ext/activity-feed';

const NOW = Date.parse('2026-11-08T12:00:00Z');
const MINUTE = 60_000;

const ITEMS: readonly OxActivityItem[] = [
  { id: 'a', at: NOW - 12 * MINUTE, actor: { name: 'Ines Carvalho', href: '#people/ines' }, action: 'opened', entity: { label: 'INC-1042', href: '#incidents/1042' }, detail: 'checkout-api p95 above 800 ms' },
  { id: 'b', at: NOW - 2 * 60 * MINUTE, actor: { name: 'Tom de Vries' }, action: 'closed', entity: { label: 'INC-1038' } },
  { id: 'c', at: NOW - 30 * 60 * MINUTE, actor: { name: 'Ines Carvalho' }, action: 'commented on', entity: { label: 'INC-1031' }, detail: 'Rolled back the deploy.' },
  { id: 'd', at: NOW - 4 * 24 * 60 * MINUTE, actor: { name: 'Scheduler' }, action: 'ran', entity: { label: 'nightly-backup' }, icon: 'pi pi-cog' },
];

/**
 * Grouped by day
 * Newest first under Today, Yesterday and then dates, with a relative time and the exact time as its hint. Names and entities with an `href` are links.
 */
@Component({
  selector: 'ox-demo-activity-feed-basic',
  imports: [OxActivityFeed],
  template: `<ox-activity-feed [items]="items" [now]="now" timeZone="Europe/Amsterdam" (onLink)="$event.originalEvent.preventDefault()" />`,
})
export class ActivityFeedBasicDemo {
  readonly items = ITEMS;
  readonly now = NOW;
}

/**
 * States
 * Loading, error and empty are built in; `emptyText` replaces the empty words.
 */
@Component({
  selector: 'ox-demo-activity-feed-states',
  imports: [OxActivityFeed],
  template: `
    <ox-activity-feed [items]="[]" [now]="now" [loading]="true" />
    <ox-activity-feed [items]="[]" [now]="now" error="The feed could not be loaded." />
    <ox-activity-feed [items]="[]" [now]="now" emptyText="Nothing happened here yet." />
  `,
})
export class ActivityFeedStatesDemo {
  readonly now = NOW;
}

/**
 * Slots
 * `oxActivityAvatar` draws a person's avatar (the system keeps its icon) and `oxActivityLine` its text; the days, the thread and the time stay.
 */
@Component({
  selector: 'ox-demo-activity-feed-slots',
  imports: [OxActivityFeed, OxActivityAvatar, OxActivityLine],
  template: `
    <ox-activity-feed [items]="items" [now]="now" timeZone="Europe/Amsterdam">
      <ng-template oxActivityAvatar let-view><span aria-hidden="true">●</span></ng-template>
      <ng-template oxActivityLine let-view><strong>{{ view.item.actor.name }}</strong> {{ view.item.action }} {{ view.item.entity?.label }}</ng-template>
    </ox-activity-feed>
  `,
})
export class ActivityFeedSlotsDemo {
  readonly items = ITEMS.slice(0, 3);
  readonly now = NOW;
}
