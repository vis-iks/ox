import { Component, computed, inject, input, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Book } from './book';
import { LOOK } from './look';
import type { Contact } from './model';
import { STANDINGS } from './names';

type Key = 'name' | 'role' | 'email' | 'phone' | 'company' | 'standing' | 'owner';
const FIELDS: readonly { readonly key: Key; readonly name: string }[] = [{ key: 'name', name: 'Name' }, { key: 'role', name: 'What they do' }, { key: 'email', name: 'Email' }, { key: 'phone', name: 'Phone' }, { key: 'standing', name: 'Is' }];

/** Somebody who is in the book twice: choose per field what is right. Deals and history of both stay. */
@Component({
  selector: 'ox-crm-merge',
  imports: [Button, Dialog, FormsModule, RadioButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="Make one person of them" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(38rem, calc(100vw - 2rem))' }" [visible]="visible()" (visibleChange)="visible.set($event)">
      <div class="stack">
        <p class="muted">Choose what is right. The deals and the history of both stay.</p>
        <table>
          <tbody>
            @for (field of fields; track field.key) {
              <tr role="radiogroup" [attr.aria-label]="field.name">
                <th scope="row">{{ field.name }}</th>
                @for (own of both(); track own.id) {
                  <td><label class="line"><p-radiobutton [name]="'crm-merge-' + field.key" [value]="own.id" [disabled]="!own[field.key]" [ngModel]="picked()[field.key]" (ngModelChange)="pick(field.key, $event)" /><span [class.muted]="!own[field.key]">{{ text(own, field.key) || 'Not known' }}</span></label></td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="They are two people" (onClick)="visible.set(false)" />
        <p-button label="Make one" (onClick)="merge()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `table { width: 100%; border-collapse: collapse; table-layout: fixed; } th { width: 7rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; text-align: start; } td, th { padding: 0.5rem 0.5rem 0.5rem 0; border-top: 1px solid var(--p-content-border-color); overflow-wrap: anywhere; } td label { align-items: flex-start; cursor: pointer; } @media (max-width: 40rem) { th { width: 4.5rem; } }`],
})
export class MergeDialog {
  private readonly book = inject(Book);
  readonly visible = model(false);
  readonly one = input.required<Contact>();
  readonly other = input.required<Contact>();
  protected readonly fields = FIELDS;
  protected readonly both = computed(() => [this.one(), this.other()]);
  /** The longest is usually the most complete. */
  protected readonly picked = linkedSignal<Partial<Record<Key, string>>>(() => Object.fromEntries(FIELDS.map(({ key }) => [key, (this.other()[key] ?? '').length > (this.one()[key] ?? '').length && key !== 'standing' ? this.other().id : this.one().id])));

  protected text(own: Contact, key: Key): string {
    return key === 'standing' ? STANDINGS[own.standing].name : (own[key] ?? '');
  }
  protected pick(key: Key, id: string): void {
    this.picked.update((all) => ({ ...all, [key]: id }));
  }
  protected merge(): void {
    const [one, other] = this.both();
    const fields = Object.fromEntries(FIELDS.map(({ key }) => [key, (this.picked()[key] === other.id ? other : one)[key]]));
    this.visible.set(false);
    this.book.merge(one.id, other.id, { company: one.company ?? other.company, owner: one.owner ?? other.owner, ...fields });
  }
}
