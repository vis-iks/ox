import { Component, computed, inject, input } from '@angular/core';
import { type OxActivityItem, OX_ACTIVITY_FEED_IMPORTS } from 'optimus-ext/activity-feed';
import { Desk } from './desk';
import type { Event, Happening } from './model';
import { Face, PageRef } from './parts';

const VERBS: Readonly<Record<Happening, string>> = { made: 'wrote', changed: 'changed', said: 'said something about', moved: 'moved', checked: 'checked', archived: 'archived' };

/** What happened to pages, by day. */
@Component({
  selector: 'ox-wiki-events',
  imports: [Face, OX_ACTIVITY_FEED_IMPORTS, PageRef],
  template: `
    <ox-activity-feed [items]="items()" [emptyText]="none()">
      <ng-template oxActivityAvatar let-own><ox-wiki-face size="small" [id]="$any(own.item.data).by" /></ng-template>
      <ng-template oxActivityLine let-own><strong>{{ own.item.actor.name }}</strong> {{ own.item.action }} <ox-wiki-link [id]="$any(own.item.data).page" />@if (own.item.detail) { <span class="note">{{ own.item.detail }}</span> }</ng-template>
    </ox-activity-feed>
  `,
  styles: `:host { display: block; min-width: 0; } strong { font-weight: 600; } .note { display: block; color: var(--p-text-muted-color); }`,
})
export class EventList {
  private readonly desk = inject(Desk);
  readonly events = input.required<readonly Event[]>();
  readonly none = input('Nothing happened yet.');
  protected readonly items = computed<readonly OxActivityItem[]>(() => this.events().map(({ id, at, by, page, kind, text }) => ({ id, at, actor: { name: this.desk.person(by).name }, action: VERBS[kind], detail: text || null, data: { by, page } })));
}
