import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { DealList } from './deal-list';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Talk } from './model';
import { MOODS } from './names';
import { Office } from './office';
import { longDay } from './words';

const FACES = ['', '😞', '🙁', '😐', '🙂', '😄'];

/** A talk that is over: what it was about, what was said and what came of it. */
@Component({
  selector: 'ox-hrm-talk-past',
  imports: [DealList, FormsModule, OxRichTextView],
  template: `
    @let own = talk();
    <details class="box" [open]="opened()">
      <summary><span class="grow strong">{{ day(own.at) }}</span>@if (own.mood) { <span role="img" [attr.aria-label]="'Work was: ' + words[own.mood]" [title]="words[own.mood]">{{ faces[own.mood] }}</span> }<i class="pi pi-chevron-down muted" aria-hidden="true"></i></summary>
      <div class="stack">
        @if (own.points.length) { <ul class="points">@for (point of own.points; track point.id) { <li><i class="pi pi-check muted" aria-hidden="true"></i>{{ point.text }}</li> }</ul> }
        @if (own.notes) { <ox-rich-text-view [html]="own.notes" /> }
        @if (deals().length) { <div><h4 class="small muted">Agreed</h4><ox-hrm-deals [deals]="deals()" /></div> }
        @if (secret()) { <div class="secret"><h4 class="small muted"><i class="pi pi-lock" aria-hidden="true"></i>Only for you</h4><ox-rich-text-view [html]="secret()" /></div> }
        @if (!own.points.length && !own.notes && !deals().length && !secret()) { <p class="small muted">Nothing written down.</p> }
      </div>
    </details>
  `,
  styles: [LOOK, `
    :host { display: block; }
    summary { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; list-style: none; cursor: pointer; }
    summary::-webkit-details-marker { display: none; }
    summary:hover { background: var(--p-content-hover-background); }
    summary i { font-size: 0.75rem; transition: rotate var(--p-transition-duration); }
    [open] > summary i { rotate: 180deg; }
    .stack { padding: 0.25rem 1rem 1rem; }
    .points { display: grid; gap: 0.25rem; }
    .points li { display: flex; align-items: baseline; gap: 0.5rem; }
    .points i { font-size: 0.75rem; }
    h4 { display: flex; align-items: center; gap: 0.375rem; margin-bottom: 0.25rem; font-weight: 400; }
    h4 i { font-size: 0.75rem; }
    .secret { padding: 0.75rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 60%, var(--p-content-background)); }
    @media (prefers-reduced-motion: reduce) { summary i { transition: none; } }
  `],
})
export class TalkPast {
  private readonly journal = inject(Journal);
  private readonly office = inject(Office);
  readonly talk = input.required<Talk>();
  readonly opened = input(false);
  protected readonly words = MOODS;
  protected readonly faces = FACES;
  protected readonly day = longDay;
  protected readonly deals = computed(() => this.journal.dealsOf(this.talk().id));
  protected readonly secret = computed(() => this.talk().secret[this.office.viewer()] ?? '');
}
