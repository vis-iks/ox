import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type KeyValueRow, OxKeyValueEditor } from 'optimus-ext/key-value-editor';
import { AlertStates } from './alert-states';
import { Alerts } from './alerts';
import { Boards } from './boards';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Condition, Query, Rule, Severity } from './model';
import { Numbers } from './numbers';
import { QueryEditor } from './query-editor';
import { RuleChart } from './rule-chart';
import { UNITS } from './units';
import { timesOff } from './watch';
import { count, lasting, listed, newId } from './words';

const NEW: Rule = { id: '', name: '', folder: 'services', query: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m]))', unit: 'perSecond', condition: 'above', limit: 5, upper: 10, hold: 5, severity: 'warning', labels: { team: 'platform' }, summary: '{{service}} is at {{value}}', board: null, paused: false };
const CONDITIONS: readonly { readonly id: Condition; readonly name: string }[] = [{ id: 'above', name: 'is above' }, { id: 'below', name: 'is below' }, { id: 'outside', name: 'is not between' }];
const LEVELS: readonly { readonly id: Severity; readonly name: string }[] = [{ id: 'critical', name: 'Critical' }, { id: 'warning', name: 'Warning' }, { id: 'info', name: 'Info' }];

/** Makes a rule or changes one. The chart shows its limit, and what it would have done in the last day. */
@Component({
  selector: 'ox-monitoring-rule',
  imports: [AlertStates, Button, DIALOG, FormsModule, InputNumber, InputText, OxKeyValueEditor, QueryEditor, RuleChart, Select, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="own().id ? 'Change the rule' : 'New alert rule'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(58rem, calc(100vw - 2rem))' }" [visible]="!!alerts.editing()" (visibleChange)="$event || alerts.editing.set(null)">
      @if (alerts.editing()) {
        <div class="stack">
          <div class="two">
            <div class="field"><label for="monitoring-rule-name">Name</label><input pInputText id="monitoring-rule-name" autocomplete="off" placeholder="Payments fail" [ngModel]="own().name" (ngModelChange)="set({ name: $event })" /></div>
            <div class="field"><label for="monitoring-rule-folder">Folder</label><p-select inputId="monitoring-rule-folder" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(boards.folders())" [ngModel]="own().folder" (ngModelChange)="set({ folder: $event })" /></div>
          </div>
          <section class="stack tight">
            <h3>What it looks at</h3>
            <ox-monitoring-query-editor [query]="query()" [single]="true" [named]="false" [trouble]="seen().trouble" (queryChange)="set({ query: $event.text })" />
          </section>
          <section class="stack tight">
            <h3>When it goes off</h3>
            <div class="line wrap">
              <span>When it</span>
              <p-select appendTo="body" ariaLabel="Condition" optionLabel="name" optionValue="id" [options]="$any(conditions)" [ngModel]="own().condition" (ngModelChange)="condition($event)" />
              <p-inputnumber fluid class="limit" ariaLabel="Limit" [maxFractionDigits]="6" [ngModel]="own().limit" (ngModelChange)="set({ limit: $event ?? 0 })" />
              @if (own().condition === 'outside') { <span>and</span><p-inputnumber fluid class="limit" ariaLabel="Upper limit" [maxFractionDigits]="6" [ngModel]="own().upper" (ngModelChange)="set({ upper: $event ?? 0 })" /> }
              <span>for</span><p-inputnumber fluid class="limit" ariaLabel="Minutes that it has to last" suffix=" min" [min]="0" [max]="1440" [ngModel]="own().hold" (ngModelChange)="set({ hold: $event ?? 0 })" />
              <span class="grow"></span>
              <p-select appendTo="body" ariaLabel="Unit" optionLabel="name" optionValue="id" [options]="$any(units)" [ngModel]="own().unit" (ngModelChange)="set({ unit: $event })" />
            </div>
            @if (!seen().trouble) {
              <ox-monitoring-rule-chart [rule]="own()" [answer]="answer()" [span]="alerts.span()" [movable]="true" (limited)="set({ limit: $event })" />
              <ox-monitoring-alert-states [alerts]="seen().alerts.slice(0, 8)" [span]="alerts.span()" />
              <p class="muted small" role="status">{{ would() }}</p>
            }
          </section>
          <section class="stack tight">
            <h3>What happens then</h3>
            <p-selectbutton size="small" ariaLabel="How bad it is" [options]="$any(levels)" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="own().severity" (ngModelChange)="set({ severity: $event })" />
            <div class="field"><label for="monitoring-rule-says">It says</label><input pInputText id="monitoring-rule-says" autocomplete="off" [ngModel]="own().summary" (ngModelChange)="set({ summary: $event })" /><span class="muted small">{{ says() }}</span></div>
            <div class="field"><span class="label">Labels</span><ox-key-value-editor ariaLabel="Labels" addLabel="Add a label" keyLabel="Label" [toggles]="false" [rows]="labels()" (onChange)="labels.set($event)" /></div>
            <p class="small">{{ told() }}</p>
          </section>
        </div>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="alerts.editing.set(null)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.limit { width: 7rem; } .stack { gap: 1.25rem; } .stack.tight { gap: 0.625rem; }`],
})
export class RuleDialog {
  protected readonly alerts = inject(Alerts);
  protected readonly boards = inject(Boards);
  private readonly numbers = inject(Numbers);
  protected readonly conditions = CONDITIONS;
  protected readonly levels = LEVELS;
  protected readonly units = UNITS;
  protected readonly own = linkedSignal<Rule>(() => ({ ...NEW, ...this.alerts.editing(), id: this.alerts.editing()?.id ?? '' }));
  /** As rows, so that a label without a name yet stays where it is. */
  protected readonly labels = linkedSignal<readonly KeyValueRow[]>(() => Object.entries({ ...NEW, ...this.alerts.editing() }.labels).map(([key, value]) => ({ key, value, enabled: true })));
  protected readonly query = computed<Query>(() => ({ id: 'A', text: this.own().query, name: '' }), { equal: (a, b) => a.text === b.text });
  private readonly whole = computed<Rule>(() => ({ ...this.own(), labels: Object.fromEntries(this.labels().filter(({ key }) => key.trim()).map(({ key, value }) => [key.trim(), value])) }));
  protected readonly answer = computed(() => (this.alerts.editing() ? this.numbers.ask([this.query()], this.alerts.span(), {}) : { times: [], series: [], troubles: [] }));
  protected readonly seen = computed(() => (this.alerts.editing() ? this.alerts.look(this.whole(), this.alerts.span()) : { alerts: [], trouble: null }));
  /** What it would have done, for whoever looks for the right limit. */
  protected readonly would = computed(() => {
    const { alerts } = this.seen();
    const times = alerts.reduce((sum, { stretches }) => sum + timesOff(stretches), 0);
    const lasted = alerts.flatMap(({ stretches }) => stretches).filter(({ state }) => state === 'firing').reduce((sum, { from, to }) => sum + to - from, 0);
    return times ? `In the last day it would have gone off ${count(times, 'time')}, for ${lasting(lasted)} together. Drag the line to change the limit.` : 'In the last day it would not have gone off. Drag the line to change the limit.';
  });
  protected readonly says = computed(() => { const { alerts } = this.seen(); const one = alerts.find(({ state }) => state === 'firing') ?? alerts[0]; return one ? `Now: ${one.summary}` : 'It can use {{value}} and the name of a label between {{ and }}'; });
  protected readonly told = computed(() => {
    const names = this.alerts.toldAbout({ labels: { alert: this.own().name, severity: this.own().severity, ...this.whole().labels } }).map(({ name }) => name);
    return names.length ? `${listed(names)} will hear about it.` : 'Nobody will hear about it: no route fits these labels.';
  });
  protected readonly ready = computed(() => !!this.own().name.trim() && !this.seen().trouble && (this.own().condition !== 'outside' || this.own().upper > this.own().limit));

  protected set(patch: Partial<Rule>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected condition(condition: Condition): void {
    this.set({ condition, ...(condition === 'outside' && this.own().upper <= this.own().limit ? { upper: this.own().limit * 2 || 1 } : {}) });
  }
  protected save(): void {
    if (!this.ready()) return;
    this.alerts.saveRule({ ...this.whole(), name: this.own().name.trim(), id: this.own().id || newId('rule') });
    this.alerts.editing.set(null);
  }
}
