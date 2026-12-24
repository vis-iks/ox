import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { Booking } from './booking';
import { CONTACTS, type Parcel } from './data';
import { LOOK } from './look';

/** What you send and who gets it. */
@Component({
  selector: 'ox-ride-package',
  imports: [FormsModule, InputText, OxItemPicker, SelectButton, ToggleSwitch],
  template: `
    @let it = booking.parcel();
    <div class="fields">
      <label for="parcel-what">What do you send?</label>
      <input pInputText id="parcel-what" autocomplete="off" placeholder="Keys, a birthday cake…" [ngModel]="it.what" (ngModelChange)="patch({ what: $event })" />
      <span class="label">How big</span>
      <p-selectbutton size="small" ariaLabel="How big" [options]="sizes" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="it.size" (ngModelChange)="patch({ size: $event })" />
      <div class="line between"><label for="parcel-name">Who gets it</label><ox-item-picker label="Contacts" icon="pi pi-address-book" [searchable]="false" [items]="contacts" [selected]="[it.name]" (selectedChange)="contact($event[0])" /></div>
      <div class="two">
        <input pInputText id="parcel-name" autocomplete="off" placeholder="Name" [ngModel]="it.name" (ngModelChange)="patch({ name: $event })" />
        <input pInputText type="tel" autocomplete="off" aria-label="Phone of who gets it" placeholder="Phone" [ngModel]="it.phone" (ngModelChange)="patch({ phone: $event })" />
      </div>
      <label class="line between hand"><span>Only hand it over in person</span><p-toggleswitch [ngModel]="it.inPerson" (ngModelChange)="patch({ inPerson: $event })" /></label>
    </div>
  `,
  styles: [LOOK, `
    p-selectbutton { display: flex; }
    p-selectbutton ::ng-deep .p-togglebutton { flex: 1; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .fields .line { margin-top: 0.25rem; }
    .hand { cursor: pointer; }
  `],
})
export class PackageForm {
  protected readonly booking = inject(Booking);
  protected readonly sizes = [{ value: 'small', label: 'A bag' }, { value: 'medium', label: 'A box' }, { value: 'large', label: 'Big' }];
  protected readonly contacts: readonly PickerItem[] = CONTACTS.map(({ name, phone }) => ({ id: name, label: name, detail: phone }));

  protected patch(change: Partial<Parcel>): void {
    this.booking.parcel.update((parcel) => ({ ...parcel, ...change }));
    if (change.size) this.booking.pick(change.size === 'small' ? 'courier' : 'boot');
  }

  protected contact(name: string | undefined): void {
    const own = CONTACTS.find((contact) => contact.name === name);
    if (own) this.patch(own);
  }
}
