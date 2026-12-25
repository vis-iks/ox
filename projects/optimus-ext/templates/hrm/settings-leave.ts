import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { type Holiday, holidaysOf } from './days';
import { LOOK } from './look';
import type { LeaveKind } from './model';
import { Office, keep } from './office';
import { ROWS } from './settings-look';
import { isoDay, shortDay, today, weekdayName } from './words';

/** The kinds of leave, the public holidays that count, and the days on which the company is closed. */
@Component({
  selector: 'ox-hrm-settings-leave',
  imports: [Button, DatePicker, FormsModule, InputNumber, InputText, ToggleSwitch],
  template: `
    <section class="stack tight" aria-label="Kinds of leave">
      <div><h3>Kinds of leave</h3><p class="muted small">Days are for somebody who works five days a week; for others it is a part of that.</p></div>
      <div class="box">
        @for (kind of office.kinds(); track kind.id) {
          <div class="row"><i [class]="kind.icon" [style.color]="'var(--p-' + kind.hue + '-500)'" aria-hidden="true"></i><span class="grow">{{ kind.name }}</span><p-inputnumber size="small" inputStyleClass="days" suffix=" days a year" placeholder="As many as needed" [ariaLabel]="'Days a year of ' + kind.name" [min]="0" [max]="365" [ngModel]="kind.days" (ngModelChange)="change(kind.id, { days: $event })" /><label class="line small ask"><p-toggleswitch [ngModel]="kind.ask" (ngModelChange)="change(kind.id, { ask: $event })" />The lead decides</label></div>
        }
      </div>
    </section>
    <section class="stack tight" aria-label="Public holidays">
      <div><h3>Public holidays in {{ year }}</h3><p class="muted small">Switch one off when everybody works after all.</p></div>
      <div class="box days-grid">@for (own of holidays(); track own.id) { <label class="row"><p-toggleswitch [ngModel]="own.on" (ngModelChange)="toggle(own.id, $event)" /><span class="grow">{{ own.name }}</span><span class="muted small number">{{ own.word }}</span></label> }</div>
    </section>
    <section class="stack tight" aria-label="Closed">
      <div><h3>Days we are closed</h3><p class="muted small">Nobody has to use a holiday for these.</p></div>
      @if (office.closed().length) { <div class="box">@for (own of office.closed(); track own.id) { <div class="row"><span class="grow">{{ own.name }}</span><span class="muted small">{{ word(own.day) }}</span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.name" title="Delete" (onClick)="remove(own)" /></div> }</div> }
      <form class="line wrap" (ngSubmit)="add()"><p-datepicker size="small" name="day" appendTo="body" dateFormat="D d M yy" placeholder="Day" ariaLabel="Day" [ngModel]="day()" (ngModelChange)="day.set($event)" /><input pInputText pSize="small" name="name" autocomplete="off" aria-label="Why" placeholder="Why, such as Bridge day" [ngModel]="name()" (ngModelChange)="name.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!day()" /></form>
    </section>
  `,
  styles: [LOOK, ROWS, `
    .row ::ng-deep .days { width: 10rem; }
    .ask { flex: none; width: 10rem; white-space: nowrap; }
    .days-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; background: var(--p-content-border-color); }
    .days-grid .row { padding-inline-end: 1rem; border: 0; }
    @container (max-width: 50rem) { .days-grid { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class SettingsLeave {
  protected readonly office = inject(Office);
  protected readonly year = Number(today().slice(0, 4)) + (today().slice(5) > '10-01' ? 1 : 0);
  protected readonly day = signal<Date | null>(null);
  protected readonly name = signal('');
  protected readonly word = (day: string): string => `${weekdayName(day)}, ${shortDay(day)}`;
  protected readonly holidays = computed(() => holidaysOf(this.year).map((own) => ({ ...own, on: !this.office.worked().includes(own.id), word: this.word(own.day) })));

  protected change(id: string, patch: Partial<LeaveKind>): void {
    this.office.kinds.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  protected toggle(id: string, on: boolean): void {
    this.office.worked.update((all) => (on ? all.filter((own) => own !== id) : [...all, id]));
  }
  protected add(): void {
    if (!this.day()) return;
    const day = isoDay(this.day()!);
    this.office.closed.update((all) => [...all.filter((own) => own.day !== day), { id: `closed-${day}`, name: this.name().trim() || 'Closed', day }].sort((a, b) => a.day.localeCompare(b.day)));
    this.day.set(null);
    this.name.set('');
  }
  protected remove({ id, name }: Holiday): void {
    const undo = keep(this.office.closed);
    this.office.closed.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`${name} is a working day again`, undo);
  }
}
