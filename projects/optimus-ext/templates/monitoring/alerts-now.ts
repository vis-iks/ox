import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Alerts } from './alerts';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Alert } from './model';
import { LabelList, PlaceLink, SeverityMark, StateTag } from './parts';
import { listed } from './words';

/** What needs somebody now, and what is kept quiet. */
@Component({
  selector: 'ox-monitoring-alerts-now',
  imports: [Button, LabelList, OxEmptyState, OxTimeAgo, PlaceLink, SeverityMark, StateTag],
  template: `
    @for (group of groups(); track group.name) {
      <section class="box">
        <header><h2 class="sub">{{ group.name }}</h2><span class="muted small">{{ group.all.length }}</span></header>
        <ul>
          @for (own of group.all; track own.id) {
            <li>
              <ox-monitoring-severity [severity]="own.rule.severity" />
              <div class="text">
                <div class="line wrap"><a class="link strong" [oxPlace]="{ page: 'alerts', tab: 'rules', rule: own.rule.id }">{{ own.rule.name }}</a><ox-monitoring-state [state]="own.state" [quiet]="!!own.silence" /></div>
                <p>{{ own.summary }}</p>
                <ox-monitoring-labels [labels]="own.labels" [without]="['alert', 'severity']" />
                <p class="muted small">{{ told(own) }}</p>
              </div>
              <div class="side">
                <span class="muted small">@if (own.older) {over }<ox-time-ago [at]="own.since" /></span>
                <div class="line">
                  @if (own.rule.board; as board) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-th-large" label="Dashboard" (onClick)="desk.open(board)" /> }
                  @if (desk.edits() && !own.silence) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-bell-slash" label="Silence" [ariaLabel]="'Silence ' + own.rule.name + ' ' + own.name" (onClick)="hush(own)" /> }
                </div>
              </div>
            </li>
          }
        </ul>
      </section>
    } @empty { <ox-empty-state icon="pi pi-check-circle" title="Nothing is going off" [text]="'All ' + alerts.rules().length + ' rules are fine.'" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 0.75rem; padding: 0.875rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li > ox-monitoring-severity { line-height: 1.75rem; align-self: start; font-size: 1.125rem; }
    .text { display: grid; gap: 0.25rem; }
    .side { display: grid; justify-items: end; align-content: space-between; gap: 0.5rem; }
    @container (max-width: 44rem) { .side { grid-column: 2; justify-items: start; } }
  `],
})
export class AlertsNow {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  protected readonly groups = computed(() => {
    const all = this.alerts.open();
    return [
      { name: 'Going off', all: all.filter(({ state, silence }) => state === 'firing' && !silence) },
      { name: 'About to', all: all.filter(({ state, silence }) => state === 'waiting' && !silence) },
      { name: 'Kept quiet', all: all.filter(({ silence }) => silence) },
    ].filter((own) => own.all.length);
  });

  protected told(own: Alert): string {
    const names = this.alerts.toldAbout(own).map(({ name }) => name);
    const silence = this.alerts.silences().find(({ id }) => id === own.silence);
    if (silence) return silence.why;
    return own.state === 'waiting' ? `${listed(names)} will hear when it lasts ${own.rule.hold} min` : `${listed(names)} ${names.length === 1 ? 'knows' : 'know'}`;
  }
  /** Begins a silence for this alert: its own labels, not those of the rule. */
  protected hush({ labels, rule }: Alert): void {
    const own = Object.entries(labels).filter(([name]) => !['severity', ...Object.keys(rule.labels)].includes(name));
    this.alerts.silencing.set({ matchers: own.map(([label, value]) => ({ label, op: '=', value })) });
  }
}
