import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Book, kindOf } from './book';
import { Log } from './log';
import { LOOK } from './look';
import type { Company, Contact, Deal, RecordKind, Ref } from './model';
import { type Field, FIELD_NAMES } from './options';
import { Pick } from './pick';
import { isoDay, money, today } from './words';

type Text = 'role' | 'email' | 'phone' | 'domain' | 'city' | 'size' | 'value';
type Fact = { readonly pick: Field } | { readonly text: Text; readonly name: string; readonly number?: boolean } | { readonly closes: true };
const FACTS: Readonly<Record<RecordKind, readonly Fact[]>> = {
  deal: [{ pick: 'owner' }, { text: 'value', name: 'Value', number: true }, { closes: true }, { pick: 'company' }, { pick: 'source' }],
  person: [{ pick: 'standing' }, { text: 'role', name: 'What they do' }, { pick: 'company' }, { text: 'email', name: 'Email' }, { text: 'phone', name: 'Phone' }, { pick: 'owner' }],
  company: [{ pick: 'industry' }, { text: 'domain', name: 'Website' }, { text: 'city', name: 'City' }, { text: 'size', name: 'People', number: true }, { pick: 'owner' }],
};

/** What is known about a record. Press a value to change it. */
@Component({
  selector: 'ox-crm-facts',
  imports: [DatePicker, FormsModule, OxInlineEdit, OxTimeAgo, Pick],
  template: `
    @let own = record();
    <dl>
      @for (fact of facts(); track $index) {
        @if (fact.pick; as field) { <dt>{{ names[field] }}</dt><dd><ox-crm-pick named [field]="field" [ref]="ref()" [record]="own" /></dd> }
        @else if (fact.closes) {
          <dt><label for="crm-closes">Expected</label></dt>
          <dd [class.late]="late()"><p-datepicker inputId="crm-closes" size="small" appendTo="body" dateFormat="d M yy" placeholder="No date" [showClear]="true" [ngModel]="closes()" (ngModelChange)="book.change([ref()], { closes: $event ? iso($event) : null })" /></dd>
        } @else if (fact.text === 'value' && deal().lines.length) { <dt>Value</dt><dd class="flat number" title="The sum of what they buy">{{ euros(deal().value) }}</dd> }
        @else { <dt>{{ fact.name }}</dt><dd><ox-inline-edit class="edit" size="small" [ariaLabel]="fact.name!" [type]="fact.number ? 'number' : 'text'" [value]="$any(own)[fact.text!]" [display]="shown(fact.text!)" (onCommit)="set(fact.text!, $event)" /></dd> }
      }
      @if (last(); as at) { <dt>Last contact</dt><dd class="flat"><ox-time-ago [at]="at" /></dd> }
      <dt>Added</dt><dd class="flat"><ox-time-ago [at]="own.made" /></dd>
    </dl>
  `,
  styles: [LOOK, `
    :host { display: block; }
    dl { display: grid; grid-template-columns: 6.25rem minmax(0, 1fr); align-items: center; gap: 0.25rem 0.5rem; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { display: flex; align-items: center; min-width: 0; min-height: 2.125rem; }
    .flat { padding-inline: 0.375rem; }
    .edit { flex: 1; min-width: 0; margin-inline-start: 0.375rem; }
    .edit ::ng-deep .ox-inline-edit-display-end { justify-content: flex-start; }
    .late ::ng-deep input { color: var(--p-red-500); font-weight: 500; }
    p-datepicker { width: 9rem; --p-inputtext-background: transparent; --p-inputtext-border-color: transparent; --p-inputtext-sm-padding-x: 0.375rem; --p-inputtext-shadow: none; }
    /* Above the rest, where the page is one column but not a phone. */
    @container (min-width: 34rem) and (max-width: 48rem) { dl { grid-template-columns: 6.25rem minmax(0, 1fr) 6.25rem minmax(0, 1fr); column-gap: 1rem; } }
  `],
})
export class Facts {
  protected readonly book = inject(Book);
  private readonly log = inject(Log);
  readonly ref = input.required<Ref>();
  readonly record = input.required<Deal | Contact | Company>();
  protected readonly names = FIELD_NAMES;
  protected readonly euros = money;
  protected readonly iso = isoDay;
  protected readonly facts = computed(() => FACTS[kindOf(this.ref())] as readonly { readonly pick?: Field; readonly text?: Text; readonly name?: string; readonly number?: boolean; readonly closes?: true }[]);
  protected readonly deal = computed(() => this.record() as Deal);
  protected readonly closes = computed(() => (this.deal().closes ? new Date(`${this.deal().closes}T00:00`) : null));
  protected readonly late = computed(() => !this.deal().closed && !!this.deal().closes && this.deal().closes! < today());
  protected readonly last = computed(() => this.log.last(this.ref()));

  protected shown(field: Text): string {
    const value = (this.record() as unknown as Readonly<Record<string, string | number | null>>)[field];
    return field === 'value' ? money(Number(value)) : value === null || value === '' ? 'Not known' : String(value);
  }
  protected set(field: Text, value: string | number | null): void {
    const number = field === 'value' || field === 'size';
    this.book.change([this.ref()], { [field]: number ? (field === 'value' ? Math.max(0, Number(value ?? 0)) : value) : String(value ?? '').trim() });
  }
}
