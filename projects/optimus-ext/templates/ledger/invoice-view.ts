import { Component, ElementRef, computed, inject, input, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Books } from './books';
import { Desk } from './desk';
import { InvoiceSide } from './invoice-side';
import { LOOK } from './look';
import { printPart } from './print';
import { Sheet } from './sheet';
import { StatusTag } from './status-tag';
import { dueWord, money } from './words';

/** One invoice: the sheet, and beside it what it does to the books. */
@Component({
  selector: 'ox-ledger-invoice',
  imports: [Button, FormsModule, InvoiceSide, Menu, Message, SelectButton, Sheet, StatusTag],
  template: `
    @let own = standing();
    <div class="line wrap acts">
      <ox-ledger-status [status]="own.status" />
      @if (own.open > 0) { <span class="muted number"><span class="open">{{ euros(own.open) }}</span> to come in, <span [class.bad]="own.status === 'late'">{{ dueWord(own.due).toLowerCase() }}</span></span> }
      @if (own.status === 'draft') { <p-selectbutton size="small" ariaLabel="How to see it" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="$any(ways)" [ngModel]="way()" (ngModelChange)="way.set($event)" /> }
      <span class="line buttons">
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-ellipsis-h" ariaLabel="More" title="More" (onClick)="more.toggle($event)" />
        <p-menu #more appendTo="body" [popup]="true" [model]="$any(items())" />
        @if (own.status === 'draft') { <p-button size="small" icon="pi pi-send" label="Send" (onClick)="send()" /> }
        @else {
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-print" label="Print" (onClick)="print()" />
          @if (own.status === 'late') { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-bell" label="Remind" (onClick)="books.remind(own.invoice.id)" /> }
          @if (own.open > 0) { <p-button size="small" icon="pi pi-check" label="It is paid" (onClick)="desk.paying.set(own.invoice.id)" /> }
        }
      </span>
    </div>
    @if (tried() && missing().length) { <p-message severity="error" role="alert"><ul>@for (one of missing(); track one) { <li>{{ one }}</li> }</ul></p-message> }
    <div class="parts">
      <ox-ledger-sheet [standing]="own" [writing]="writing()" [tried]="tried()" />
      <ox-ledger-invoice-side [standing]="own" />
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; padding-bottom: 2rem; }
    .acts { gap: 0.625rem 1rem; }
    .open { color: var(--p-text-color); font-weight: 600; }
    .buttons { margin-inline-start: auto; }
    .parts { display: grid; grid-template-columns: minmax(0, 52rem) minmax(17rem, 22rem); justify-content: center; align-items: start; gap: 1.5rem; }
    @container (max-width: 32rem) { .acts > p-selectbutton { order: 1; } }
    @container (max-width: 60rem) { .parts { grid-template-columns: minmax(0, 52rem); } }
  `],
})
export class InvoiceView {
  protected readonly books = inject(Books);
  protected readonly desk = inject(Desk);
  readonly id = input.required<string>();
  protected readonly standing = computed(() => this.books.standing(this.id())!);
  protected readonly ways = [{ value: 'write', label: 'Write' }, { value: 'look', label: 'As they see it' }];
  protected readonly way = linkedSignal<string, 'write' | 'look'>({ source: this.id, computation: () => 'write' });
  protected readonly writing = computed(() => this.standing().status === 'draft' && this.way() === 'write');
  /** Somebody pressed Send: from then on it says what is missing. */
  protected readonly tried = linkedSignal<string, boolean>({ source: this.id, computation: () => false });
  protected readonly missing = computed(() => this.books.missing(this.standing()));
  protected readonly euros = money;
  protected readonly dueWord = dueWord;
  private readonly sheet = viewChild.required(Sheet, { read: ElementRef });
  protected readonly items = computed(() => {
    const { invoice, status } = this.standing();
    const copy = { label: 'Make a copy', icon: 'pi pi-copy', command: () => this.books.copy(invoice.id) };
    if (status === 'draft') return [copy, { label: 'Delete the draft', icon: 'pi pi-trash', command: () => this.books.remove(invoice.id) }];
    return [copy, ...(invoice.credits ? [] : [{ label: 'Take it back', icon: 'pi pi-undo', command: () => this.books.credit(invoice.id) }])];
  });

  send(): void {
    this.tried.set(true);
    if (this.missing().length) this.way.set('write');
    else this.desk.sending.set(this.id());
  }
  protected print(): void {
    printPart(this.sheet().nativeElement, `Invoice ${this.standing().invoice.number}`);
  }
}
