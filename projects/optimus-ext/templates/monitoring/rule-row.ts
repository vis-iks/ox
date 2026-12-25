import { Component, computed, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Alerts } from './alerts';
import { Desk } from './desk';
import { LOOK } from './look';
import type { AlertState, Rule } from './model';
import { PlaceLink, SeverityMark, StateTag } from './parts';
import { WATCHED, conditionOf } from './watch';
import { count, lasting, listed } from './words';

const WORST: readonly AlertState[] = ['firing', 'waiting', 'empty', 'fine'];

/** One rule in the list: how it is, how its last day was, and who hears about it. */
@Component({
  selector: 'ox-monitoring-rule-row',
  imports: [Button, PlaceLink, SeverityMark, StateTag, Tag],
  template: `
    @let own = rule();
    <ox-monitoring-severity [severity]="own.severity" />
    <div class="text"><a class="link strong" [oxPlace]="{ page: 'alerts', tab: 'rules', rule: own.id }">{{ own.name }}</a><span class="muted small">{{ detail() }}</span></div>
    <span class="day" role="img" [attr.aria-label]="day().text" [title]="day().text">@for (part of day().parts; track $index) { <i [style.left.%]="part.left" [style.width.%]="part.width"></i> }</span>
    @if (own.paused) { <p-tag severity="secondary" icon="pi pi-pause" value="Paused" /> }
    @else if (alerts.troubleOf(own.id)) { <p-tag severity="warn" icon="pi pi-exclamation-triangle" value="Broken" [title]="alerts.troubleOf(own.id)!" /> }
    @else { <ox-monitoring-state [state]="state().is" [quiet]="state().quiet" /> }
    @if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'Menu of ' + own.name" (onClick)="menu.emit($event)" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr) 9rem 7rem auto; align-items: center; gap: 0.75rem; min-height: 3.5rem; padding: 0.375rem 0.5rem 0.375rem 1rem; }
    :host(.look) { padding-inline-end: 1rem; }
    .text { display: grid; }
    .text .link { justify-self: start; font-weight: 500; }
    .day { position: relative; height: 0.625rem; border-radius: 1rem; background: color-mix(in srgb, var(--p-green-500) 22%, var(--p-content-background)); overflow: hidden; }
    .day i { position: absolute; inset-block: 0; min-width: 3px; background: light-dark(var(--p-red-500), var(--p-red-400)); }
    :host(.paused) .day { background: var(--p-content-hover-background); }
    :is(p-tag, ox-monitoring-state) { justify-self: start; }
    @container (max-width: 48rem) { :host { grid-template-columns: auto minmax(0, 1fr) auto auto; } .day { display: none; } }
  `],
  host: { '[class.paused]': 'rule().paused', '[class.look]': '!desk.edits()' },
})
export class RuleRow {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  readonly rule = input.required<Rule>();
  readonly menu = output<Event>();
  private readonly lines = computed(() => this.alerts.of(this.rule().id));
  /** How it is with the worst of its lines. */
  protected readonly state = computed(() => {
    const is = WORST.find((state) => this.lines().some((own) => own.state === state)) ?? 'empty';
    const wrong = this.lines().filter((own) => own.state === is);
    return { is, quiet: is !== 'fine' && is !== 'empty' && wrong.every(({ silence }) => silence) };
  });
  protected readonly detail = computed(() => {
    const told = this.alerts.toldAbout({ labels: { alert: this.rule().name, severity: this.rule().severity, ...this.rule().labels } }).map(({ name }) => name);
    const over = conditionOf(this.rule());
    return `${over[0].toUpperCase()}${over.slice(1)}. ${told.length ? `Tells ${listed(told)}` : 'Tells nobody'}`;
  });
  /** When it went off in the last day, whatever line it was. */
  protected readonly day = computed(() => {
    const { from } = this.alerts.span();
    const off = this.lines().flatMap(({ stretches }) => stretches.filter(({ state }) => state === 'firing'));
    const lasted = off.reduce((sum, { from: begin, to }) => sum + to - begin, 0);
    return { text: this.rule().paused ? 'Not watched' : off.length ? `Went off ${count(off.length, 'time')} in the last day, for ${lasting(Math.min(lasted, WATCHED))}` : 'Did not go off in the last day', parts: off.map((own) => ({ left: ((own.from - from) / WATCHED) * 100, width: ((own.to - own.from) / WATCHED) * 100 })) };
  });
}
