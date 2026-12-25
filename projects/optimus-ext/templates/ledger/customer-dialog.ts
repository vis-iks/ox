import { Component, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';

const FIELDS = [
  { id: 'name', label: 'Name of the company', type: 'text', wide: true },
  { id: 'person', label: 'Who gets the invoice', type: 'text', wide: false },
  { id: 'email', label: 'Email', type: 'email', wide: false },
  { id: 'street', label: 'Street and number', type: 'text', wide: false },
  { id: 'town', label: 'Postcode and town', type: 'text', wide: false },
] as const;

/** A customer you have not written to before. */
@Component({
  selector: 'ox-ledger-customer',
  imports: [Button, Dialog, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" header="New customer" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="!!desk.meeting()" (visibleChange)="$event || desk.meeting.set(null)">
      <form id="ledger-customer" (ngSubmit)="save()">
        @for (field of fields; track field.id) { <div class="field" [class.wide]="field.wide"><label [for]="'ledger-new-' + field.id">{{ field.label }}</label><input pInputText fluid autocomplete="off" [id]="'ledger-new-' + field.id" [name]="field.id" [type]="field.type" [ngModel]="own()[field.id]" (ngModelChange)="set(field.id, $event)" /></div> }
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.meeting.set(null)" /><p-button label="Add" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); gap: 1rem; } .wide { grid-column: 1 / -1; }`],
})
export class CustomerDialog {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly fields = FIELDS;
  protected readonly own = linkedSignal<string | null, Record<(typeof FIELDS)[number]['id'], string>>({ source: this.desk.meeting, computation: () => ({ name: '', person: '', email: '', street: '', town: '' }) });
  protected readonly ready = (): boolean => !!this.own().name.trim() && this.own().email.includes('@');

  protected set(field: (typeof FIELDS)[number]['id'], value: string): void {
    this.own.update((own) => ({ ...own, [field]: value }));
  }
  protected save(): void {
    const invoice = this.desk.meeting();
    if (!invoice || !this.ready()) return;
    this.books.meet({ ...this.own(), person: this.own().person.trim() || this.own().name.trim(), days: 14 }, invoice);
    // Last, since closing it empties the form.
    this.desk.meeting.set(null);
  }
}
