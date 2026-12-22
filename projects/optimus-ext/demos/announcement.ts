import { Component, signal } from '@angular/core';
import { OxAnnouncement, OxAnnouncementContent } from 'optimus-ext/announcement';

/**
 * Basic
 * A notice with an action. The close is remembered in this browser, per `id`; a new id shows the notice again.
 */
@Component({
  selector: 'ox-demo-announcement-basic',
  imports: [OxAnnouncement],
  template: `
    <ox-announcement id="demo-whats-new" title="New in the app" message="Notes can be pinned to the top of a list." severity="info" actionLabel="What is new" href="#whats-new" (onAction)="$event.originalEvent.preventDefault()" />
  `,
})
export class AnnouncementBasicDemo {}

/**
 * A period and a page that remembers
 * The notice shows between `from` and `until` and keeps itself in step with the clock. With `remember="page"` nothing is stored: `onDismiss` is where the page remembers, and `dismissed` its answer.
 */
@Component({
  selector: 'ox-demo-announcement-page',
  imports: [OxAnnouncement],
  template: `
    <ox-announcement
      id="demo-maintenance"
      title="Planned maintenance"
      message="The app is read-only on Sunday between 02:00 and 04:00."
      severity="warn"
      from="2026-10-01T00:00:00Z"
      until="2099-01-01T00:00:00Z"
      remember="page"
      [dismissed]="closed()"
      (onDismiss)="closed.set(true)"
    />
    <p>{{ closed() ? 'The page remembers it was closed.' : 'Not closed yet.' }}</p>
  `,
})
export class AnnouncementPageDemo {
  readonly closed = signal(false);
}

/**
 * Content
 * `oxAnnouncementContent` draws the words; the icon, the action and the close button stay.
 */
@Component({
  selector: 'ox-demo-announcement-content',
  imports: [OxAnnouncement, OxAnnouncementContent],
  template: `
    <ox-announcement id="demo-content" severity="success" [dismissible]="false">
      <ng-template oxAnnouncementContent><strong>Backup finished</strong>. <a href="#backups">See the backups</a></ng-template>
    </ox-announcement>
  `,
})
export class AnnouncementContentDemo {}
