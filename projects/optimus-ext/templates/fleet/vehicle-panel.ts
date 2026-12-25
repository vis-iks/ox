import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Menu } from '@openng/optimus-ui/menu';
import { formatLngLat } from 'optimus-ext/geo';
import { OxPropertyList, type PropertySection } from 'optimus-ext/property-list';
import { Alarms, ALARM_KINDS } from './alarms';
import { Areas, isInside } from './areas';
import { Care } from './care';
import { KINDS, STATUS, type Vehicle, iconOf } from './data';
import { Fleet, addressAt } from './fleet-store';
import { span } from './history';
import { LOOK } from './look';
import { Playback } from './playback';

/** One vehicle: how fast, how full, where, who drives, what its sensors say, and what you can ask of it. */
@Component({
  selector: 'ox-fleet-vehicle',
  imports: [Button, DatePipe, Dialog, Menu, OxPropertyList],
  host: { '(keydown.escape)': 'fleet.back()' },
  template: `
    @let it = vehicle();
    @let now = live();
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All vehicles" (onClick)="fleet.back()" />
    <div class="line tight">
      <span class="face" [style.color]="status[now.status].color"><i [class]="'pi ' + icon(it.kind)" aria-hidden="true"></i></span>
      <span class="text"><h2>{{ it.name }}</h2><span class="muted">{{ status[now.status].label }}, {{ now.heard ? 'heard ' + span(now.heard) + ' ago' : 'live' }}</span></span>
      <p-menu #more appendTo="body" popup [model]="actions()" />
      <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" ariaLabel="More" (onClick)="more.toggle($event)" />
    </div>
    @if (it.note) { <p class="note"><i class="pi pi-info-circle" aria-hidden="true"></i>{{ it.note }}</p> }
    <dl>
      <div><dt>Speed</dt><dd [class.late]="now.speed > now.limit + 5">{{ now.speed }} <small>km/h</small></dd><span class="muted">{{ now.limit }} allowed here</span></div>
      <div><dt>{{ it.electric ? 'Battery' : 'Fuel' }}</dt><dd [class.late]="now.level < 15">{{ now.level.toFixed(0) }}<small>%</small></dd><span class="bar" aria-hidden="true"><i [class.low]="now.level < 15" [style.width.%]="now.level"></i></span></div>
    </dl>
    <div class="line">
      <p-button size="small" icon="pi pi-eye" [label]="fleet.following() === 'following' ? 'Following' : 'Follow'" [outlined]="fleet.following() === 'following'" [pt]="{ root: { 'aria-pressed': fleet.following() === 'following' } }" (onClick)="fleet.following.set(fleet.following() === 'following' ? 'off' : 'following')" />
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-history" label="Today" [ariaLabel]="'Play back today'" (onClick)="playback.show(it.id)" />
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-share-alt" label="Share" (onClick)="fleet.sharing.set(it.id)" />
    </div>
    <ox-property-list labelWidth="7rem" [sections]="facts()" />
    @if (alarms().length) {
      <h3>Alarms</h3>
      <ul class="rows">
        @for (own of alarms(); track own.id) {
          <li class="row"><i [class]="kinds[own.kind].icon" [style.color]="own.done ? null : kinds[own.kind].color" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="fleet.panel.set('alarms'); alarm.look(own.id)">{{ own.text }}</button><span class="muted">{{ own.at | date: 'EEE HH:mm' }}</span></span></li>
        }
      </ul>
    }
    @if (sent().length) {
      <h3>Asked</h3>
      <ul class="sent">
        @for (own of sent(); track own.id) { <li class="line between"><span>{{ own.text }}</span><span class="muted">{{ own.state === 'sent' ? 'Waiting for an answer…' : 'Done at ' + (own.at | date: 'HH:mm') }}</span></li> }
      </ul>
    }
    <p-dialog closeAriaLabel="Close" header="Stop the engine?" modal [draggable]="false" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [(visible)]="stopping">
      <p>{{ it.name }}{{ now.speed ? ' drives ' + now.speed + ' km/h now. The engine goes off when it stands still, so nobody gets hurt.' : ' stands still. It cannot start until you allow it again.' }}</p>
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Leave it on" (onClick)="stopping.set(false)" />
        <p-button severity="danger" label="Stop the engine" (onClick)="stopping.set(false); fleet.send(it.id, 'stop')" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .face { display: grid; flex: none; width: 2.75rem; height: 2.75rem; place-items: center; border-radius: 50%; background: color-mix(in srgb, currentColor 14%, transparent); font-size: 1.125rem; }
    .text { gap: 0; }
    .note { display: flex; align-items: baseline; gap: 0.5rem; padding: 0.5rem 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); font-size: 0.875rem; }
    dl { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin: 0; }
    dl div { display: grid; align-content: start; gap: 0.125rem; padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { margin: 0; font-size: 1.375rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    small { font-size: 0.875rem; font-weight: 400; }
    .bar { align-self: center; overflow: hidden; height: 0.375rem; border-radius: 1rem; background: var(--p-content-border-color); }
    .bar i { display: block; height: 100%; border-radius: inherit; background: var(--p-green-500); }
    .bar .low { background: var(--p-red-500); }
    .sent { display: grid; gap: 0.5rem; }
  `],
})
export class VehiclePanel {
  protected readonly fleet = inject(Fleet);
  protected readonly alarm = inject(Alarms);
  protected readonly playback = inject(Playback);
  private readonly areas = inject(Areas);
  private readonly care = inject(Care);
  readonly vehicle = input.required<Vehicle>();
  protected readonly status = STATUS;
  protected readonly kinds = ALARM_KINDS;
  protected readonly icon = iconOf;
  protected readonly span = span;
  protected readonly stopping = signal(false);
  protected readonly live = computed(() => this.fleet.lives().get(this.vehicle().id)!);
  protected readonly alarms = computed(() => this.alarm.all().filter((own) => own.vehicle === this.vehicle().id).slice(0, 3));
  protected readonly sent = computed(() => this.fleet.commands().filter((own) => own.vehicle === this.vehicle().id).slice(0, 3));
  private readonly halted = computed(() => this.fleet.halted().has(this.vehicle().id));

  protected readonly facts = computed<readonly PropertySection[]>(() => {
    const [it, live] = [this.vehicle(), this.live()];
    const driver = this.fleet.driverOf(it);
    const inside = this.areas.all().filter((area) => isInside(area, live.position)).map((area) => area.name);
    const due = this.care.due().find((own) => own.job.vehicle === it.id);
    return [
      { items: [{ label: 'Address', value: addressAt(live.position) }, { label: 'Position', value: formatLngLat(live.position), copyable: true }, ...(inside.length ? [{ label: 'In', value: inside.join(', ') }] : [])] },
      { heading: 'Driver', items: driver ? [{ label: 'Name', value: driver.name }, { label: 'Phone', value: driver.phone, href: `tel:${driver.phone.replaceAll(' ', '')}` }] : [{ label: 'Name', value: 'Nobody' }] },
      { heading: 'Sensors', items: [{ label: 'Ignition', value: live.status === 'driving' || live.status === 'idling' ? 'On' : 'Off' }, { label: 'Doors', value: live.status === 'parked' ? 'Locked' : 'Closed' }, ...(it.cooled === null ? [] : [{ label: 'Load space', value: `${it.cooled.toFixed(1)} °C`, note: it.cooled > 7 ? 'too warm' : undefined }]), { label: 'Tracker', value: `${(12.2 + (it.level % 7) / 10).toFixed(1)} V`, note: `${7 + (it.odometer % 6)} satellites` }] },
      { heading: 'Vehicle', items: [{ label: 'Plate', value: it.plate }, { label: 'Kind', value: `${KINDS.find((own) => own.value === it.kind)?.label}${it.electric ? ', electric' : ''}` }, { label: 'Group', value: it.group }, { label: 'Odometer', value: it.odometer.toLocaleString('en'), note: 'km' }, ...(due ? [{ label: 'Service', value: due.job.what, note: due.text }] : [])] },
    ];
  });

  protected readonly actions = computed<MenuItem[]>(() => {
    const id = this.vehicle().id;
    return [
      { label: 'Ask for its position', icon: 'pi pi-map-marker', command: () => this.fleet.send(id, 'locate') },
      { label: 'Lock the doors', icon: 'pi pi-lock', command: () => this.fleet.send(id, 'lock') },
      this.halted() ? { label: 'Allow the engine again', icon: 'pi pi-play', command: () => this.fleet.send(id, 'start') } : { label: 'Stop the engine', icon: 'pi pi-power-off', command: () => this.stopping.set(true) },
      { separator: true },
      { label: 'Change', icon: 'pi pi-pencil', command: () => this.fleet.editing.set(id) },
      { label: 'Remove', icon: 'pi pi-trash', command: () => this.fleet.remove(id) },
    ];
  });
}
