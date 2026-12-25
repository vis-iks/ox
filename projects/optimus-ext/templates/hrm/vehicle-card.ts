import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';
import { Card } from './card';
import { LEASERS } from './data';
import { LOOK } from './look';
import type { Person, Vehicle } from './model';
import { VEHICLES } from './names';
import { Office } from './office';
import { Staff } from './staff';
import { dayFromNow, daysBetween, isoDay, longDay, toDate, today } from './words';

const NONE: Vehicle = { kind: 'train', model: '', plate: '', power: '', company: '', from: '', until: '', km: 0, most: 0 };
const KM = new Intl.NumberFormat('en');

/** How somebody travels: a car that the company leases, with its contract and its kilometres, or their own way. */
@Component({
  selector: 'ox-hrm-vehicle',
  imports: [Button, Card, DatePicker, Dialog, FormsModule, InputNumber, InputText, OxBulletMeter, Select, SelectButton, Tag],
  template: `
    <ox-hrm-card title="How they travel">
      @if (hr()) { <p-button acts size="small" severity="secondary" [text]="true" [label]="person().vehicle ? 'Change' : 'Add'" [ariaLabel]="(person().vehicle ? 'Change' : 'Add') + ' how they travel'" (onClick)="edit()" /> }
      @if (person().vehicle; as own) {
        <div class="line head">
          <span class="mark"><i [class]="kinds[own.kind].icon" aria-hidden="true"></i></span>
          <div class="grow"><p class="strong">{{ own.model }}</p><p class="muted small">{{ own.kind === 'lease' ? 'Leased from ' + own.company : own.kind === 'own' ? 'Their own car' : kinds[own.kind].name }}</p></div>
          @if (own.plate) { <span class="plate number" [attr.aria-label]="'Number plate ' + own.plate">{{ own.plate }}</span> }
        </div>
        @if (own.kind === 'lease') {
          <dl class="small">
            <dt>Power</dt><dd>{{ own.power }}</dd>
            <dt>Contract</dt><dd>until {{ day(own.until) }} @if (left() < 120) { <p-tag severity="warn" [value]="left() < 0 ? 'Has ended' : left() + ' days left'" /> }</dd>
            <dt>Kilometres a year</dt><dd class="number">{{ km(own.km) }} of {{ km(own.most) }}</dd>
          </dl>
          <ox-bullet-meter label="Kilometres of this year" [value]="own.km" [max]="own.most * 1.25" [target]="own.most" [valueText]="km(own.km) + ' of ' + km(own.most)" />
          @if (own.km > own.most) { <p class="small muted">{{ km(own.km - own.most) }} km more than the contract allows.</p> }
        } @else if (own.kind === 'own') { <dl class="small"><dt>Power</dt><dd>{{ own.power }}</dd><dt>Paid back a year</dt><dd class="number">{{ km(own.km) }} km</dd></dl> }
      } @else { <p class="muted small">Nothing written down yet.</p> }
    </ox-hrm-card>
    <p-dialog closeAriaLabel="Close" [header]="'How ' + person().name + ' travels'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [(visible)]="open">
      @let own = draft();
      <div class="fields">
        <p-selectbutton class="wide" size="small" ariaLabel="How" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(ways)" [ngModel]="own.kind" (ngModelChange)="set({ kind: $event })" />
        @if (own.kind === 'lease' || own.kind === 'own') {
          <div class="field"><label for="hrm-car">Car</label><input pInputText id="hrm-car" [ngModel]="own.model" (ngModelChange)="set({ model: $event })" /></div>
          <div class="field"><label for="hrm-plate">Number plate</label><input pInputText id="hrm-plate" [ngModel]="own.plate" (ngModelChange)="set({ plate: $event.toUpperCase() })" /></div>
          <div class="field"><label for="hrm-power">Power</label><p-select inputId="hrm-power" fluid appendTo="body" [options]="['Electric', 'Petrol', 'Diesel', 'Hybrid']" [ngModel]="own.power" (ngModelChange)="set({ power: $event })" /></div>
          <div class="field"><label for="hrm-km">Kilometres a year</label><p-inputnumber inputId="hrm-km" fluid suffix=" km" [min]="0" [ngModel]="own.km" (ngModelChange)="set({ km: $event ?? 0 })" /></div>
        }
        @if (own.kind === 'lease') {
          <div class="field"><label for="hrm-leaser">Leased from</label><p-select inputId="hrm-leaser" fluid appendTo="body" optionLabel="name" optionValue="name" [options]="$any(leasers)" [ngModel]="own.company" (ngModelChange)="set({ company: $event })" /></div>
          <div class="field"><label for="hrm-until">Until</label><p-datepicker inputId="hrm-until" fluid appendTo="body" dateFormat="d M yy" [ngModel]="own.until ? date(own.until) : null" (ngModelChange)="set({ until: $event ? iso($event) : '' })" /></div>
          <div class="field"><label for="hrm-most">Kilometres in the contract</label><p-inputnumber inputId="hrm-most" fluid suffix=" km" [min]="0" [step]="5000" [ngModel]="own.most" (ngModelChange)="set({ most: $event ?? 0 })" /></div>
        }
      </div>
      <ng-template #footer>@if (person().vehicle) { <p-button severity="secondary" [text]="true" label="Take off" (onClick)="save(null)" /> }<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save(draft())" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .head { gap: 0.75rem; }
    .mark { display: grid; flex: none; width: 2.5rem; height: 2.5rem; place-items: center; border-radius: var(--p-content-border-radius); background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .plate { flex: none; padding: 0.125rem 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-yellow-400) 22%, transparent); font-size: 0.875rem; font-weight: 600; letter-spacing: 0.03em; }
    dl { display: grid; grid-template-columns: 9rem minmax(0, 1fr); align-items: center; gap: 0.375rem 0.5rem; margin-top: 0.875rem; }
    dt { color: var(--p-text-muted-color); }
    dd { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    ox-bullet-meter { display: block; margin: 0.625rem 0 0.375rem; }
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .wide { grid-column: 1 / -1; }
    @media (max-width: 40rem) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class VehicleCard {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly kinds = VEHICLES;
  protected readonly ways = (Object.keys(VEHICLES) as Vehicle['kind'][]).map((id) => ({ id, name: { lease: 'Lease car', own: 'Own car', bike: 'Bicycle', train: 'Train' }[id] }));
  protected readonly leasers = LEASERS;
  protected readonly day = longDay;
  protected readonly date = toDate;
  protected readonly iso = isoDay;
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly left = computed(() => daysBetween(today(), this.person().vehicle?.until || today()));
  protected readonly open = signal(false);
  protected readonly draft = signal<Vehicle>(NONE);
  protected readonly ready = computed(() => {
    const { kind, model, plate, company, until } = this.draft();
    return kind === 'bike' || kind === 'train' || (!!model.trim() && !!plate.trim() && (kind === 'own' || (!!company && !!until)));
  });
  protected readonly km = (many: number): string => KM.format(many);

  protected edit(): void {
    this.draft.set(this.person().vehicle ?? { ...NONE, kind: 'lease', power: 'Electric', company: LEASERS[0].name, from: today(), until: dayFromNow(1460), most: 25_000 });
    this.open.set(true);
  }
  protected set(patch: Partial<Vehicle>): void {
    this.draft.update((own) => ({ ...own, ...patch }));
  }
  protected save(draft: Vehicle | null): void {
    const { id, name } = this.person();
    this.open.set(false);
    const vehicle = !draft ? null : draft.kind === 'bike' ? { ...NONE, kind: 'bike' as const, model: 'Bicycle' } : draft.kind === 'train' ? { ...NONE, model: 'Travel card' } : draft;
    this.staff.set([id], { vehicle }, `Changed how ${name} travels`);
  }
}
