import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Books } from './books';
import { ME } from './data';
import { Desk } from './desk';
import { LOOK } from './look';
import { addDays, longDay, money } from './words';

/** The mail an invoice goes out with, written already. */
@Component({
  selector: 'ox-ledger-send',
  imports: [Button, Dialog, FormsModule, InputText, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" header="Send the invoice" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="!!standing()" (visibleChange)="$event || desk.sending.set(null)">
      @if (standing(); as own) {
        <form id="ledger-send" class="stack" (ngSubmit)="send()">
          <div class="field"><label for="ledger-to">To</label><input pInputText id="ledger-to" name="to" type="email" fluid [ngModel]="mail().to" (ngModelChange)="set({ to: $event })" /></div>
          <div class="field"><label for="ledger-subject">Subject</label><input pInputText id="ledger-subject" name="subject" fluid [ngModel]="mail().subject" (ngModelChange)="set({ subject: $event })" /></div>
          <div class="field"><label for="ledger-text">Message</label><textarea pTextarea id="ledger-text" name="text" fluid autoResize rows="7" [ngModel]="mail().text" (ngModelChange)="set({ text: $event })"></textarea></div>
          <ul class="line wrap small" aria-label="Files that go along"><li class="line file"><i class="pi pi-file-pdf muted" aria-hidden="true"></i>{{ number() }}.pdf</li>@for (file of own.invoice.files; track file.id) { <li class="line file"><i class="pi pi-file muted" aria-hidden="true"></i>{{ file.name }}</li> }</ul>
          <p class="small muted">It gets number {{ number() }}, and can't be changed after this.</p>
        </form>
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Not yet" (onClick)="desk.sending.set(null)" />
        <p-button icon="pi pi-send" [label]="'Send ' + amount()" [disabled]="!mail().to.includes('@')" (onClick)="send()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.file { padding: 0.25rem 0.625rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }`],
})
export class SendDialog {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly standing = computed(() => this.books.standing(this.desk.sending()));
  protected readonly number = this.books.nextNumber;
  protected readonly amount = computed(() => money(this.standing()?.totals.total ?? 0));
  protected readonly mail = linkedSignal(() => {
    const own = this.standing();
    if (!own?.customer) return { to: '', subject: '', text: '' };
    const { invoice, customer } = own;
    const text = invoice.credits
      ? `Hello ${customer.person.split(' ')[0]},\n\nHere is a credit note of ${this.amount()}.\n\nKind regards,\n${ME.name}`
      : `Hello ${customer.person.split(' ')[0]},\n\nHere is invoice ${this.number()}, ${this.amount()} in total${invoice.about ? `, for: ${invoice.about}` : ''}. Could you pay it before ${longDay(addDays(invoice.date, invoice.days))}?\n\nThank you,\n${ME.name}`;
    return { to: customer.email, subject: `${invoice.credits ? 'Credit note' : 'Invoice'} ${this.number()} from ${ME.name}`, text };
  });

  protected set(change: Partial<{ to: string; subject: string; text: string }>): void {
    this.mail.update((own) => ({ ...own, ...change }));
  }
  /** Your mail goes out here; the example only writes down that it did. */
  protected send(): void {
    const own = this.standing();
    if (!own || !this.mail().to.includes('@')) return;
    const { to } = this.mail();
    this.desk.sending.set(null);
    this.books.send(own.invoice.id, to === own.customer!.email ? own.customer!.person : to);
  }
}
