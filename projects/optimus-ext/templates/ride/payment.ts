import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Account } from './account';
import { Booking } from './booking';
import { LOOK } from './look';
import { digits, isCard, isExpiry } from './money';

/** How you pay: a card, your balance or cash, a new card with its checks, and promo codes. */
@Component({
  selector: 'ox-ride-payment',
  imports: [Button, Dialog, FormsModule, InputText, RadioButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="How you pay" modal dismissableMask [draggable]="false" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="booking.paying()" (visibleChange)="booking.paying.set($event)" (onHide)="adding.set(false)">
      <div class="body">
        <ul class="rows">
          @for (pay of account.pays(); track pay.id) {
            <li class="row">
              <i [class]="pay.icon" aria-hidden="true"></i>
              <label class="text" [for]="'pay-' + pay.id"><span>{{ pay.name }}</span><span class="muted">{{ pay.text }}</span></label>
              @if (pay.kind === 'balance') { <p-button size="small" severity="secondary" [text]="true" label="Add € 20" (onClick)="account.topUp(20)" /> }
              @if (pay.kind === 'card') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Remove ' + pay.name" (onClick)="account.removeCard(pay.id)" /> }
              <p-radiobutton name="pay" [inputId]="'pay-' + pay.id" [value]="pay.id" [ngModel]="account.payId()" (ngModelChange)="account.payId.set($event)" />
            </li>
          }
        </ul>
        @if (adding()) {
          <form class="fields card" (ngSubmit)="add()">
            <label for="card-number">Card number</label>
            <input pInputText id="card-number" name="number" inputmode="numeric" autocomplete="off" placeholder="1234 5678 9012 3456" [ngModel]="number()" (ngModelChange)="number.set(spaced($event))" [attr.aria-invalid]="!!wrong().number" />
            @if (wrong().number) { <span class="wrong" role="alert">{{ wrong().number }}</span> }
            <div class="two">
              <label>Until<input pInputText name="expiry" inputmode="numeric" autocomplete="off" placeholder="MM / YY" [ngModel]="expiry()" (ngModelChange)="expiry.set(slashed($event))" [attr.aria-invalid]="!!wrong().expiry" /></label>
              <label>Code<input pInputText name="cvc" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="123" [ngModel]="cvc()" (ngModelChange)="cvc.set($event)" [attr.aria-invalid]="!!wrong().cvc" /></label>
            </div>
            @if (wrong().expiry || wrong().cvc) { <span class="wrong" role="alert">{{ wrong().expiry || wrong().cvc }}</span> }
            <div class="line end"><p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="adding.set(false)" /><p-button type="submit" size="small" label="Add this card" /></div>
          </form>
        } @else {
          <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a card" (onClick)="open()" />
        }
        <form class="fields" (ngSubmit)="promo()">
          <label for="promo-code">Promo code</label>
          <div class="line"><input pInputText class="grow" pSize="small" id="promo-code" name="code" autocomplete="off" placeholder="WEEKEND20" [ngModel]="code()" (ngModelChange)="code.set($event); refused.set(null)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Use" [disabled]="!code().trim()" /></div>
          @if (refused()) { <span class="wrong" role="alert">{{ refused() }}</span> }
          @for (own of account.promos(); track own.code) { <span class="muted"><i class="pi pi-check" aria-hidden="true"></i> {{ own.code }}: {{ own.text }}</span> }
        </form>
      </div>
      <ng-template #footer><p-button label="Done" (onClick)="booking.paying.set(false)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { display: grid; gap: 1rem; }
    .row label { cursor: pointer; }
    .card { padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem; }
    .two label { display: grid; gap: 0.375rem; min-width: 0; }
    .card .end { margin-top: 0.5rem; }
    .line .grow { width: auto; }
  `],
})
export class Payment {
  protected readonly account = inject(Account);
  protected readonly booking = inject(Booking);
  protected readonly adding = signal(false);
  protected readonly number = signal('');
  protected readonly expiry = signal('');
  protected readonly cvc = signal('');
  private readonly tried = signal(false);
  protected readonly code = signal('');
  protected readonly refused = signal<string | null>(null);
  protected readonly wrong = computed(() => ({
    number: this.tried() && !isCard(this.number()) ? 'Check the number: a digit is wrong or missing.' : '',
    expiry: this.tried() && !isExpiry(this.expiry()) ? 'This card is too old, or the date is wrong.' : '',
    cvc: this.tried() && digits(this.cvc()).length < 3 ? 'The code is on the back: 3 digits.' : '',
  }));

  protected spaced(text: string): string {
    return digits(text).slice(0, 19).replace(/(.{4})(?=.)/g, '$1 ');
  }

  protected slashed(text: string): string {
    const own = digits(text).slice(0, 4);
    return own.length > 2 ? `${own.slice(0, 2)} / ${own.slice(2)}` : own;
  }

  protected open(): void {
    for (const field of [this.number, this.expiry, this.cvc]) field.set('');
    this.tried.set(false);
    this.adding.set(true);
    setTimeout(() => document.getElementById('card-number')?.focus());
  }

  protected add(): void {
    this.tried.set(true);
    if (Object.values(this.wrong()).some(Boolean)) return;
    this.account.addCard(this.number(), this.expiry());
    this.adding.set(false);
  }

  protected promo(): void {
    this.refused.set(this.account.addPromo(this.code()));
    if (!this.refused()) this.code.set('');
  }
}
