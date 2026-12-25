import { Component, computed, input } from '@angular/core';
import { LOOK } from './look';
import type { Receipt } from './model';
import { vatWithin } from './sums';
import { longDay, money, weight } from './words';

/** The receipt itself: the photo, a link to a PDF, or, for the examples, a slip drawn from what is known. */
@Component({
  selector: 'ox-ledger-paper',
  template: `
    @let own = receipt();
    @if (own.file.href && own.file.type.startsWith('image/')) { <a target="_blank" [href]="own.file.href" title="Open the photo"><img [src]="own.file.href" [alt]="'Photo of the receipt, ' + own.file.name" /></a> }
    @else if (own.file.href) { <a class="pdf" target="_blank" [href]="own.file.href"><i class="pi pi-file-pdf" aria-hidden="true"></i><span class="strong">{{ own.file.name }}</span><span class="small muted">Open it</span></a> }
    @else {
      <div class="slip" role="img" [attr.aria-label]="'The receipt of ' + own.supplier"><div class="torn">
        <p class="strong name">{{ own.supplier }}</p>
        <p>{{ day(own.date) }}</p>
        <hr />
        <p class="line"><span class="grow">Amount</span><span>{{ euros((own.cents ?? 0) - vat()) }}</span></p>
        <p class="line"><span class="grow">VAT {{ own.vat }}%</span><span>{{ euros(vat()) }}</span></p>
        <hr />
        <p class="line strong total"><span class="grow">Total</span><span>{{ euros(own.cents ?? 0) }}</span></p>
        <svg class="bars" viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true">@for (bar of bars(); track bar.x) { <rect y="0" height="24" [attr.x]="bar.x" [attr.width]="bar.width" /> }</svg>
      </div></div>
    }
    <p class="small muted cut">{{ own.file.name }}, {{ size(own.file.size) }}</p>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; justify-items: center; }
    a { display: block; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    a:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    img { display: block; max-width: 100%; max-height: 32rem; border-radius: var(--p-content-border-radius); }
    .pdf { display: grid; justify-items: center; gap: 0.375rem; box-sizing: border-box; width: 100%; padding: 3rem 1rem; border: 1px solid var(--p-content-border-color); overflow-wrap: anywhere; text-align: center; }
    .pdf:hover { background: var(--p-content-hover-background); }
    .pdf i { margin-bottom: 0.25rem; color: var(--p-text-muted-color); font-size: 2rem; }
    /* Paper stays paper in the dark. */
    .slip { width: min(16rem, 100%); filter: drop-shadow(0 0 1px rgb(0 0 0 / 30%)) drop-shadow(0 4px 10px rgb(0 0 0 / 12%)); }
    .torn { padding: 1.75rem 1.25rem 2.25rem; background: #fdfdfb; color: #27272a; font: 0.8125rem/1.7 ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace; mask: conic-gradient(from -45deg at bottom, transparent, #000 1deg 89deg, transparent 90deg) 50% / 0.75rem 100%; }
    .name { font-size: 0.9375rem; text-align: center; }
    .name + p { text-align: center; }
    hr { margin: 0.75rem 0; border: 0; border-top: 1px dashed #a1a1aa; }
    .total { font-size: 0.9375rem; }
    .bars { display: block; width: 100%; height: 2.25rem; margin-top: 1.25rem; fill: currentColor; }
  `],
})
export class ReceiptPaper {
  readonly receipt = input.required<Receipt>();
  protected readonly vat = computed(() => vatWithin(this.receipt().cents ?? 0, this.receipt().vat));
  /** A made-up bar code that stays the same for the same receipt. */
  protected readonly bars = computed(() => {
    let seed = [...this.receipt().id].reduce((all, letter) => (all * 31 + letter.charCodeAt(0)) >>> 0, 7);
    const all: { x: number; width: number }[] = [];
    for (let x = 0; x < 119; ) {
      seed = (seed * 1_103_515_245 + 12_345) >>> 0;
      const width = 1 + ((seed >>> 16) % 3) * 0.75;
      all.push({ x, width });
      x += width + 1 + ((seed >>> 20) % 2);
    }
    return all;
  });
  protected readonly day = longDay;
  protected readonly euros = money;
  protected readonly size = weight;
}
