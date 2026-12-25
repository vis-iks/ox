import { Component, computed, inject, input } from '@angular/core';
import { Hiring } from './hiring';
import { Face } from './parts';
import { count, dayWord, daysBetween, today } from './words';

/** After how many days in the same step somebody has waited too long for an answer. */
const SLOW = 5;

/** Somebody on the hiring board: how long they have been waiting, the next talk and the marks so far. */
@Component({
  selector: 'ox-hrm-candidate-card',
  imports: [Face],
  template: `
    @if (own(); as own) {
      <span class="who"><ox-hrm-face [name]="own.name" /><span class="text"><span class="name">{{ own.name }}</span><span class="detail">{{ own.past[0]?.role ?? own.source }}</span></span></span>
      @if (own.why) { <span class="foot">{{ own.why }}</span> } @else {
        <span class="foot">
          @if (talk(); as talk) { <span class="talk"><i class="pi pi-calendar" aria-hidden="true"></i>{{ word(talk.at) }}</span> }
          @else { <span [class.slow]="days() >= slow && own.step !== 'hired'" [title]="'In this step for ' + words(days(), 'day')">{{ days() ? words(days(), 'day') : 'Today' }}</span> }
          @if (mark(); as mark) { <span class="mark" title="The average of all marks"><i class="pi pi-star" aria-hidden="true"></i>{{ mark }}</span> }
          @if (waiting()) { <span class="slow" title="Marks still to come after the talk"><i class="pi pi-pencil" aria-hidden="true"></i>{{ waiting() }}</span> }
        </span>
      }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .who { display: flex; align-items: center; gap: 0.625rem; min-width: 0; }
    .text { display: grid; min-width: 0; }
    .name { font-weight: 500; overflow-wrap: anywhere; }
    .detail { overflow: hidden; color: var(--p-text-muted-color); font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
    .foot { display: flex; align-items: center; gap: 0.75rem; min-width: 0; color: var(--p-text-muted-color); font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
    .foot span { display: inline-flex; align-items: center; gap: 0.25rem; }
    .foot i { font-size: 0.75rem; }
    .talk { color: var(--p-primary-color); font-weight: 500; }
    .mark { margin-inline-start: auto; color: var(--p-text-color); font-weight: 600; }
    .slow { color: light-dark(var(--p-orange-600), var(--p-orange-400)); font-weight: 500; }
  `,
})
export class CandidateCard {
  private readonly hiring = inject(Hiring);
  readonly id = input.required<string>();
  protected readonly slow = SLOW;
  protected readonly word = dayWord;
  protected readonly words = count;
  protected readonly own = computed(() => this.hiring.candidate(this.id()));
  protected readonly days = computed(() => Math.max(0, daysBetween(this.own()!.since.slice(0, 10), today())));
  protected readonly talk = computed(() => this.hiring.meetingsOf(this.id()).find(({ at }) => at.slice(0, 10) >= today()));
  protected readonly mark = computed(() => (this.hiring.maySee(this.id()) ? this.hiring.mark(this.hiring.scoresOf(this.id())) : null));
  protected readonly waiting = computed(() => this.hiring.waiting(this.id()).length);
}
