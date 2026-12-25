import { Component, inject, input } from '@angular/core';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Alerts } from './alerts';
import type { Alert } from './model';
import { PlaceLink, SeverityMark, StateTag } from './parts';

/** Alerts under each other: how bad, what, and since when. */
@Component({
  selector: 'ox-monitoring-alert-list',
  imports: [OxTimeAgo, PlaceLink, SeverityMark, StateTag],
  template: `
    @for (own of list(); track own.id) {
      <li [class.quiet]="own.silence">
        <ox-monitoring-severity [severity]="own.rule.severity" />
        <div class="text">
          <a class="name" [oxPlace]="{ page: 'alerts', tab: 'rules', rule: own.rule.id }">{{ own.rule.name }}</a>
          <span class="muted">{{ own.summary }}</span>
        </div>
        <span class="when">@if (own.silence || own.state !== 'firing') { <ox-monitoring-state [state]="own.state" [quiet]="!!own.silence" /> } @else { <span class="muted">@if (own.older) {over }<ox-time-ago [at]="own.since" /></span> }</span>
      </li>
    } @empty { <li class="none"><i class="pi pi-check-circle" aria-hidden="true"></i>Nothing is going off</li> }
  `,
  styles: `
    :host { display: block; margin: 0; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 0.625rem; padding: 0.5rem 0; font-size: 0.875rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    ox-monitoring-severity { line-height: 1.375rem; }
    .text { display: grid; }
    .name { justify-self: start; border-radius: var(--p-content-border-radius); color: inherit; font-weight: 500; text-decoration: none; overflow-wrap: anywhere; }
    .name:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
    .muted { color: var(--p-text-muted-color); }
    .when { font-size: 0.8125rem; line-height: 1.375rem; }
    .quiet .name { font-weight: 400; }
    .none { display: flex; align-items: center; color: var(--p-text-muted-color); }
    .none i { color: light-dark(var(--p-green-600), var(--p-green-400)); }
  `,
  host: { role: 'list' },
})
export class AlertList {
  protected readonly alerts = inject(Alerts);
  readonly list = input.required<readonly Alert[]>();
}
