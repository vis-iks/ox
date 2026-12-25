import { Component, computed, inject } from '@angular/core';
import { Tab, TabList, Tabs } from '@openng/optimus-ui/tabs';
import { AlertsNow } from './alerts-now';
import { Alerts } from './alerts';
import { ContactsTab } from './contacts-tab';
import { Desk } from './desk';
import { HistoryTab } from './history-tab';
import type { AlertsTab } from './model';
import { RoutesTab } from './routes-tab';
import { RuleView } from './rule-view';
import { RulesTab } from './rules-tab';
import { SilencesTab } from './silences-tab';

const TABS: readonly { readonly id: AlertsTab; readonly name: string }[] = [{ id: 'now', name: 'Now' }, { id: 'rules', name: 'Rules' }, { id: 'history', name: 'History' }, { id: 'silences', name: 'Silences' }, { id: 'routes', name: 'Who is told' }, { id: 'contacts', name: 'Contacts' }];

/** Alerts: what is going off, what is watched, and who hears about it. */
@Component({
  selector: 'ox-monitoring-alerts',
  imports: [AlertsNow, ContactsTab, HistoryTab, RoutesTab, RuleView, RulesTab, SilencesTab, Tab, TabList, Tabs],
  template: `
    @if (desk.place().rule; as rule) { <ox-monitoring-rule-view [id]="rule" /> }
    @else {
      <p-tabs [value]="alerts.tab()" (valueChange)="desk.place.set({ page: 'alerts', tab: $any($event) })"><p-tablist>@for (own of tabs; track own.id) { <p-tab [value]="own.id">{{ own.name }}@if (many()[own.id]; as many) { <span class="many">{{ many }}</span> }</p-tab> }</p-tablist></p-tabs>
      @switch (alerts.tab()) {
        @case ('now') { <ox-monitoring-alerts-now /> }
        @case ('rules') { <ox-monitoring-rules /> }
        @case ('history') { <ox-monitoring-alert-history /> }
        @case ('silences') { <ox-monitoring-silences /> }
        @case ('routes') { <ox-monitoring-routes /> }
        @case ('contacts') { <ox-monitoring-contacts /> }
      }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 72rem; margin: 0 auto; }
    .many { margin-inline-start: 0.375rem; font-weight: 400; opacity: 0.75; }
  `,
})
export class AlertsPage {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  protected readonly tabs = TABS;
  protected readonly many = computed<Partial<Record<AlertsTab, number>>>(() => ({ now: this.alerts.open().length, rules: this.alerts.rules().length, silences: this.alerts.active().length }));
}
