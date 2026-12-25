import { Component, computed, inject, input } from '@angular/core';
import { Book } from './book';
import { Desk } from './desk';
import { NextMark, Picture, SellerFace } from './parts';
import { count, money, shortDay, today } from './words';

/** A deal on the board: whose it is, what it is worth, and whether somebody should do something about it. */
@Component({
  selector: 'ox-crm-card',
  imports: [NextMark, Picture, SellerFace],
  template: `
    @if (deal(); as own) {
      <span class="title">{{ own.title }}</span>
      @if (own.company) { <span class="company"><ox-crm-picture class="small" [ref]="$any('company/' + own.company)" /><span class="cut">{{ book.company(own.company)?.name }}</span></span> }
      <span class="foot">
        <span class="value">{{ euros(own.value) }}</span>
        @if (!end() && own.closes) { <span [class.late]="own.closes < now" [title]="own.closes < now ? 'This was expected already' : 'Expected then'">{{ day(own.closes) }}</span> }
        @if (end() && own.closed) { <span>{{ day(own.closed) }}</span> }
        @if (slow(); as days) { <span class="slow" [title]="'Longer in this stage than usual: ' + words(days, 'day')"><i class="pi pi-hourglass" aria-hidden="true"></i>{{ days }}d</span> }
        <span class="own">@if (!end()) { <ox-crm-next [deal]="own" /> }<ox-crm-seller alone size="small" [id]="own.owner" /></span>
      </span>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .title { font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
    .company { display: flex; align-items: center; gap: 0.5rem; min-width: 0; font-size: 0.875rem; }
    .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .foot { display: flex; align-items: center; gap: 0.5rem; min-width: 0; color: var(--p-text-muted-color); font-size: 0.8125rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .value { color: var(--p-text-color); font-weight: 600; }
    .late { color: var(--p-red-500); font-weight: 500; }
    .slow { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--p-orange-500); font-weight: 500; }
    .slow .pi { font-size: 0.6875rem; }
    .own { display: flex; align-items: center; gap: 0.375rem; margin-inline-start: auto; }
  `,
})
export class DealCard {
  protected readonly book = inject(Book);
  private readonly desk = inject(Desk);
  readonly id = input.required<string>();
  protected readonly euros = money;
  protected readonly day = shortDay;
  protected readonly words = count;
  protected readonly now = today();
  protected readonly deal = computed(() => this.book.deal(this.id()));
  protected readonly end = computed(() => this.desk.stage(this.deal()!.stage).end);
  protected readonly slow = computed(() => this.book.slow(this.deal()!));
}
