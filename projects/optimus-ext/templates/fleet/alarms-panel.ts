import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { AlarmDetail } from './alarm-detail';
import { ALARM_KINDS, type AlarmKind, Alarms } from './alarms';
import { Fleet } from './fleet-store';
import { dayKey, daysBack } from './history';
import { LOOK } from './look';
import { RulesPanel } from './rules-panel';

/** What went wrong, day by day, to look at and deal with; or the rules behind it. */
@Component({
  selector: 'ox-fleet-alarms',
  imports: [AlarmDetail, Button, DatePipe, FormsModule, OxEmptyState, RulesPanel, Select, SelectButton],
  template: `
    @if (alarms.open(); as open) {
      <ox-fleet-alarm [alarm]="open" />
    } @else {
      <p-selectbutton class="all" size="small" ariaLabel="View" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" />
      @if (view() === 'rules') {
        <ox-fleet-rules />
      } @else {
        <div class="line tight filters">
          <p-select size="small" ariaLabel="Kind" [options]="kindOptions" optionLabel="label" optionValue="value" [ngModel]="kind()" (ngModelChange)="kind.set($event)" />
          <p-select size="small" ariaLabel="Vehicle" filter filterBy="label" [options]="vehicles()" optionLabel="label" optionValue="value" [ngModel]="vehicle()" (ngModelChange)="vehicle.set($event)" />
        </div>
        @if (view() === 'open' && shown().length > 1) { <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-check" [label]="'Deal with all ' + shown().length" (onClick)="alarms.finish(ids())" /> }
        @for (day of days(); track day.key) {
          <section>
            <h3>{{ day.label ?? (day.at | date: 'EEEE d MMMM') }}</h3>
            <ul class="rows">
              @for (own of day.alarms; track own.id) {
                <li class="row" [class.new]="!own.seen">
                  <i [class]="kinds[own.kind].icon" [style.color]="own.done ? null : kinds[own.kind].color" aria-hidden="true"></i>
                  <span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="own.id" (click)="alarms.look(own.id)">{{ own.text }}</button><span class="muted">{{ fleet.nameOf(own.vehicle) }}{{ own.done && own.note ? ' · ' + own.note : '' }}</span></span>
                  <span class="side muted">{{ own.at | date: 'HH:mm' }}@if (!own.seen) { <i class="dot" role="img" aria-label="New"></i> }</span>
                  @if (!own.done) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-check" [ariaLabel]="'Deal with: ' + own.text" title="Dealt with" (onClick)="alarms.finish([own.id])" /> }
                </li>
              }
            </ul>
          </section>
        } @empty {
          @if (kind() || vehicle()) { <ox-empty-state kind="no-results" title="Nothing like that" (onAction)="kind.set(null); vehicle.set(null)" /> }
          @else { <ox-empty-state icon="pi pi-check-circle" title="All dealt with" text="New alarms show here as they happen." /> }
        }
      }
    }
  `,
  styles: [LOOK, `
    .filters > * { flex: 1; min-width: 0; }
    h3 { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .main { font-weight: 400; }
    .new .main { font-weight: 600; }
    .side { display: flex; align-items: center; gap: 0.375rem; }
    .side .dot { width: 0.5rem; height: 0.5rem; background: var(--p-primary-color); }
  `],
})
export class AlarmsPanel {
  protected readonly alarms = inject(Alarms);
  protected readonly fleet = inject(Fleet);
  protected readonly kinds = ALARM_KINDS;
  protected readonly views: { value: 'open' | 'done' | 'rules'; label: string }[] = [{ value: 'open', label: 'Open' }, { value: 'done', label: 'Dealt with' }, { value: 'rules', label: 'Rules' }];
  protected readonly view = signal<'open' | 'done' | 'rules'>('open');
  protected readonly kind = signal<AlarmKind | null>(null);
  protected readonly vehicle = signal<string | null>(null);
  protected readonly kindOptions = [{ value: null as AlarmKind | null, label: 'Every kind' }, ...(Object.keys(ALARM_KINDS) as AlarmKind[]).map((value) => ({ value, label: ALARM_KINDS[value].label }))];
  protected readonly vehicles = computed(() => [{ value: null as string | null, label: 'Every vehicle' }, ...this.fleet.vehicles().map((it) => ({ value: it.id, label: it.name }))]);
  protected readonly shown = computed(() => this.alarms.all().filter((own) => own.done === (this.view() === 'done') && (!this.kind() || own.kind === this.kind()) && (!this.vehicle() || own.vehicle === this.vehicle())));
  protected readonly ids = computed(() => this.shown().map((own) => own.id));
  protected readonly days = computed(() => {
    const keys = [...new Set(this.shown().map((own) => dayKey(new Date(own.at))))];
    return keys.map((key) => {
      const alarms = this.shown().filter((own) => dayKey(new Date(own.at)) === key);
      return { key, at: alarms[0].at, alarms, label: key === daysBack(0) ? 'Today' : key === daysBack(1) ? 'Yesterday' : null };
    });
  });
}
