import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Select } from '@openng/optimus-ui/select';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { iconOf } from './data';
import { Fleet } from './fleet-store';
import { LOOK } from './look';
import { REPORTS, Report, type ReportKind } from './report';

/** Which report, over which days and vehicles. */
@Component({
  selector: 'ox-fleet-report-options',
  imports: [Button, DatePicker, FormsModule, OxItemPicker, Select],
  template: `
    <ul class="rows">
      @for (own of reports; track own.value) {
        <li class="row" [class.on]="report.kind() === own.value"><i [class]="own.icon" aria-hidden="true"></i><span class="text"><button type="button" class="main" [attr.aria-current]="report.kind() === own.value || null" (click)="pick(own.value)">{{ own.label }}</button><span class="muted">{{ own.text }}</span></span></li>
      }
    </ul>
    <div class="fields">
      <span class="label">Period</span>
      <p-select ariaLabel="Period" [options]="periods" optionLabel="label" optionValue="value" [ngModel]="period()" (ngModelChange)="choose($event)" />
      @if (period() === 'own') { <p-datepicker ariaLabel="First and last day" selectionMode="range" dateFormat="d M" showIcon fluid [readonlyInput]="true" [minDate]="earliest" [maxDate]="today" [ngModel]="range()" (ngModelChange)="between($event)" /> }
      <span class="label">Vehicles</span>
      <div class="line between tight"><span>{{ who() }}</span><ox-item-picker label="Vehicles" icon="pi pi-pencil" iconOnly multiple [items]="vehicles()" [selected]="report.chosen()" (selectedChange)="report.chosen.set($event)" /></div>
    </div>
    <p-button class="wide" severity="secondary" [outlined]="true" icon="pi pi-download" label="Download as CSV" [disabled]="!report.rows().length" (onClick)="report.save()" />
  `,
  styles: [LOOK, ``],
})
export class ReportOptions {
  protected readonly report = inject(Report);
  private readonly fleet = inject(Fleet);
  protected readonly reports = REPORTS;
  protected readonly today = new Date();
  protected readonly earliest = new Date(Date.now() - 14 * 86_400_000);
  protected readonly periods = [{ value: '0-0', label: 'Today' }, { value: '1-1', label: 'Yesterday' }, { value: '6-0', label: 'Last 7 days' }, { value: '13-0', label: 'Last 14 days' }, { value: 'own', label: 'Days of your own' }];
  protected readonly period = computed(() => this.periods.find((own) => own.value === this.report.period().join('-') && !this.report.own())?.value ?? 'own');
  protected readonly range = computed(() => this.report.period().map((days) => new Date(Date.now() - days * 86_400_000)));
  protected readonly vehicles = computed(() => this.fleet.vehicles().map((it) => ({ id: it.id, label: it.name, detail: it.group, icon: `pi ${iconOf(it.kind)}` })));
  protected readonly who = computed(() => {
    const chosen = this.report.chosen();
    return !chosen.length ? `All ${this.fleet.vehicles().length}` : chosen.length < 4 ? chosen.map((id) => this.fleet.nameOf(id)).join(', ') : `${chosen.length} vehicles`;
  });

  protected pick(kind: ReportKind): void {
    this.report.kind.set(kind);
    // On a phone the report is behind the panel.
    if (this.fleet.shell()?.isPhone()) this.fleet.shell()?.folded.set(true);
  }

  protected choose(period: string): void {
    this.report.own.set(period === 'own');
    if (period !== 'own') this.report.period.set(period.split('-').map(Number) as [number, number]);
  }

  protected between(days: readonly (Date | null)[] | null): void {
    const [from, until] = days ?? [];
    const back = (at: Date): number => Math.max(0, Math.round((new Date().setHours(12, 0, 0, 0) - new Date(at).setHours(12, 0, 0, 0)) / 86_400_000));
    if (from && until) this.report.period.set([back(from), back(until)]);
  }
}
