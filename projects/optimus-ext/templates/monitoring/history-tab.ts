import { Component, computed, inject, signal } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxEventTimeline, type OxTimelineEvent, type OxTimelineLane } from 'optimus-ext/event-timeline';
import { Alerts, type Went } from './alerts';
import { Clock } from './clock';
import { SEVERITIES } from './colours';
import { LOOK } from './look';
import { PlaceLink, SeverityMark } from './parts';
import { dayWord, lasting } from './words';

/** What went off in the last day: on a line for each rule, and as a list. */
@Component({
  selector: 'ox-monitoring-alert-history',
  imports: [OxEmptyState, OxEventTimeline, PlaceLink, SeverityMark],
  template: `
    @if (alerts.went().length) {
      <section class="box" aria-label="Over time"><ox-event-timeline ariaLabel="What went off, for each rule" lanesLabel="Rule" [events]="events()" [lanes]="lanes()" [timeZone]="clock.zone()" [window]="day()" [(selectedId)]="picked" /></section>
      <section class="box">
        <header><h2 class="sub">The last day</h2><span class="muted small">{{ alerts.went().length }}</span></header>
        <ul>
          @for (own of alerts.went(); track own.id) {
            <li [class.picked]="own.id === picked()">
              <ox-monitoring-severity [severity]="own.alert.rule.severity" />
              <div class="text"><a class="link strong" [oxPlace]="{ page: 'alerts', tab: 'rules', rule: own.alert.rule.id }">{{ own.alert.rule.name }}</a><span class="muted small">{{ own.alert.name }}</span></div>
              <div class="when small"><span class="number">{{ when(own) }}</span><span class="muted">{{ lasted(own) }}</span></div>
            </li>
          }
        </ul>
      </section>
    } @else { <ox-empty-state icon="pi pi-check-circle" title="Nothing went off in the last day" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    ox-event-timeline { display: block; margin: -1px; }
    li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.75rem; padding: 0.5rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .picked { background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-content-background)); }
    .text, .when { display: grid; }
    .when { text-align: end; }
  `],
})
export class HistoryTab {
  protected readonly alerts = inject(Alerts);
  protected readonly clock = inject(Clock);
  protected readonly picked = signal<string | null>(null);
  protected readonly day = computed(() => { const { from, to } = this.alerts.span(); return { from, to }; });
  protected readonly lanes = computed<readonly OxTimelineLane[]>(() => [...new Map(this.alerts.went().map(({ alert: { rule } }) => [rule.id, { id: rule.id, label: rule.name }])).values()]);
  protected readonly events = computed<readonly OxTimelineEvent[]>(() => this.alerts.went().map(({ id, alert, stretch }) => ({ id, laneId: alert.rule.id, start: stretch.from, end: stretch.to, label: alert.name || alert.rule.name, severity: SEVERITIES[alert.rule.severity].severity, statusText: SEVERITIES[alert.rule.severity].name })));

  protected when({ stretch: { from } }: Went): string {
    return dayWord(from, this.clock.zone());
  }
  /** What goes off now has no end yet. */
  protected lasted({ alert, stretch }: Went): string {
    const ended = alert.stretches.at(-1) !== stretch;
    const whole = stretch.from <= this.alerts.span().from + this.alerts.span().step;
    return `For ${whole ? 'more than ' : ''}${lasting(stretch.to - stretch.from)}${ended ? '' : ', still going'}`;
  }
}
