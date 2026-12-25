import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { ACCOUNTS, accountName } from './accounts';
import { Books } from './books';
import { Desk } from './desk';
import type { Page } from './model';
import { money } from './words';

export const PAGES: readonly { readonly id: Page; readonly name: string; readonly icon: string; readonly key: string }[] = [
  { id: 'invoices', name: 'Invoices', icon: 'pi pi-file', key: 'i' },
  { id: 'receipts', name: 'Receipts', icon: 'pi pi-receipt', key: 'r' },
  { id: 'bank', name: 'Bank', icon: 'pi pi-building-columns', key: 'b' },
  { id: 'books', name: 'Books', icon: 'pi pi-book', key: 'o' },
  { id: 'vat', name: 'VAT', icon: 'pi pi-percentage', key: 'v' },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['N'], label: 'New invoice' },
  { group: 'Everywhere', keys: ['/'], label: 'Search the invoices' },
  ...PAGES.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'On an invoice', keys: ['Enter'], label: 'In a price: on to the next line' },
  { group: 'On an invoice', keys: ['Alt', '↑'], label: 'Move a line' },
  { group: 'On an invoice', keys: ['Esc'], label: 'Back to the list' },
];

/** The search over everything. */
@Component({
  selector: 'ox-ledger-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="desk.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.searching()) return [];
    return [
      { id: 'do', label: 'Do', items: [{ id: 'new:', label: 'New invoice', icon: 'pi pi-plus' }, { id: 'book:', label: 'Book something yourself', icon: 'pi pi-plus' }] },
      { id: 'pages', label: 'Go to', items: PAGES.map(({ id, name, icon }) => ({ id: `${id}:`, label: name, icon })) },
      { id: 'invoices', label: 'Invoices', items: this.books.standings().map(({ invoice, customer, totals }) => ({ id: `invoices:${invoice.id}`, label: `${invoice.number ?? 'Draft'} ${customer?.name ?? ''}`, detail: [invoice.about, money(totals.total)].filter(Boolean).join(', '), icon: 'pi pi-file' })) },
      { id: 'receipts', label: 'Receipts', items: this.books.receipts().map(({ id, supplier, file, cents }) => ({ id: `receipts:${id}`, label: supplier || file.name, detail: money(cents ?? 0), icon: 'pi pi-receipt' })) },
      { id: 'accounts', label: 'Accounts', items: ACCOUNTS.map(({ id }) => ({ id: `books:${id}`, label: accountName(id), icon: 'pi pi-book' })) },
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    if (way === 'new') this.books.add();
    else if (way === 'book') this.desk.booking.set(true);
    else this.desk.show(way as Page, value || undefined);
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !document.querySelector('.p-dialog-mask, .p-menu-overlay') && !isTypingTarget(event.target);
}
