import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Draft } from './draft';
import { LOOK } from './look';
import type { FeedbackApi } from './model';
import { count } from './words';

/** While somebody types: ideas of others that look like theirs, to vote for, or answers from the help. Then nothing has to be sent. */
@Component({
  selector: 'ox-feedback-offers',
  imports: [Button],
  template: `
    @if (ideas().length) {
      <section aria-label="Ideas like yours">
        <h3>Is it one of these?</h3>
        <ul>
          @for (idea of ideas(); track idea.id) {
            <li class="line">
              <span class="grow"><span class="name">{{ idea.title }}</span><span class="muted small">{{ count(idea.votes, 'vote') }}, {{ idea.state.toLowerCase() }}</span></span>
              <p-button size="small" [severity]="idea.voted ? 'primary' : 'secondary'" [outlined]="!idea.voted" [icon]="idea.voted ? 'pi pi-check' : 'pi pi-arrow-up'" [label]="idea.voted ? 'Voted' : 'Vote'" [ariaLabel]="(idea.voted ? 'Take back your vote for ' : 'Vote for ') + idea.title" [ariaPressed]="idea.voted" (onClick)="api().vote(idea.id)" />
            </li>
          }
        </ul>
        @if (voted()) { <div class="line"><span class="grow small muted">Your vote counts. You need not send it again.</span><p-button size="small" label="That was it" (onClick)="solved.emit()" /></div> }
      </section>
    }
    @if (help().length) {
      <section aria-label="Answers from the help">
        <h3>Does this answer it?</h3>
        <ul>
          @for (own of help(); track own.id) {
            <li>
              <button type="button" class="line ask" [attr.aria-expanded]="open() === own.id" (click)="open.set(open() === own.id ? null : own.id)"><i [class]="open() === own.id ? 'pi pi-angle-down' : 'pi pi-angle-right'" aria-hidden="true"></i><span class="grow">{{ own.title }}</span></button>
              @if (open() === own.id) { <div class="answer"><p>{{ own.text }}</p><p-button size="small" severity="secondary" label="Yes, thank you" (onClick)="solved.emit()" /></div> }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: [LOOK, `
    :host:empty { display: none; }
    section { display: grid; gap: 0.5rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    h3 { font-size: 0.875rem; }
    ul { display: grid; gap: 0.625rem; }
    .name { display: block; }
    .ask { width: 100%; padding: 0.125rem 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .ask:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .answer { display: grid; justify-items: start; gap: 0.625rem; padding: 0.25rem 0 0.25rem 1.5rem; }
  `],
})
export class Offers {
  readonly api = input.required<FeedbackApi>();
  /** Nothing has to be sent any more. */
  readonly solved = output();
  protected readonly draft = inject(Draft);
  protected readonly open = signal<string | null>(null);
  protected readonly count = count;
  private readonly words = computed(() => {
    const kind = this.draft.kind();
    const text = kind ? String(this.draft.answers()[kind.names] ?? '').trim() : '';
    return text.length > 3 ? text : '';
  });
  protected readonly ideas = computed(() => (this.draft.kind()?.offers === 'ideas' && this.words() ? this.api().ideas(this.words()).slice(0, 3) : []));
  protected readonly help = computed(() => (this.draft.kind()?.offers === 'help' && this.words() ? this.api().help(this.words()).slice(0, 3) : []));
  protected readonly voted = computed(() => this.ideas().some(({ voted }) => voted));
}
