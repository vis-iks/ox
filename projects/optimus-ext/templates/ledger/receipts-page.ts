import { Component, computed, inject } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFileDrop, OxFileTarget } from 'optimus-ext/file-drop';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { Books } from './books';
import { Desk } from './desk';
import { keepFile } from './files';
import { LOOK } from './look';
import { ReceiptForm } from './receipt-form';
import { money, shortDay } from './words';

/** What you bought. Drop the receipts here, look at each one, and book it. */
@Component({
  selector: 'ox-ledger-receipts',
  imports: [OX_PAGE_LAYOUT_IMPORTS, OX_ROW_LIST_IMPORTS, OxEmptyState, OxFileDrop, OxFileTarget, ReceiptForm, Tag],
  template: `
    <div class="all" oxFileTarget accept="image/*,application/pdf" multiple dropLabel="Drop to add your receipts" (onFiles)="add($event)">
      <ox-page-layout narrow="one" [view]="desk.place().id ? 'main' : 'side'" (viewChange)="$event === 'side' && desk.show('receipts')">
        <section oxPageSide class="list" aria-label="Receipts">
          <ox-file-drop accept="image/*,application/pdf" multiple icon="pi pi-receipt" label="Choose receipts" hint="Photos or PDFs" (onFiles)="add($event)" />
          @for (group of groups(); track group.name) {
            <h3 class="small muted">{{ group.name }}</h3>
            <ul oxRowList>
              @for (own of group.items; track own.id) {
                <li><button type="button" oxRow [name]="own.supplier || own.file.name" [meta]="day(own.date)" [selected]="own.id === open()!.id" (click)="desk.show('receipts', own.id)">
                  @if (own.booked) { <span class="number">{{ euros(own.cents ?? 0) }}</span> } @else { <p-tag severity="warn" value="To book" /> }
                </button></li>
              }
            </ul>
          }
        </section>
        <section oxPageMain aria-label="Receipt">
          @if (open(); as own) {
            <button type="button" oxPageBack aria-label="Back to the receipts"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
            <ox-ledger-receipt [receipt]="own" />
          } @else { <ox-empty-state icon="pi pi-receipt" title="No receipts yet" text="Drop a photo or a PDF anywhere on this page." /> }
        </section>
      </ox-page-layout>
    </div>
  `,
  styles: [LOOK, `
    :host, .all { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .list > ox-file-drop { margin: 0.75rem; }
    .list > h3 { margin: 0.75rem 0.875rem 0.375rem; font-weight: 500; }
  `],
})
export class ReceiptsPage {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly euros = money;
  protected readonly day = shortDay;
  protected readonly groups = computed(() => {
    const all = this.books.receipts();
    return [{ name: 'To book', items: all.filter(({ booked }) => !booked) }, { name: 'Booked', items: all.filter(({ booked }) => booked) }].filter(({ items }) => items.length);
  });
  /** The one you picked, or the first that waits. */
  protected readonly open = computed(() => this.books.receipt(this.desk.place().id) ?? this.groups()[0]?.items[0]);

  protected add(files: readonly File[]): void {
    this.books.addReceipts(files.map(keepFile));
  }
}
