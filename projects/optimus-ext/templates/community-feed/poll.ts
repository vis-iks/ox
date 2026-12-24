import { Component, computed, input, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { DAY, HOUR, type Post } from './model';

/** One choice; the results come once you voted, or when it is over. */
@Component({
  selector: 'ox-community-feed-poll',
  imports: [Button],
  template: `
    <div class="options" role="group" [attr.aria-label]="question()">
      @for (option of poll().options; track option.id) {
        @let mine = poll().mine === option.id;
        <button type="button" [attr.aria-pressed]="mine" [disabled]="over()" (click)="onVote.emit(option.id)">
          @if (results()) { <span class="bar" [style.width.%]="share(option.id)"></span> }
          <i [class]="mine ? 'pi pi-check-circle' : 'pi pi-circle'" aria-hidden="true"></i><span class="text">{{ option.text }}</span>
          @if (results()) { <strong>{{ share(option.id) }}%</strong> }
        </button>
      }
    </div>
    <footer>
      <span>{{ votes().toLocaleString('en') }} votes, {{ over() ? 'over' : left() + ' left' }}</span>
      @if (!poll().mine && !over()) { <p-button size="small" severity="secondary" [text]="true" [label]="peek() ? 'Hide the results' : 'Show the results'" (onClick)="peek.set(!peek())" /> }
    </footer>
  `,
  styles: `
    :host { display: grid; gap: 0.5rem; padding: 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); }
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
    strong { font-weight: 600; font-variant-numeric: tabular-nums; }
    footer { display: flex; align-items: center; justify-content: space-between; min-height: 2rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (prefers-reduced-motion: reduce) { .bar { transition: none; } }
  `,
})
export class PollCard {
  readonly poll = input.required<NonNullable<Post['poll']>>();
  readonly question = input('');
  readonly onVote = output<string>();
  protected readonly peek = signal(false);
  protected readonly over = computed(() => this.poll().ends <= Date.now());
  protected readonly results = computed(() => !!this.poll().mine || this.over() || this.peek());
  protected readonly votes = computed(() => this.poll().options.reduce((sum, option) => sum + option.votes, this.poll().mine ? 1 : 0));
  protected readonly left = computed(() => {
    const ms = this.poll().ends - Date.now();
    return ms > DAY ? `${Math.round(ms / DAY)} days` : `${Math.max(1, Math.round(ms / HOUR))} hours`;
  });

  protected share(id: string): number {
    const votes = (this.poll().options.find((option) => option.id === id)?.votes ?? 0) + (this.poll().mine === id ? 1 : 0);
    return this.votes() ? Math.round((votes / this.votes()) * 100) : 0;
  }
}
