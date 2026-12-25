import { Component, computed, inject, input } from '@angular/core';
import { Book } from './book';
import { Desk } from './desk';
import type { Deal } from './model';
import { Options } from './options';
import { count, daysBetween, today } from './words';

/** The steps of a deal: how far it is, and a press takes it to another one. */
@Component({
  selector: 'ox-crm-stages',
  template: `
    <ol>
      @for (stage of desk.openStages(); track stage.id; let at = $index) {
        <li [class.past]="at < reached() || ended() === 'won'" [class.now]="at === reached() && !ended()" [class.lost]="ended() === 'lost' && at <= reached()">
          <button type="button" [attr.aria-current]="at === reached() && !ended() ? 'step' : null" [title]="stage.chance + '% of the deals here are won'" (click)="options.set([ref()], 'stage', stage.id)"><span class="name">{{ stage.name }}</span>@if (at === reached() && !ended()) { <span class="days" [class.slow]="slow()">{{ days() }}</span> }</button>
        </li>
      }
    </ol>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    ol { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 0.375rem; margin: 0; padding: 0; list-style: none; }
    button { display: grid; align-content: start; gap: 0.125rem; width: 100%; height: 100%; padding: 0.5rem 0.25rem 0.25rem; border: 0; border-top: 0.25rem solid var(--p-content-border-color); border-radius: var(--p-border-radius-xs); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; text-align: start; cursor: pointer; transition: background var(--p-transition-duration); }
    button:hover { background: var(--p-content-hover-background); color: var(--p-content-hover-color); }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: var(--p-focus-ring-offset); box-shadow: var(--p-focus-ring-shadow); }
    .past button, .now button { border-top-color: var(--p-primary-color); }
    .now button { color: var(--p-text-color); font-weight: 600; }
    .lost button { border-top-color: var(--p-red-400); }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .days { color: var(--p-text-muted-color); font-size: 0.8125rem; font-weight: 400; }
    .days.slow { color: var(--p-orange-500); }
    @container (max-width: 34rem) { li:not(.now) .name { visibility: hidden; } li.now .name { overflow: visible; } }
  `,
})
export class StageBar {
  protected readonly desk = inject(Desk);
  protected readonly options = inject(Options);
  private readonly book = inject(Book);
  readonly deal = input.required<Deal>();
  protected readonly ref = computed(() => `deal/${this.deal().id}` as const);
  protected readonly ended = computed(() => this.desk.stage(this.deal().stage).end);
  protected readonly reached = computed(() => this.desk.openStages().findIndex(({ id }) => id === (this.ended() ? this.deal().reached : this.deal().stage)));
  protected readonly slow = computed(() => this.book.slow(this.deal()) > 0);
  protected readonly days = computed(() => count(Math.max(0, daysBetween(this.deal().since, today())), 'day'));
}
