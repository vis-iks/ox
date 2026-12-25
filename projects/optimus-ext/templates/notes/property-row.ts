import { Component, computed, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { linkHref, linkLabel, readLink } from './link-text';
import { Links } from './links';
import type { Property, PropertyKind, PropertyValue } from './model';
import { Vault } from './vault';
import { byText, isoDay, toDate } from './words';

export const PROPERTY_KINDS: readonly { readonly id: PropertyKind; readonly name: string; readonly icon: string }[] = [
  { id: 'text', name: 'Text', icon: 'pi pi-align-left' },
  { id: 'list', name: 'List', icon: 'pi pi-list' },
  { id: 'number', name: 'Number', icon: 'pi pi-hashtag' },
  { id: 'checkbox', name: 'Checkbox', icon: 'pi pi-check-square' },
  { id: 'date', name: 'Date', icon: 'pi pi-calendar' },
];

/** One property of a note: what it is called, and its value in a field that fits its kind. */
@Component({
  selector: 'ox-notes-property',
  imports: [AutoComplete, Checkbox, DatePicker, FormsModule, InputNumber, InputText, Menu],
  template: `
    @let own = property();
    <button type="button" class="kind focus" [attr.aria-label]="own.name + ', ' + kindName()" aria-haspopup="menu" (click)="open($event)"><i [class]="icon()" aria-hidden="true"></i></button>
    <p-menu [model]="items()" [popup]="true" appendTo="body" />
    <input #name class="name" type="text" [value]="own.name" aria-label="Name of the property" (change)="onRename.emit(name.value.trim() || own.name); name.value = own.name" (keydown.enter)="name.blur()" (keydown.escape)="name.value = own.name; name.blur(); $event.stopPropagation()" />
    <div class="value">
      @switch (kind()) {
        @case ('checkbox') { <p-checkbox [binary]="true" [ngModel]="own.value === true" (onChange)="onValue.emit($event.checked)" [ariaLabel]="own.name" /> }
        @case ('number') { <p-inputnumber [ngModel]="amount()" (ngModelChange)="onValue.emit($event ?? '')" [useGrouping]="false" [maxFractionDigits]="3" [fluid]="true" size="small" [ariaLabel]="own.name" /> }
        @case ('date') { <p-datepicker [ngModel]="date()" (ngModelChange)="onValue.emit(dayOf($event))" dateFormat="d MM yy" [showIcon]="true" iconDisplay="input" [showOnFocus]="false" appendTo="body" size="small" [fluid]="true" placeholder="No date" [ariaLabel]="own.name" /> }
        @case ('list') { <p-autocomplete [multiple]="true" [ngModel]="list()" (ngModelChange)="onValue.emit($event ?? [])" [suggestions]="found()" (completeMethod)="search($event.query)" [addOnBlur]="true" [addOnTab]="true" separator="," [autoOptionFocus]="true" [showEmptyMessage]="false" appendTo="body" [fluid]="true" size="small" [placeholder]="list().length ? '' : 'Nothing yet'" [ariaLabel]="own.name" /> }
        @default {
          @if (link(); as link) {
            <span class="linked"><a class="note-link" [class.missing]="link.missing" [href]="link.href">{{ link.label }}</a><button type="button" class="change focus" [attr.aria-label]="'Change ' + own.name" (click)="editing.set(true)"><i class="pi pi-pencil" aria-hidden="true"></i></button></span>
          } @else {
            <input #text pInputText pSize="small" type="text" class="p-inputtext-fluid" [value]="own.value" placeholder="Nothing yet" [attr.aria-label]="own.name" (change)="onValue.emit(text.value.trim())" (blur)="editing.set(false)" (keydown.enter)="text.blur()" />
          }
        }
      }
    </div>
  `,
  styles: `
    :host { display: grid; grid-template-columns: auto minmax(5rem, 8rem) minmax(0, 1fr); align-items: center; gap: 0.25rem; min-height: 2rem; border-radius: var(--p-content-border-radius); }
    p-menu { display: contents; }
    .focus:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 1px; box-shadow: var(--p-focus-ring-shadow); }
    .kind, .change { display: grid; place-items: center; width: 1.75rem; height: 1.75rem; padding: 0; border: 0 none; border-radius: var(--p-content-border-radius); background: transparent; color: var(--p-text-muted-color); cursor: pointer; }
    .kind:hover, .change:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
    .pi { font-size: 0.875rem; }
    .name { box-sizing: border-box; width: 100%; min-width: 0; padding: 0.25rem 0.375rem; border: 1px solid transparent; border-radius: var(--p-content-border-radius); outline: 0 none; background: transparent; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; text-overflow: ellipsis; }
    .name:hover { background: var(--p-content-hover-background); }
    .name:focus { border-color: var(--p-inputtext-focus-border-color); background: var(--p-inputtext-background); color: var(--p-text-color); }
    .value {
      min-width: 0; min-height: 2rem; display: grid; align-items: center;
      --p-inputtext-border-color: transparent; --p-inputtext-background: transparent; --p-inputtext-shadow: none; --p-inputtext-hover-border-color: var(--p-content-border-color);
      --p-autocomplete-border-color: transparent; --p-autocomplete-background: transparent; --p-autocomplete-shadow: none; --p-autocomplete-hover-border-color: var(--p-content-border-color);
    }
    .value ::ng-deep .p-chip { padding: 0.0625rem 0.375rem 0.0625rem 0.625rem; gap: 0.25rem; font-size: 0.875rem; line-height: 1.5; }
    .value ::ng-deep .p-chip-remove-icon { width: 0.875rem; height: 0.875rem; font-size: 0.875rem; color: var(--p-text-muted-color); }
    p-checkbox { margin-inline-start: 0.625rem; }
    .linked { display: flex; align-items: center; gap: 0.25rem; padding-inline-start: 0.625rem; }
    .linked a { font-size: 0.875rem; }
    .change { opacity: 0; }
    .linked:hover .change, .change:focus-visible { opacity: 1; }
    @media (hover: none) { .change { opacity: 1; } }
    .value ::ng-deep .p-autocomplete-input-chip { flex: 1 1 0.25rem; min-width: 0; }
    .value ::ng-deep .p-autocomplete-input-chip input { width: 100%; }
    @container pane (max-width: 30rem) { :host { grid-template-columns: auto minmax(4rem, 5.5rem) minmax(0, 1fr); } }
  `,
})
export class PropertyRow {
  private readonly links = inject(Links);
  private readonly vault = inject(Vault);
  readonly property = input.required<Property>();
  /** The kind it is shown as: an empty date is still a date. */
  readonly kind = input.required<PropertyKind>();
  readonly onValue = output<PropertyValue>();
  readonly onRename = output<string>();
  readonly onKind = output<PropertyKind>();
  readonly onRemove = output<void>();
  protected readonly menu = viewChild.required(Menu);
  /** A link is changed as text: `[[Wim]]`. */
  protected readonly editing = linkedSignal<Property, boolean>({ source: this.property, computation: () => false });
  protected readonly found = signal<string[]>([]);
  protected readonly icon = computed(() => PROPERTY_KINDS.find(({ id }) => id === this.kind())!.icon);
  protected readonly kindName = computed(() => PROPERTY_KINDS.find(({ id }) => id === this.kind())!.name.toLowerCase());
  protected readonly amount = computed(() => (typeof this.property().value === 'number' ? this.property().value : null));
  protected readonly date = computed(() => toDate(String(this.property().value)));
  protected readonly list = computed<string[]>(() => {
    const { value } = this.property();
    return Array.isArray(value) ? [...value] : value === '' ? [] : [String(value)];
  });
  protected readonly link = computed(() => {
    const parts = this.editing() ? null : readLink(String(this.property().value));
    return parts && { href: linkHref(parts), label: linkLabel(parts), missing: !!parts.target && !this.links.find(parts.target) };
  });
  protected readonly items = signal<MenuItem[]>([]);

  protected open(event: Event): void {
    const kinds: MenuItem[] = PROPERTY_KINDS.map(({ id, name, icon }) => ({ label: name, icon: id === this.kind() ? 'pi pi-check' : icon, command: () => this.onKind.emit(id) }));
    this.items.set([{ label: 'Kind', items: [...kinds, { separator: true }, { label: 'Take away', icon: 'pi pi-times', command: () => this.onRemove.emit() }] }]);
    this.menu().toggle(event);
  }

  protected dayOf(date: Date | null): string {
    return date ? isoDay(date) : '';
  }
  /** What other notes have for the same property, and for `tags` all tags. */
  protected search(query: string): void {
    const { name, value } = this.property();
    const all = new Set<string>(name === 'tags' ? this.links.tags().keys() : []);
    for (const file of this.vault.notes()) for (const own of this.links.facts(file).properties) if (own.name === name && Array.isArray(own.value)) own.value.forEach((one) => all.add(one));
    const asked = query.trim().replace(/^#/, '');
    const has = Array.isArray(value) ? value : [];
    const found = [...all].filter((one) => one.toLowerCase().includes(asked.toLowerCase()) && !has.includes(one)).sort(byText).slice(0, 12);
    // What begins with the letters goes first. What is typed can be picked as well, so Enter takes a new word.
    found.sort((a, b) => Number(b.toLowerCase().startsWith(asked.toLowerCase())) - Number(a.toLowerCase().startsWith(asked.toLowerCase())));
    this.found.set(asked && !found.some((one) => one.toLowerCase() === asked.toLowerCase()) ? [...found, asked] : found);
  }
}
