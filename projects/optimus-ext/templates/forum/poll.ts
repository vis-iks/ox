import { Component, computed, input, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { Poll } from './model';
import { ME } from './people';

/** A question with a vote: the options, and once you voted how everybody did. */
@Component({
  selector: 'ox-forum-poll',
  imports: [Button],
  template: `
    <strong>{{ poll().question }}</strong>
    <div class="options" role="group" [attr.aria-label]="poll().question">
      @for (option of poll().options; track option.id) {
        @let mine = option.voters.includes(me);
        <button type="button" [attr.aria-pressed]="mine" [disabled]="poll().closed" (click)="onVote.emit(option.id)">
          @if (results()) { <span class="bar" [style.width.%]="share(option.voters.length)"></span> }
          <i [class]="mine ? 'pi pi-check-circle' : 'pi pi-circle'" aria-hidden="true"></i>
          <span class="text">{{ option.text }}</span>
          @if (results()) { <span class="share">{{ share(option.voters.length) }}%</span> }
        </button>
      }
    </div>
    <footer>
      <span>{{ people() }} {{ people() === 1 ? 'person' : 'people' }} voted{{ poll().multiple ? ', pick as many as you like' : '' }}{{ poll().closed ? '. The vote is closed.' : '' }}</span>
      @if (!voted() && !poll().closed) {
        <p-button size="small" severity="secondary" [text]="true" [label]="peek() ? 'Hide the results' : 'Show the results'" (onClick)="peek.set(!peek())" />
      }
      @if (canClose()) {
        <p-button size="small" severity="secondary" [text]="true" [label]="poll().closed ? 'Open the vote again' : 'Close the vote'" (onClick)="onClose.emit()" />
      }
    </footer>
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; max-width: 32rem; margin-top: 1rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .options { display: grid; gap: 0.5rem; }
    .options button { position: relative; display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; overflow: hidden; cursor: pointer; }
    .options button:hover:not(:disabled) { border-color: var(--p-form-field-hover-border-color); }
    .options button[aria-pressed='true'] { border-color: var(--p-primary-color); }
    .options button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .options button:disabled { cursor: default; }
    .options button > :not(.bar) { position: relative; }
    .bar { position: absolute; inset-block: 0; inset-inline-start: 0; background: var(--p-content-hover-background); transition: width 0.3s; }
    [aria-pressed='true'] .bar { background: color-mix(in srgb, var(--p-primary-color), transparent 84%); }
    [aria-pressed='true'] i { color: var(--p-primary-color); }
    .text { flex: 1; overflow-wrap: anywhere; }
    .share { font-variant-numeric: tabular-nums; font-weight: 600; }
    footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.25rem; min-height: 2rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (prefers-reduced-motion: reduce) { .bar { transition: none; } }
  `,
})
export class PollCard {
  protected readonly me = ME;
  readonly poll = input.required<Poll>();
  readonly canClose = input(false);
  readonly onVote = output<string>();
  readonly onClose = output<void>();
  protected readonly peek = signal(false);
  protected readonly voted = computed(() => this.poll().options.some((option) => option.voters.includes(ME)));
  protected readonly results = computed(() => this.voted() || this.peek() || !!this.poll().closed);
  protected readonly people = computed(() => new Set(this.poll().options.flatMap((option) => option.voters)).size);

  /** Of the people who voted, so with more than one choice they add up to more than a hundred. */
  protected share(votes: number): number {
    return this.people() ? Math.round((votes / this.people()) * 100) : 0;
  }
}
