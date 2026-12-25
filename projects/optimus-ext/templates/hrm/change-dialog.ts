import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { PROFILES } from './data';
import { BANDS } from './data-more';
import { LOOK } from './look';
import type { Contract, Person } from './model';
import { CONTRACTS } from './names';
import { Office } from './office';
import { PersonSelect } from './person-select';
import { Staff } from './staff';
import { isoDay, money, monthOf, toDate, today } from './words';

/** Another job, team, contract or pay from a day on. It says in words what will change before you save it. */
@Component({
  selector: 'ox-hrm-change-dialog',
  imports: [Button, DatePicker, Dialog, FormsModule, InputNumber, PersonSelect, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Change for ' + own().name" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(38rem, calc(100vw - 2rem))' }" [visible]="!!office.changing()" (visibleChange)="office.changing.set(null)">
      <form class="fields" (ngSubmit)="save()">
        <div class="field"><label for="hrm-change-role">Job</label><p-select inputId="hrm-change-role" name="role" fluid appendTo="body" [editable]="true" [options]="jobs" [ngModel]="role()" (ngModelChange)="role.set($event ?? '')" /></div>
        <div class="field"><label for="hrm-change-team">Team</label><p-select inputId="hrm-change-team" name="team" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(office.teams())" [ngModel]="team()" (ngModelChange)="team.set($event)" /></div>
        <div class="field"><label for="hrm-change-lead">Lead</label><ox-hrm-person-select inputId="hrm-change-lead" placeholder="Nobody" [clearable]="true" [people]="leads()" [(person)]="lead" /></div>
        <div class="field"><label for="hrm-change-hours">Hours a week</label><p-inputnumber inputId="hrm-change-hours" name="hours" fluid showButtons [min]="4" [max]="40" [step]="4" [ngModel]="hours()" (ngModelChange)="hours.set($event ?? 40)" /></div>
        <div class="field"><label for="hrm-change-contract">Contract</label><p-select inputId="hrm-change-contract" name="contract" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="contracts" [ngModel]="contract()" (ngModelChange)="contract.set($event)" /></div>
        <div class="field"><label for="hrm-change-until">Until</label><p-datepicker inputId="hrm-change-until" name="until" fluid appendTo="body" dateFormat="d M yy" [disabled]="contract() === 'permanent'" [minDate]="from()" [ngModel]="contract() === 'permanent' ? null : until()" (ngModelChange)="until.set($event)" /></div>
        <div class="field wide"><label for="hrm-change-pay">Pay a month, for {{ hours() }} hours</label><p-inputnumber inputId="hrm-change-pay" name="pay" mode="currency" currency="EUR" locale="en" [maxFractionDigits]="0" [min]="0" [step]="50" showButtons [ngModel]="pay()" (ngModelChange)="pay.set($event ?? 0)" />
          @if (band(); as range) { <span class="small" [class.muted]="!range.out" [class.warn]="range.out">{{ role() }} pays {{ range.from }} to {{ range.to }}</span> }
        </div>
        <div class="field wide"><label for="hrm-change-from">From when</label><p-datepicker inputId="hrm-change-from" name="from" appendTo="body" dateFormat="d M yy" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
        @if (lines().length) { <div class="wide sum" aria-live="polite"><p class="strong small">{{ later() ? 'From then on:' : 'This changes now:' }}</p><ul class="small">@for (line of lines(); track line) { <li>{{ line }}</li> }</ul></div> }
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="office.changing.set(null)" /><p-button [label]="later() ? 'Plan it' : 'Change'" [disabled]="!lines().length || !from()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .wide { grid-column: 1 / -1; }
    .warn { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .sum { padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 70%, var(--p-content-background)); }
    .sum li { margin-top: 0.25rem; }
    @media (max-width: 40rem) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class ChangeDialog {
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly jobs = Object.keys(PROFILES).sort();
  protected readonly contracts = Object.entries(CONTRACTS).map(([id, name]) => ({ id, name }));
  /** Who it is about; what they are now fills the form each time it opens. */
  protected readonly own = computed(() => this.staff.person(this.office.changing()));
  private readonly fresh = <T>(pick: (own: Person) => T) => linkedSignal<string | null, T>({ source: () => this.office.changing(), computation: () => pick(this.own()) });
  protected readonly from = this.fresh<Date | null>(() => toDate(`${monthOf(today(), 1)}-01`));
  protected readonly role = this.fresh((own) => own.role);
  protected readonly team = this.fresh((own) => own.team);
  protected readonly lead = this.fresh<string | null>((own) => own.lead);
  protected readonly hours = this.fresh((own) => own.hours);
  protected readonly contract = this.fresh<Contract>((own) => own.contract);
  protected readonly until = this.fresh<Date | null>((own) => (own.until ? toDate(own.until) : null));
  protected readonly pay = this.fresh((own) => own.pay);
  /** Nobody can be led by who they lead themselves. */
  protected readonly leads = computed(() => this.staff.here().filter(({ id }) => id !== this.own().id && !this.staff.leads(this.own().id, id)));
  protected readonly later = computed(() => !!this.from() && isoDay(this.from()!) > today());
  protected readonly band = computed(() => {
    const range = BANDS[this.role()];
    if (!range) return null;
    const [from, to] = range.map((euros) => (euros * this.hours()) / 40);
    return { from: money(from), to: money(to), out: this.pay() < from || this.pay() > to };
  });
  private readonly patch = computed<Partial<Person>>(() => {
    const own = this.own();
    const until = this.contract() === 'permanent' || !this.until() ? null : isoDay(this.until()!);
    const next = { role: this.role().trim() || own.role, team: this.team(), lead: this.lead(), hours: this.hours(), contract: this.contract(), until, pay: this.pay() };
    const moved = next.team !== own.team;
    const patch = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== own[key as keyof Person])) as Partial<Person>;
    return moved ? { ...patch, parts: [{ team: next.team, share: 100, as: next.role }] } : patch;
  });
  protected readonly lines = computed(() => (this.own().id ? this.staff.describe(this.own(), this.patch()) : []).map(([, text]) => text[0].toUpperCase() + text.slice(1)));

  protected save(): void {
    if (!this.lines().length || !this.from()) return;
    const { id } = this.own();
    const [patch, from] = [this.patch(), isoDay(this.from()!)];
    this.office.changing.set(null);
    this.staff.changeFrom(id, patch, from);
  }
}
