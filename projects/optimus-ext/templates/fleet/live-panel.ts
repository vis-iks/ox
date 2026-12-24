import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { STATUS, type Status, type Vehicle, iconOf } from './data';
import { Fleet, type Live, type Order } from './fleet-store';
import { span } from './history';
import { LOOK } from './look';
import { VehiclePanel } from './vehicle-panel';

/** Every vehicle and how it is now, in its group; or the one you opened. */
@Component({
  selector: 'ox-fleet-live',
  imports: [Button, FormsModule, InputText, OxEmptyState, Select, SelectButton, VehiclePanel],
  template: `
    @if (fleet.vehicle(); as it) {
      <ox-fleet-vehicle [vehicle]="it" />
    } @else {
      <div class="line tight">
        <input pInputText class="grow" type="search" placeholder="Name, plate or driver" aria-label="Search the vehicles" [ngModel]="fleet.search()" (ngModelChange)="fleet.search.set($event)" />
        <p-button severity="secondary" [outlined]="true" icon="pi pi-plus" ariaLabel="Add a vehicle" title="Add a vehicle" (onClick)="fleet.editing.set('new')" />
      </div>
      <p-selectbutton class="all" size="small" ariaLabel="Status" [options]="states" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="fleet.status()" (ngModelChange)="fleet.status.set($event)" />
      <div class="line between tight">
        <span class="muted" role="status">{{ fleet.found().length }} {{ fleet.found().length === 1 ? 'vehicle' : 'vehicles' }}{{ fleet.status() === 'all' ? ', ' + driving() + ' driving' : '' }}</span>
        <p-select class="quiet" size="small" ariaLabel="Order" [options]="orders" optionLabel="label" optionValue="value" [ngModel]="fleet.order()" (ngModelChange)="fleet.order.set($event)" />
      </div>
      @for (group of groups(); track group.name) {
        <section [attr.aria-label]="group.name">
          <h3><button type="button" [attr.aria-expanded]="!fleet.closed().has(group.name)" (click)="fold(group.name)"><i class="pi" [class]="fleet.closed().has(group.name) ? 'pi-chevron-right' : 'pi-chevron-down'" aria-hidden="true"></i>{{ group.name }}<span class="muted">{{ group.vehicles.length }}</span></button></h3>
          @if (!fleet.closed().has(group.name)) {
            <ul class="rows">
              @for (it of group.vehicles; track it.id) {
                @let live = liveOf(it);
                <li class="row">
                  <span class="face" [style.color]="status[live.status].color"><i [class]="'pi ' + icon(it.kind)" aria-hidden="true"></i></span>
                  <span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="it.id" (click)="fleet.pick(it.id)">{{ it.name }}</button><span class="muted short">{{ fleet.driverOf(it)?.name ?? it.plate }}</span></span>
                  <span class="side"><span class="state"><i class="dot" [style.background]="status[live.status].color" aria-hidden="true"></i>{{ live.status === 'driving' ? live.speed + ' km/h' : status[live.status].label }}</span><span class="muted" [class.late]="live.level < 15">{{ order(live) }}</span></span>
                </li>
              }
            </ul>
          }
        </section>
      } @empty {
        <ox-empty-state kind="no-results" title="No vehicle fits" text="Try another word or status." (onAction)="fleet.search.set(''); fleet.status.set('all')" />
      }
    }
  `,
  styles: [LOOK, `
    input { min-width: 0; }
    .quiet { border-color: transparent; background: none; box-shadow: none; }
    h3 { margin: 0; font-size: 0.875rem; }
    h3 button { display: flex; align-items: center; gap: 0.5rem; width: 100%; padding: 0.375rem 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
    h3 button:focus-visible { outline: 2px solid var(--p-primary-color); border-radius: var(--p-content-border-radius); }
    h3 i { width: 1rem; color: var(--p-text-muted-color); font-size: 0.75rem; }
    .face { display: grid; flex: none; width: 2.25rem; height: 2.25rem; place-items: center; border-radius: 50%; background: color-mix(in srgb, currentColor 14%, transparent); }
    .state { display: flex; align-items: center; gap: 0.375rem; }
    .muted.late { color: var(--p-red-500); }
  `],
})
export class LivePanel {
  protected readonly fleet = inject(Fleet);
  protected readonly status = STATUS;
  protected readonly icon = iconOf;
  protected readonly states: { value: Status | 'all'; label: string }[] = [{ value: 'all', label: 'All' }, { value: 'driving', label: 'Driving' }, { value: 'parked', label: 'Standing' }, { value: 'offline', label: 'Offline' }];
  protected readonly driving = computed(() => this.fleet.found().filter((it) => this.liveOf(it).status === 'driving').length);
  protected readonly orders: { value: Order; label: string }[] = [{ value: 'status', label: 'On the road first' }, { value: 'name', label: 'By name' }, { value: 'speed', label: 'Fastest first' }, { value: 'level', label: 'Emptiest first' }, { value: 'heard', label: 'Longest silent' }];
  protected readonly groups = computed(() => this.fleet.groups().map((name) => ({ name, vehicles: this.fleet.found().filter((it) => it.group === name) })).filter((group) => group.vehicles.length));

  protected liveOf(it: Vehicle): Live {
    return this.fleet.lives().get(it.id)!;
  }

  /** The second line says what the list is ordered by. */
  protected order(live: Live): string {
    if (this.fleet.order() === 'heard' || live.status === 'offline' || live.status === 'parked') return live.heard ? `${span(live.heard)} ago` : 'Now';
    return `${Math.round(live.level)}%`;
  }

  protected fold(group: string): void {
    this.fleet.closed.update((all) => new Set(all.has(group) ? [...all].filter((own) => own !== group) : [...all, group]));
  }
}
