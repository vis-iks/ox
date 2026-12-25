import { Component, ElementRef, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Draft } from './draft';
import { factsOf } from './facts';
import { LOOK } from './look';
import type { FeedbackApi, FeedbackSetup } from './model';
import { Offers } from './offers';
import { QuestionView } from './question-view';

/** The questions of one kind. */
@Component({
  selector: 'ox-feedback-form',
  imports: [Button, Offers, QuestionView],
  template: `
    @for (question of draft.questions(); track question.id) {
      <ox-feedback-question [question]="question" [pictures]="setup().pictures" />
      @if (question.id === draft.kind()?.names && draft.kind()?.offers) { <ox-feedback-offers [api]="api()" (solved)="solved.emit()" /> }
    }
    <footer><p-button label="Next" icon="pi pi-arrow-right" iconPos="right" (onClick)="next()" /></footer>
  `,
  styles: [LOOK, `:host { gap: 1.25rem; } ox-feedback-offers { margin-top: -0.5rem; }`],
})
export class FormView {
  readonly api = input.required<FeedbackApi>();
  readonly setup = input.required<FeedbackSetup>();
  readonly page = input.required<string>();
  readonly more = input<Readonly<Record<string, string>>>({});
  readonly solved = output();
  protected readonly draft = inject(Draft);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected next(): void {
    if (this.draft.check(factsOf(this.page(), this.more(), this.draft.errors()))) return;
    // To the first question that is not answered.
    setTimeout(() => {
      const first = this.host.nativeElement.querySelector<HTMLElement>(`[id^="feedback-${this.draft.missing()[0].id}"]:is(input, textarea)`);
      first?.focus();
      first?.scrollIntoView({ block: 'center' });
    });
  }
}
