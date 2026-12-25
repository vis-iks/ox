import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Books, type Standing } from './books';
import { Desk } from './desk';
import { EntryView } from './entry-view';
import { keepFile } from './files';
import { LOOK } from './look';
import type { KeptFile } from './model';
import { money, weight } from './words';

/** What an invoice does beside being an invoice: what is paid, how it is booked, what goes along, and what happened to it. */
@Component({
  selector: 'ox-ledger-invoice-side',
  imports: [Button, EntryView, OxFileDrop, OxTimeAgo, ProgressBar],
  template: `
    @let own = standing();
    @if (own.paid && own.open > 0) {
      <section class="box pad stack paid" aria-label="Paid so far"><div class="line"><span class="grow">{{ euros(own.paid) }} paid</span><span class="muted number">of {{ euros(own.totals.total) }}</span></div><p-progressbar aria-label="Paid so far" [showValue]="false" [value]="share()" /></section>
    }
    <section class="box" aria-labelledby="ledger-booked">
      <header><h3 id="ledger-booked" class="grow">{{ own.status === 'draft' ? 'How it will be booked' : 'How it is booked' }}</h3></header>
      <div class="pad stack" [class.draft]="own.status === 'draft'">@for (entry of entries(); track entry.id) { <ox-ledger-entry [entry]="entry" /> }</div>
    </section>
    <section class="box" aria-labelledby="ledger-files">
      <header><h3 id="ledger-files" class="grow">Goes along</h3></header>
      <div class="pad stack tight">
        @if (own.invoice.files.length) {
          <ul>
            @for (file of own.invoice.files; track file.id) {
              <li class="line"><i class="pi pi-file muted" aria-hidden="true"></i><a class="link cut grow" target="_blank" [href]="file.href">{{ file.name }}</a><span class="small muted number">{{ size(file.size) }}</span>
                @if (own.status === 'draft') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + file.name + ' away'" (onClick)="take(file)" /> }</li>
            }
          </ul>
        }
        @if (own.status === 'draft') { <ox-file-drop size="small" multiple label="Choose files" [maxSize]="10_000_000" (onFiles)="add($event)" /> }
        @else if (!own.invoice.files.length) { <p class="small muted">Only the invoice went out.</p> }
      </div>
    </section>
    @if (own.invoice.log.length || own.invoice.credits) {
      <section class="box" aria-labelledby="ledger-log">
        <header><h3 id="ledger-log" class="grow">What happened</h3></header>
        <ul class="pad log">
          @for (one of log(); track one.at) { <li class="line"><span class="grow">{{ one.text }}</span><ox-time-ago class="small muted number" [at]="one.at" /></li> }
          @if (own.invoice.credits; as id) { <li><button type="button" class="link" (click)="desk.show('invoices', id)">Takes back {{ books.standing(id)?.invoice?.number }}</button></li> }
        </ul>
      </section>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; }
    .pad { padding: 0.875rem 1rem; }
    .stack { gap: 1.25rem; }
    .paid, .tight { gap: 0.625rem; }
    p-progressbar { --p-progressbar-height: 0.375rem; }
    .draft { opacity: 0.8; }
    .tight li { min-height: 2.25rem; }
    .log li + li { margin-top: 0.5rem; }
  `],
})
export class InvoiceSide {
  protected readonly books = inject(Books);
  protected readonly desk = inject(Desk);
  readonly standing = input.required<Standing>();
  protected readonly entries = computed(() => this.books.entriesOf(this.standing()));
  protected readonly share = computed(() => Math.round((this.standing().paid / this.standing().totals.total) * 100));
  protected readonly log = computed(() => [...this.standing().invoice.log].reverse());
  protected readonly euros = money;
  protected readonly size = weight;

  protected add(files: readonly File[]): void {
    this.books.addFiles(this.standing().invoice.id, files.map(keepFile));
  }
  protected take(file: KeptFile): void {
    this.books.change(this.standing().invoice.id, { files: this.standing().invoice.files.filter((own) => own !== file) });
  }
}
