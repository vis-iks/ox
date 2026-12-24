import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Care, type Due, type Job } from './care';
import { CareForm } from './care-form';
import { Fleet } from './fleet-store';
import { dateOf } from './history';
import { LOOK } from './look';

/** Service that comes back, the most pressing first: mark it done, and the next one counts from now. */
@Component({
  selector: 'ox-fleet-care',
  imports: [Button, CareForm, DatePipe, FormsModule, InputNumber, OxEmptyState, SelectButton, Tag],
  template: `
    <div class="line tight">
      <p-selectbutton class="all grow" size="small" ariaLabel="Which" [options]="filters" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" ariaLabel="Add service" title="Add service" (onClick)="editing.set('new')" />
    </div>
    <ul class="rows">
      @for (own of shown(); track own.job.id) {
        <li class="row">
          <span class="text"><button type="button" class="main" [attr.aria-expanded]="openId() === own.job.id" (click)="toggle(own.job.id)">{{ own.job.what }}</button><span class="muted">{{ fleet.nameOf(own.job.vehicle) }} · {{ own.text }}</span></span>
          @if (own.state !== 'fine') { <p-tag [severity]="own.state === 'late' ? 'danger' : 'warn'" [value]="own.state === 'late' ? 'Late' : 'Soon'" /> }
          <i class="pi" [class]="openId() === own.job.id ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true"></i>
        </li>
        @if (openId() === own.job.id) {
          <li class="open">
            <span class="muted">{{ every(own) }}</span>
            <ul class="before">@for (one of own.job.history; track $index) { <li class="line between"><span>{{ date(one.day) | date: 'd MMMM y' }}</span><span class="muted number">{{ one.km.toLocaleString('en') }} km · € {{ one.cost }}</span></li> }</ul>
            <div class="line tight">
              <p-inputnumber size="small" ariaLabel="What it cost" placeholder="Cost" mode="currency" currency="EUR" [maxFractionDigits]="0" [min]="0" [ngModel]="cost()" (ngModelChange)="cost.set($event)" />
              <p-button size="small" icon="pi pi-check" label="Done today" [style]="{ whiteSpace: 'nowrap' }" (onClick)="done(own.job.id)" />
            </div>
            <div class="line">
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-truck" label="The vehicle" (onClick)="fleet.pick(own.job.vehicle)" />
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" ariaLabel="Change" title="Change" (onClick)="editing.set(own.job)" />
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete" title="Delete" (onClick)="care.remove(own.job.id)" />
            </div>
          </li>
        }
      } @empty {
        <li><ox-empty-state icon="pi pi-check-circle" title="Nothing is due" text="All vehicles had their service." actionLabel="Show everything" actionIcon="" (onAction)="filter.set('all')" /></li>
      }
    </ul>
    <ox-fleet-care-form [(job)]="editing" />
  `,
  styles: [LOOK, `
    .open { display: grid; gap: 0.625rem; margin: 0 0.5rem 0.75rem; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .open > .line:last-child { margin: -0.25rem -0.5rem; }
    .before { display: grid; gap: 0.25rem; font-size: 0.875rem; }
    .row > .pi { color: var(--p-text-muted-color); font-size: 0.75rem; }
    p-inputnumber { flex: 1; min-width: 0; }
    p-inputnumber ::ng-deep input { width: 100%; }
  `],
})
export class CarePanel {
  protected readonly care = inject(Care);
  protected readonly fleet = inject(Fleet);
  protected readonly date = dateOf;
  protected readonly filters: { value: 'due' | 'all'; label: string }[] = [{ value: 'due', label: 'Due' }, { value: 'all', label: 'All' }];
  protected readonly filter = signal<'due' | 'all'>('due');
  protected readonly openId = signal<string | null>(null);
  protected readonly editing = signal<Job | 'new' | null>(null);
  protected readonly cost = signal<number | null>(null);
  protected readonly shown = computed(() => this.care.due().filter((own) => this.filter() === 'all' || own.state !== 'fine'));

  protected every({ job }: Due): string {
    return `Every ${[job.everyKm ? `${job.everyKm.toLocaleString('en')} km` : '', job.everyMonths ? `${job.everyMonths} months` : ''].filter(Boolean).join(' or ')}`;
  }

  protected toggle(id: string): void {
    this.cost.set(null);
    this.openId.set(this.openId() === id ? null : id);
  }

  protected done(id: string): void {
    this.care.done(id, this.cost() ?? 0);
    this.openId.set(null);
  }
}
