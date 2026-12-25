import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { OxItemPicker, OxPickerButton } from 'optimus-ext/item-picker';
import type { Company, Contact, Deal, Ref } from './model';
import { type Field, FIELD_NAMES, NONE, Options } from './options';
import { Picture, SellerFace, StageTag, StandingTag } from './parts';

/** One field of a record: it shows the value, and pressing it gives the others. With `named` the words are beside the picture. */
@Component({
  selector: 'ox-crm-pick',
  imports: [OxItemPicker, OxPickerButton, Picture, SellerFace, StageTag, StandingTag],
  template: `
    <ox-item-picker [label]="name() + ': ' + value()" [items]="items()" [searchable]="items().length > 7" [selected]="[id()]" (selectedChange)="pick($event[0])">
      <ng-template oxPickerButton>
        @switch (field()) {
          @case ('stage') { <ox-crm-stage [id]="id()" /> }
          @case ('standing') { <ox-crm-standing [standing]="$any(id())" /> }
          @case ('owner') { <ox-crm-seller size="small" [alone]="!named()" [id]="none() ? null : id()" /> @if (named()) { <span class="cut" [class.muted]="none()">{{ none() ? 'Nobody yet' : value() }}</span> } }
          @case ('company') { @if (!none()) { <ox-crm-picture class="small" [ref]="$any('company/' + id())" /> } <span class="cut" [class.muted]="none()">{{ none() ? 'None' : value() }}</span> }
          @default { <span class="cut" [class.muted]="none()">{{ none() ? 'Not known' : value() }}</span> }
        }
      </ng-template>
    </ox-item-picker>
  `,
  styles: `
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .muted { color: var(--p-text-muted-color); }
    .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `,
  host: { '(click)': '$event.stopPropagation()' },
})
export class Pick {
  private readonly options = inject(Options);
  readonly ref = input.required<Ref>();
  readonly record = input.required<Deal | Contact | Company>();
  readonly field = input.required<Field>();
  readonly named = input(false, { transform: booleanAttribute });
  protected readonly name = computed(() => FIELD_NAMES[this.field()]);
  protected readonly items = computed(() => this.options.of(this.field()));
  protected readonly id = computed(() => this.options.idOf(this.record() as Partial<Deal & Contact>, this.field()));
  protected readonly none = computed(() => this.id() === NONE);
  protected readonly value = computed(() => this.options.nameOf(this.record() as Partial<Deal & Contact>, this.field()));

  protected pick(id: string | undefined): void {
    if (id && id !== this.id()) this.options.set([this.ref()], this.field(), id);
  }
}
