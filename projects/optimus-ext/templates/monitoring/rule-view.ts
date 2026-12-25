import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { AlertStates } from './alert-states';
import { Alerts } from './alerts';
import { Boards } from './boards';
import { Desk } from './desk';
import { Explorer } from './explorer';
import { LOOK } from './look';
import { Numbers } from './numbers';
import { LabelList, PlaceLink, SeverityMark, StateTag } from './parts';
import { RuleChart } from './rule-chart';
import { format } from './units';
import { conditionOf } from './watch';

/** One rule: what it looks at with its limit, how it was in the last day, and who hears about it. */
@Component({
  selector: 'ox-monitoring-rule-view',
  imports: [AlertStates, Button, LabelList, OxEmptyState, OxTimeAgo, PlaceLink, RuleChart, SeverityMark, StateTag, Tag],
  template: `
    @if (alerts.rule(id()); as own) {
      <header class="line wrap">
        <ox-monitoring-severity [severity]="own.severity" [named]="true" />
        <span class="muted">{{ condition() }}</span>
        @if (own.paused) { <p-tag severity="secondary" icon="pi pi-pause" value="Paused" /> }
        <span class="grow"></span>
        @if (desk.edits()) {
          <p-button size="small" severity="secondary" [text]="true" [icon]="own.paused ? 'pi pi-play' : 'pi pi-pause'" [label]="own.paused ? 'Watch again' : 'Pause'" (onClick)="alerts.pause([own.id], !own.paused)" />
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="alerts.removeRule(own.id)" />
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-compass" label="Explore" (onClick)="explore()" />
          <p-button size="small" icon="pi pi-pencil" label="Change" (onClick)="alerts.editing.set(own)" />
        }
      </header>
      <section class="box" aria-label="What it looks at">
        @if (alerts.troubleOf(own.id); as wrong) { <p class="pad bad">{{ wrong }}</p> }
        @else { <ox-monitoring-rule-chart class="pad" [rule]="own" [answer]="answer()" [span]="alerts.span()" /> }
        <p class="code pad query">{{ own.query }}</p>
      </section>
      @if (lines().length) {
        <section class="box">
          <header><h2 class="sub">The last day</h2></header>
          <div class="pad"><ox-monitoring-alert-states [alerts]="lines()" [span]="alerts.span()" /></div>
        </section>
        <section class="box">
          <header><h2 class="sub">Now</h2></header>
          <ul>@for (one of lines(); track one.id) { <li><ox-monitoring-state [state]="one.state" [quiet]="!!one.silence" /><span class="grow">{{ one.name || own.name }}</span><strong class="number">{{ value(one.value) }}</strong><span class="muted small">@if (one.older) {over }<ox-time-ago [at]="one.since" /></span></li> }</ul>
        </section>
      }
      <section class="box">
        <header><h2 class="sub">What happens then</h2></header>
        <dl>
          <dt>It says</dt><dd>{{ own.summary }}</dd>
          <dt>Its labels</dt><dd><ox-monitoring-labels [labels]="own.labels" /></dd>
          <dt>Tells</dt><dd>@for (one of told(); track one.id) { <a class="link" [oxPlace]="{ page: 'alerts', tab: 'contacts' }">{{ one.name }}</a> } @empty { Nobody }</dd>
          @if (boards.get(own.board); as board) { <dt>Look at</dt><dd><a class="link" [oxPlace]="{ page: 'boards', board: board.id }">{{ board.title }}</a></dd> }
        </dl>
      </section>
    } @else { <ox-empty-state kind="no-results" title="This rule is not there" text="It may have been deleted." actionLabel="All rules" (onAction)="desk.place.set({ page: 'alerts', tab: 'rules' })" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; padding-top: 1rem; }
    .pad { padding: 0.75rem 1rem; }
    .query { border-top: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); overflow-wrap: anywhere; }
    li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; padding: 0.25rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li ox-monitoring-state { min-width: 7rem; }
    li ox-time-ago { min-width: 11rem; text-align: end; }
    @container (max-width: 34rem) { li { flex-wrap: wrap; gap: 0 0.75rem; padding-block: 0.5rem; } li ox-monitoring-state { min-width: 0; } li ox-time-ago { flex: 1 0 100%; text-align: start; } }
    dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0.625rem 1.5rem; padding: 0.875rem 1rem; }
    dt { color: var(--p-text-muted-color); }
    dd { display: flex; flex-wrap: wrap; gap: 0 1rem; overflow-wrap: anywhere; }
    dd .link { text-decoration: underline; text-decoration-color: var(--p-content-border-color); text-underline-offset: 0.2em; }
  `],
})
export class RuleView {
  protected readonly alerts = inject(Alerts);
  protected readonly boards = inject(Boards);
  protected readonly desk = inject(Desk);
  private readonly explorer = inject(Explorer);
  private readonly numbers = inject(Numbers);
  readonly id = input.required<string>();
  protected readonly lines = computed(() => this.alerts.of(this.id()));
  protected readonly answer = computed(() => this.numbers.ask([{ id: 'A', text: this.alerts.rule(this.id())!.query, name: '' }], this.alerts.span(), {}));
  protected readonly condition = computed(() => `Goes off when it is ${conditionOf(this.alerts.rule(this.id())!)}`);
  protected readonly told = computed(() => { const own = this.alerts.rule(this.id())!; return this.alerts.toldAbout({ labels: { alert: own.name, severity: own.severity, ...own.labels } }); });

  protected value(own: number | null): string {
    return format(own, this.alerts.rule(this.id())!.unit);
  }
  protected explore(): void {
    this.desk.show('explore');
    this.explorer.ask('metrics', this.alerts.rule(this.id())!.query);
  }
}
