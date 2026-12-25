import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS } from 'optimus-ext/app-shell';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { BankPage } from './ledger/bank-page';
import { Books } from './ledger/books';
import { BooksPage } from './ledger/books-page';
import { CustomerDialog } from './ledger/customer-dialog';
import { Desk } from './ledger/desk';
import { EntryDialog } from './ledger/entry-dialog';
import { InvoiceView } from './ledger/invoice-view';
import { InvoicesPage } from './ledger/invoices-page';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './ledger/jump';
import { PayDialog } from './ledger/pay-dialog';
import { ReceiptsPage } from './ledger/receipts-page';
import { SendDialog } from './ledger/send-dialog';
import { VatPage } from './ledger/vat-page';

/**
 * The books of a small company: invoices you type on the sheet itself, receipts you drop in, lines of the bank that
 * find what they are for, and the bookings, results and VAT return that follow from them. This file only puts the
 * pages together. What they show and change is in the stores (`desk` and `books`): put your API there, and `Desk.place` in your router.
 */
@Component({
  selector: 'ox-ledger-page',
  imports: [BankPage, BooksPage, Button, CustomerDialog, EntryDialog, InvoiceView, InvoicesPage, JumpPalette, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxPagerStepper, OxShortcuts, OxSnackbar, PayDialog, ReceiptsPage, SendDialog, VatPage],
  providers: [Books, Desk],
  template: `
    @let place = desk.place();
    <ox-app-shell content="bleed">
      <ox-nav-rail oxAppShellNav label="Studio Linden">
        <a oxNavRailBrand href="#/invoices" (click)="$event.preventDefault(); desk.show('invoices')"><i class="pi pi-calculator" aria-hidden="true"></i><span class="ox-nav-rail-hide">Studio Linden</span></a>
        @for (page of pages; track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [badge]="counts()[page.id] || null" [active]="place.page === page.id" (click)="$event.preventDefault(); desk.show(page.id)"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>
          @if (invoice(); as own) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" ariaLabel="Back to the invoices" title="Back to the invoices" (onClick)="desk.show('invoices')" /><h1>{{ own.invoice.number ?? 'New invoice' }}</h1> }
          @else { <i [class]="page().icon" aria-hidden="true"></i><h1>{{ page().name }}</h1> }
        </div>
        <div oxAppBarActions>
          @if (invoice()) { <ox-pager-stepper label="invoice" [index]="at()" [total]="books.standings().length" (onChange)="desk.show('invoices', books.standings()[$event].invoice.id)" /> }
          @else if (place.page === 'invoices') { <p-button size="small" icon="pi pi-plus" label="New invoice" (onClick)="books.add()" /> }
        </div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="desk.searching.set(true)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
      </ox-app-bar>
      <div #main class="page" tabindex="-1" [class.full]="place.page === 'receipts' || place.page === 'books'">
        @switch (place.page) {
          @case ('invoices') { @if (invoice(); as own) { <ox-ledger-invoice [id]="own.invoice.id" /> } @else { <ox-ledger-invoices /> } }
          @case ('receipts') { <ox-ledger-receipts /> }
          @case ('bank') { <ox-ledger-bank /> }
          @case ('books') { <ox-ledger-books /> }
          @case ('vat') { <ox-ledger-vat /> }
        }
      </div>
    </ox-app-shell>
    <ox-ledger-send />
    <ox-ledger-pay />
    <ox-ledger-customer />
    <ox-ledger-booking />
    <ox-ledger-jump />
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    .page { container-type: inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 1.25rem 1.5rem; overflow: auto; outline: none; }
    /* These have a column of their own at the side, each part with its own scroll. */
    .page.full { padding: 0; overflow: hidden; }
    @media (max-width: 40rem) { .page { padding: 1rem; } .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class LedgerPage {
  protected readonly desk = inject(Desk);
  protected readonly books = inject(Books);
  protected readonly pages = PAGES;
  protected readonly shortcuts = SHORTCUTS;
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.desk.place().page)!);
  protected readonly invoice = computed(() => (this.desk.place().page === 'invoices' ? this.books.standing(this.desk.place().id) : undefined));
  protected readonly at = computed(() => this.books.standings().findIndex(({ invoice }) => invoice.id === this.desk.place().id));
  /** What waits for you on each page. */
  protected readonly counts = computed<Partial<Record<string, number>>>(() => ({ receipts: this.books.waiting(), bank: this.books.unmatched().length }));
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  constructor() {
    // Another page or invoice starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { page, id } = this.desk.place();
      const now = page === 'invoices' ? `${page}/${id ?? ''}` : page;
      const main = this.main()?.nativeElement;
      if (before && now !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = now;
    });
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.desk.searching.set(true);
      return;
    }
    if (!isForPage(event)) return;
    const key = event.key.toLowerCase();
    const to = Date.now() - this.going() < 1500 ? PAGES.find((own) => own.key === key) : undefined;
    this.going.set(key === 'g' ? Date.now() : 0);
    if (to) this.desk.show(to.id);
    else if (key === 'n') this.books.add();
    else if (key === '/') {
      this.desk.show('invoices');
      setTimeout(() => document.querySelector<HTMLElement>('ox-ledger-page [data-find]')?.focus());
    } else if (key === 'escape' && this.invoice()) this.desk.show('invoices');
    else return;
    event.preventDefault();
  }
}
