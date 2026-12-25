import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { PROFILES } from './data';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Contract } from './model';
import { CONTRACTS } from './names';
import { Office } from './office';
import { PersonSelect } from './person-select';
import { Staff } from './staff';
import { addDays, count, isoDay, monthOf, shortDay, toDate, today, weekday } from './words';

/** Somebody new. From a candidate it is filled in already. The first steps go to whoever has to do them. */
@Component({
  selector: 'ox-hrm-add-dialog',
  imports: [Button, DatePicker, Dialog, FormsModule, InputNumber, InputText, PersonSelect, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="office.adding()?.candidate ? 'Hire ' + office.adding()?.name : 'Add somebody'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(40rem, calc(100vw - 2rem))' }" [visible]="!!office.adding()" (visibleChange)="office.adding.set(null)" (onShow)="tried.set(false)">
      <form class="fields" (ngSubmit)="save()">
        <div class="field wide"><label for="hrm-add-name">Name</label><input pInputText id="hrm-add-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" />@if (tried() && !name().trim()) { <span class="small bad">Everybody has a name.</span> }</div>
        <div class="field"><label for="hrm-add-role">Job</label><p-select inputId="hrm-add-role" name="role" fluid appendTo="body" [editable]="true" [options]="jobs" [ngModel]="role()" (ngModelChange)="role.set($event ?? '')" />@if (tried() && !role().trim()) { <span class="small bad">What will they do?</span> }</div>
        <div class="field"><label for="hrm-add-team">Team</label><p-select inputId="hrm-add-team" name="team" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(office.teams())" [ngModel]="team()" (ngModelChange)="team.set($event)" /></div>
        <div class="field"><label for="hrm-add-lead">Lead</label><ox-hrm-person-select inputId="hrm-add-lead" [(person)]="lead" /></div>
        <div class="field"><label for="hrm-add-place">Works mostly</label><p-select inputId="hrm-add-place" name="place" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(office.wheres())" [ngModel]="place()" (ngModelChange)="place.set($event)" /></div>
        <div class="field"><label for="hrm-add-started">First day</label><p-datepicker inputId="hrm-add-started" name="started" fluid appendTo="body" dateFormat="D d M yy" [ngModel]="started()" (ngModelChange)="started.set($event)" /></div>
        <div class="field"><label for="hrm-add-hours">Hours a week</label><p-inputnumber inputId="hrm-add-hours" name="hours" fluid showButtons [min]="4" [max]="40" [step]="4" [ngModel]="hours()" (ngModelChange)="hours.set($event ?? 40)" /></div>
        <div class="field"><label for="hrm-add-contract">Contract</label><p-select inputId="hrm-add-contract" name="contract" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="contracts" [ngModel]="contract()" (ngModelChange)="contract.set($event)" /></div>
        <div class="field"><label for="hrm-add-pay">Pay a month</label><p-inputnumber inputId="hrm-add-pay" name="pay" fluid mode="currency" currency="EUR" locale="en" [maxFractionDigits]="0" [min]="0" [ngModel]="pay()" (ngModelChange)="pay.set($event ?? 0)" /></div>
        <div class="field"><label for="hrm-add-mail">Private email</label><input pInputText id="hrm-add-mail" name="mail" type="email" autocomplete="off" [ngModel]="mail()" (ngModelChange)="mail.set($event)" /></div>
        <div class="field"><label for="hrm-add-phone">Phone</label><input pInputText id="hrm-add-phone" name="phone" type="tel" autocomplete="off" [ngModel]="phone()" (ngModelChange)="phone.set($event)" /></div>
        <p class="wide small muted">{{ steps() }}</p>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="office.adding.set(null)" /><p-button [label]="office.adding()?.candidate ? 'Hire' : 'Add'" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; } .wide { grid-column: 1 / -1; } @media (max-width: 40rem) { .fields { grid-template-columns: minmax(0, 1fr); } }`],
})
export class AddDialog {
  private readonly hiring = inject(Hiring);
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly jobs = Object.keys(PROFILES).sort();
  protected readonly contracts = Object.entries(CONTRACTS).map(([id, name]) => ({ id, name }));
  protected readonly tried = signal(false);
  protected readonly name = linkedSignal(() => this.office.adding()?.name ?? '');
  protected readonly role = linkedSignal(() => this.office.adding()?.role ?? '');
  protected readonly team = linkedSignal(() => this.office.adding()?.team ?? this.office.teams()[0].id);
  protected readonly lead = linkedSignal<string | null>(() => this.office.adding()?.lead ?? this.staff.here().find((own) => own.team === this.team() && this.staff.under(own.id).length)?.id ?? null);
  protected readonly place = linkedSignal(() => this.office.adding()?.place ?? this.office.sites()[0].id);
  protected readonly hours = linkedSignal(() => this.office.adding()?.hours ?? 40);
  protected readonly mail = linkedSignal(() => this.office.adding()?.privateEmail ?? '');
  protected readonly phone = linkedSignal(() => this.office.adding()?.phone ?? '');
  protected readonly contract = linkedSignal<unknown, Contract>({ source: () => this.office.adding(), computation: () => 'temporary' });
  protected readonly pay = linkedSignal<unknown, number>({ source: () => this.office.adding(), computation: () => 3000 });
  /** The first working day of next month. */
  protected readonly started = linkedSignal<unknown, Date | null>({
    source: () => this.office.adding(),
    computation: () => {
      let day = `${monthOf(today(), 1)}-01`;
      while (weekday(day) > 5 || this.office.free().has(day)) day = addDays(day, 1);
      return toDate(day);
    },
  });
  protected readonly steps = computed(() => {
    const first = this.office.first();
    return this.started() ? `${count(first.length, 'step')} are planned, from ${shortDay(addDays(isoDay(this.started()!), Math.min(...first.map(({ day }) => day))))}: the contract, a laptop, a plan for the first week.` : '';
  });

  protected save(): void {
    this.tried.set(true);
    if (!this.name().trim() || !this.role().trim() || !this.started()) return;
    const adding = this.office.adding();
    const started = isoDay(this.started()!);
    const id = this.staff.add({ name: this.name(), role: this.role(), team: this.team(), lead: this.lead() ?? undefined, place: this.place(), started, contract: this.contract(), until: this.contract() === 'permanent' ? null : addDays(started, 365), hours: this.hours(), pay: this.pay(), privateEmail: this.mail().trim(), phone: this.phone().trim() });
    if (adding?.candidate) this.hiring.hired(adding.candidate);
    this.office.adding.set(null);
    this.office.person(id, 'tasks');
    this.office.say(`${this.name().trim()} begins on ${shortDay(started)}`);
  }
}
