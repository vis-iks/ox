import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { formatDistance } from 'optimus-ext/geo';
import { OxNameColor } from 'optimus-ext/name-color';
import { Alarms } from './alarms';
import type { Driver } from './data';
import { DriverForm } from './driver-form';
import { Fleet } from './fleet-store';
import { dateOf, daysBack, tripsOf } from './history';
import { LOOK } from './look';

/** Who drives: their vehicle, licence and week, and how to reach them. */
@Component({
  selector: 'ox-fleet-drivers',
  imports: [Avatar, Button, DatePipe, DriverForm, FormsModule, InputText, OxEmptyState, OxNameColor, Select],
  template: `
    @if (open(); as own) {
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All drivers" (onClick)="back()" />
      <div class="line tight">
        <p-avatar shape="circle" size="large" [label]="own.name.charAt(0)" [oxNameColor]="own.name" aria-hidden="true" />
        <span class="text"><h2>{{ own.name }}</h2><span class="muted">Badge {{ own.badge }}</span></span>
      </div>
      <div class="line">
        <a [href]="'tel:' + own.phone.replaceAll(' ', '')" class="p-button p-component p-button-sm"><i class="pi pi-phone" aria-hidden="true"></i>{{ own.phone }}</a>
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-pencil" label="Change" (onClick)="editing.set(own)" />
      </div>
      <div class="fields">
        <span class="label">Drives</span>
        <p-select ariaLabel="Vehicle" placeholder="No vehicle" showClear filter [options]="vehicles()" optionLabel="name" optionValue="id" [ngModel]="vehicle()?.id ?? null" (ngModelChange)="assign($event)" />
      </div>
      <dl>
        <div><dt>Last 7 days</dt><dd>{{ week().km }}</dd></div>
        <div><dt>Trips</dt><dd>{{ week().trips }}</dd></div>
        <div><dt>Too fast</dt><dd [class.late]="week().fast">{{ week().fast }}×</dd></div>
      </dl>
      <p class="licence" [class.late]="left(own) < 0" [class.soon]="left(own) >= 0 && left(own) < 60"><i class="pi pi-id-card" aria-hidden="true"></i><span>Licence {{ left(own) < 0 ? 'ended' : 'valid until' }} {{ date(own.licence) | date: 'd MMMM y' }}{{ left(own) >= 0 && left(own) < 60 ? ', in ' + left(own) + ' days' : '' }}</span></p>
      <div class="line">
        @if (vehicle(); as it) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-map-marker" label="Where now" (onClick)="fleet.pick(it.id)" /> }
        <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Remove" (onClick)="remove(own.id)" />
      </div>
    } @else {
      <div class="line tight">
        <input pInputText class="grow" type="search" placeholder="Name, phone or badge" aria-label="Search the drivers" [ngModel]="search()" (ngModelChange)="search.set($event)" />
        <p-button severity="secondary" [outlined]="true" icon="pi pi-plus" ariaLabel="Add a driver" title="Add a driver" (onClick)="editing.set('new')" />
      </div>
      <ul class="rows">
        @for (own of shown(); track own.id) {
          <li class="row">
            <p-avatar shape="circle" [label]="own.name.charAt(0)" [oxNameColor]="own.name" aria-hidden="true" />
            <span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="own.id" (click)="openId.set(own.id)">{{ own.name }}</button><span class="muted">{{ vehicleOf(own)?.name ?? 'No vehicle' }}</span></span>
            @if (left(own) < 60) { <span class="muted" [class.soon]="left(own) >= 0" [class.late]="left(own) < 0">Licence {{ left(own) < 0 ? 'ended' : left(own) + ' days' }}</span> }
          </li>
        } @empty {
          <li><ox-empty-state kind="no-results" title="Nobody like that" (onAction)="search.set('')" /></li>
        }
      </ul>
    }
    <ox-fleet-driver-form [(driver)]="editing" />
  `,
  styles: [LOOK, `
    input { min-width: 0; }
    a { text-decoration: none; }
    .licence { display: flex; align-items: baseline; gap: 0.5rem; }
    dl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; margin: 0; padding-block: 0.75rem; border-block: 1px solid var(--p-content-border-color); }
    dt { color: var(--p-text-muted-color); font-size: 0.8125rem; }
    dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
    .muted.soon { color: var(--p-orange-500); }
    .muted.late { color: var(--p-red-500); }
  `],
})
export class DriversPanel {
  protected readonly fleet = inject(Fleet);
  private readonly alarms = inject(Alarms);
  protected readonly date = dateOf;
  protected readonly search = signal('');
  protected readonly openId = signal<string | null>(null);
  protected readonly editing = signal<Driver | 'new' | null>(null);
  protected readonly open = computed(() => this.fleet.drivers().find((own) => own.id === this.openId()) ?? null);
  protected readonly vehicle = computed(() => (this.open() ? this.vehicleOf(this.open()!) : undefined));
  protected readonly vehicles = computed(() => [...this.fleet.vehicles()]);
  protected readonly shown = computed(() => this.fleet.drivers().filter((own) => `${own.name} ${own.phone} ${own.badge}`.toLowerCase().includes(this.search().trim().toLowerCase())));
  protected readonly week = computed(() => {
    const it = this.vehicle();
    const trips = it ? [0, 1, 2, 3, 4, 5, 6].flatMap((days) => tripsOf(it, daysBack(days))) : [];
    return { km: formatDistance(trips.reduce((sum, trip) => sum + trip.metres, 0)), trips: trips.length, fast: this.alarms.all().filter((own) => own.kind === 'speed' && own.vehicle === it?.id && Date.now() - own.at < 7 * 86_400_000).length };
  });

  protected vehicleOf(driver: Driver) {
    return this.fleet.vehicles().find((it) => it.driver === driver.id);
  }

  /** Days until the licence ends. */
  protected left(driver: Driver): number {
    return Math.round((dateOf(driver.licence).getTime() - dateOf(daysBack(0)).getTime()) / 86_400_000);
  }

  protected assign(vehicle: string | null): void {
    if (vehicle) this.fleet.assign(vehicle, this.openId());
    else if (this.vehicle()) this.fleet.assign(this.vehicle()!.id, null);
  }

  protected back(): void {
    const id = this.openId();
    this.openId.set(null);
    setTimeout(() => document.querySelector<HTMLElement>(`ox-fleet-drivers [data-ox-return-focus="${id}"]`)?.focus());
  }

  protected remove(id: string): void {
    this.openId.set(null);
    this.fleet.removeDriver(id);
  }
}
