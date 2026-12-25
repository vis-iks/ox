import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Book } from './book';
import { Desk } from './desk';
import { LOOK } from './look';
import { ME, type RecordKind, type Ref } from './model';
import { RECORDS } from './names';
import { type Field, NONE, Options } from './options';
import { Picture, RecordLink } from './parts';
import { isoDay } from './words';

/** Of what is typed: a company or a person that is not there yet is made along with the deal. */
interface Draft {
  readonly name: string;
  readonly company: string;
  readonly person: string;
  readonly email: string;
  readonly phone: string;
  readonly role: string;
  readonly domain: string;
  readonly city: string;
  readonly value: number | null;
  readonly closes: Date | null;
  readonly stage: string;
  readonly owner: string;
  readonly source: string;
  readonly industry: string;
}

/** A new deal, person or company. It says so when it looks like one that is there already. */
@Component({
  selector: 'ox-crm-create',
  imports: [Button, DatePicker, Dialog, FormsModule, InputNumber, InputText, Picture, RecordLink, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'New ' + word()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!desk.creating()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="desk.creating.set(null)">
      @if (desk.creating(); as start) {
        @let own = draft();
        <form id="crm-new" class="fields" (ngSubmit)="create()">
          <div class="field wide"><label for="crm-name">{{ start.kind === 'deal' ? 'What is it about' : 'Name' }}</label><input #field pInputText id="crm-name" name="name" autocomplete="off" [ngModel]="own.name" (ngModelChange)="set({ name: $event })" /></div>
          @if (similar().length) { <div class="wide small similar"><span class="muted">Maybe it is there already:</span>@for (ref of similar(); track ref) { <a class="link line" [oxRecord]="ref" (click)="desk.creating.set(null)"><ox-crm-picture class="small" [ref]="ref" />{{ book.nameOf(ref) }}</a> }</div> }
          @if (start.kind !== 'company') {
            <div class="field" [class.wide]="start.kind === 'person'"><label for="crm-company">Company</label><p-select inputId="crm-company" name="company" fluid appendTo="body" optionLabel="name" optionValue="name" placeholder="None" [editable]="true" [showClear]="true" [options]="$any(companies())" [ngModel]="own.company || null" (ngModelChange)="set({ company: $event ?? '' })" /></div>
          }
          @switch (start.kind) {
            @case ('deal') {
              <div class="field"><label for="crm-person">Who decides</label><p-select inputId="crm-person" name="person" fluid appendTo="body" optionLabel="name" optionValue="name" placeholder="Not known" [editable]="true" [showClear]="true" [options]="$any(people())" [ngModel]="own.person || null" (ngModelChange)="set({ person: $event ?? '' })" /></div>
              <div class="field"><label for="crm-value">Value for a year</label><p-inputnumber inputId="crm-value" name="value" fluid mode="currency" currency="EUR" locale="en" [maxFractionDigits]="0" [min]="0" [ngModel]="own.value" (ngModelChange)="set({ value: $event })" /></div>
              <div class="field"><label for="crm-date">Expected</label><p-datepicker inputId="crm-date" name="closes" fluid appendTo="body" dateFormat="d M yy" placeholder="No date" [showClear]="true" [ngModel]="own.closes" (ngModelChange)="set({ closes: $event })" /></div>
            }
            @case ('person') {
              <div class="field"><label for="crm-email">Email</label><input pInputText id="crm-email" name="email" type="email" autocomplete="off" [ngModel]="own.email" (ngModelChange)="set({ email: $event })" /></div>
              <div class="field"><label for="crm-phone">Phone</label><input pInputText id="crm-phone" name="phone" autocomplete="off" [ngModel]="own.phone" (ngModelChange)="set({ phone: $event })" /></div>
              <div class="field"><label for="crm-role">What they do</label><input pInputText id="crm-role" name="role" autocomplete="off" [ngModel]="own.role" (ngModelChange)="set({ role: $event })" /></div>
            }
            @case ('company') {
              <div class="field"><label for="crm-domain">Website</label><input pInputText id="crm-domain" name="domain" autocomplete="off" [ngModel]="own.domain" (ngModelChange)="set({ domain: $event })" /></div>
              <div class="field"><label for="crm-city">City</label><input pInputText id="crm-city" name="city" autocomplete="off" [ngModel]="own.city" (ngModelChange)="set({ city: $event })" /></div>
            }
          }
          @for (field of picks(); track field.id) { <div class="field"><label [for]="'crm-new-' + field.id">{{ field.name }}</label><p-select [inputId]="'crm-new-' + field.id" [name]="field.id" fluid appendTo="body" optionLabel="label" optionValue="id" placeholder="Not known" [options]="$any(of(field.id))" [ngModel]="$any(own)[field.id]" (ngModelChange)="choose(field.id, $event)" /></div> }
        </form>
        @if (made(); as made) { <p class="muted small made">{{ made }}</p> }
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.creating.set(null)" />
        <p-button label="Add" [disabled]="!draft().name.trim()" (onClick)="create()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; } .wide { grid-column: 1 / -1; } .similar { display: grid; gap: 0.25rem; } .similar a { justify-self: start; } .made { margin-top: 1rem; } @media (max-width: 40rem) { .fields { grid-template-columns: minmax(0, 1fr); } }`],
})
export class CreateDialog {
  protected readonly desk = inject(Desk);
  protected readonly book = inject(Book);
  private readonly options = inject(Options);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly word = computed(() => RECORDS[this.desk.creating()?.kind ?? 'deal'].name.toLowerCase());
  protected readonly draft = linkedSignal<Draft>(() => {
    const start = this.desk.creating();
    const person = this.book.person(start?.person);
    return { name: start?.name ?? '', company: this.book.company(start?.company ?? person?.company)?.name ?? '', person: person?.name ?? '', email: '', phone: '', role: '', domain: '', city: '', value: null, closes: null, stage: start?.stage ?? this.desk.openStages()[0].id, owner: ME, source: '', industry: '' };
  });
  protected readonly companies = computed(() => [...this.book.companies()].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly company = computed(() => this.same(this.book.companies(), this.draft().company));
  /** Only those of the company, once that is known. */
  protected readonly people = computed(() => (this.company() ? this.book.peopleOf(this.company()!.id) : this.book.people()));
  protected readonly picks = computed<readonly { readonly id: Field; readonly name: string }[]>(() => ({
    deal: [{ id: 'stage', name: 'Stage' }, { id: 'source', name: 'How they found us' }, { id: 'owner', name: 'Owner' }] as const,
    person: [{ id: 'owner', name: 'Owner' }] as const,
    company: [{ id: 'industry', name: 'Industry' }, { id: 'owner', name: 'Owner' }] as const,
  })[this.desk.creating()?.kind ?? 'deal']);
  protected readonly similar = computed<readonly Ref[]>(() => {
    const { name, email, phone, domain } = this.draft();
    const kind = this.desk.creating()?.kind;
    if (kind === 'person') return this.book.twins({ name, email, phone, company: this.company()?.id ?? null }).map(({ id }) => `person/${id}` as const).slice(0, 3);
    if (kind !== 'company' || name.trim().length < 3) return [];
    return this.book.companies().filter((own) => own.name.toLowerCase().includes(name.trim().toLowerCase()) || (domain && own.domain === domain.trim().toLowerCase())).map(({ id }) => `company/${id}` as const).slice(0, 3);
  });
  /** What will be made along with it. */
  protected readonly made = computed(() => {
    const { company, person } = this.draft();
    const kind = this.desk.creating()?.kind;
    const fresh = [kind !== 'company' && company.trim() && !this.company() ? company.trim() : '', kind === 'deal' && person.trim() && !this.same(this.people(), person) ? person.trim() : ''].filter(Boolean);
    return fresh.length ? `${fresh.join(' and ')} ${fresh.length > 1 ? 'are' : 'is'} not there yet, and will be added too.` : '';
  });

  protected set(patch: Partial<Draft>): void {
    this.draft.update((own) => ({ ...own, ...patch }));
  }
  protected choose(field: Field, id: string): void {
    this.set({ [field]: id });
  }
  /** Winning a deal goes through its own form. */
  protected of(field: Field) {
    return this.options.of(field).filter(({ id }) => field !== 'stage' || !this.desk.stage(id).end);
  }
  private same<T extends { readonly name: string }>(all: readonly T[], name: string): T | undefined {
    return all.find((own) => own.name.toLowerCase() === name.trim().toLowerCase());
  }
  protected create(): void {
    const own = this.draft();
    const name = own.name.trim();
    if (!name) return;
    const kind: RecordKind = this.desk.creating()!.kind;
    const owner = own.owner === NONE ? null : own.owner;
    const company = kind === 'company' || !own.company.trim() ? null : (this.company()?.id ?? this.book.addCompany({ name: own.company.trim() }));
    let ref: Ref;
    if (kind === 'deal') {
      const person = own.person.trim() ? (this.same(this.people(), own.person)?.id ?? this.book.addPerson({ name: own.person.trim(), company })) : null;
      ref = `deal/${this.book.addDeal({ title: name, company, people: person ? [person] : [], value: own.value ?? 0, closes: own.closes && isoDay(own.closes), stage: own.stage, owner, source: own.source })}`;
    } else if (kind === 'person') ref = `person/${this.book.addPerson({ name, company, owner, email: own.email.trim(), phone: own.phone.trim(), role: own.role.trim() })}`;
    else ref = `company/${this.book.addCompany({ name, owner, domain: own.domain.trim().toLowerCase(), city: own.city.trim(), industry: own.industry })}`;
    this.desk.creating.set(null);
    this.desk.say(`${name} is added`, { label: 'Open', run: () => this.desk.open(ref) });
  }
}
