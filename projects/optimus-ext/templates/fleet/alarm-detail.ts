import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxPropertyList, type PropertySection } from 'optimus-ext/property-list';
import { ALARM_KINDS, type Alarm, Alarms } from './alarms';
import { Fleet, addressAt } from './fleet-store';
import { dayKey } from './history';
import { LOOK } from './look';
import { Playback } from './playback';

/** One alarm: what, where and who, what happened around it, and what you did about it. */
@Component({
  selector: 'ox-fleet-alarm',
  imports: [Button, DatePipe, FormsModule, OxPropertyList, Textarea],
  host: { '(keydown.escape)': 'back()' },
  template: `
    @let own = alarm();
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All alarms" (onClick)="back()" />
    <div class="line tight">
      <span class="face" [style.color]="kinds[own.kind].color"><i [class]="kinds[own.kind].icon" aria-hidden="true"></i></span>
      <span class="text"><h2>{{ own.text }}</h2><span class="muted">{{ own.at | date: 'EEEE d MMMM, HH:mm' }}</span></span>
    </div>
    <ox-property-list labelWidth="6rem" [sections]="facts()" />
    <div class="line">
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-history" label="Play back the moment" (onClick)="replay()" />
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-truck" label="See it now" (onClick)="fleet.pick(own.vehicle)" />
    </div>
    @if (own.done) {
      <div class="done"><strong><i class="pi pi-check-circle" aria-hidden="true"></i> Dealt with by you</strong>@if (own.note) { <p>{{ own.note }}</p> }</div>
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-undo" label="Open it again" (onClick)="alarms.patch(own.id, { done: false })" />
    } @else {
      <label class="label" for="alarm-note">What did you do about it?</label>
      <textarea pTextarea id="alarm-note" rows="3" placeholder="You may leave this empty" [ngModel]="note()" (ngModelChange)="note.set($event)" (blur)="alarms.patch(own.id, { note: note() })"></textarea>
      <p-button class="wide" icon="pi pi-check" label="Dealt with" (onClick)="done()" />
    }
  `,
  styles: [LOOK, `
    .face { display: grid; flex: none; align-self: start; width: 2.75rem; height: 2.75rem; place-items: center; border-radius: 50%; background: color-mix(in srgb, currentColor 14%, transparent); font-size: 1.125rem; }
    textarea { box-sizing: border-box; width: 100%; }
    .done { display: grid; gap: 0.375rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .done strong { font-weight: 500; }
    .done i { color: var(--p-green-500); }
  `],
})
export class AlarmDetail {
  protected readonly alarms = inject(Alarms);
  protected readonly fleet = inject(Fleet);
  private readonly playback = inject(Playback);
  readonly alarm = input.required<Alarm>();
  protected readonly kinds = ALARM_KINDS;
  protected readonly note = linkedSignal(() => this.alarm().note);
  protected readonly facts = computed<readonly PropertySection[]>(() => {
    const it = this.fleet.vehicles().find((own) => own.id === this.alarm().vehicle);
    const driver = it && this.fleet.driverOf(it);
    return [{ items: [{ label: 'Vehicle', value: it?.name ?? 'Gone' }, { label: 'Driver', value: driver?.name ?? 'Nobody' }, ...(driver ? [{ label: 'Phone', value: driver.phone, href: `tel:${driver.phone.replaceAll(' ', '')}` }] : []), { label: 'Where', value: addressAt(this.alarm().position) }] }];
  });

  protected back(): void {
    this.fleet.shell()?.returnFocus();
    this.alarms.openId.set(null);
  }

  protected done(): void {
    this.fleet.shell()?.returnFocus();
    this.alarms.finish([this.alarm().id], this.note().trim());
  }

  protected replay(): void {
    const at = new Date(this.alarm().at);
    this.playback.show(this.alarm().vehicle, dayKey(at), at.getHours() * 60 + at.getMinutes() - 2);
  }
}
