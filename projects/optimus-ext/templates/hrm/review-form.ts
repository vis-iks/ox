import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxRichTextView, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Editor } from './editor';
import { LOOK } from './look';
import { MarkInput } from './mark-input';
import type { Answers } from './model';
import { MARKS, QUESTIONS } from './names';
import { Reviews } from './reviews';

/** One side of a review: marks and answers, to fill in or to read. */
@Component({
  selector: 'ox-hrm-review-form',
  imports: [Button, Editor, MarkInput, OxRichTextView],
  template: `
    @let own = answers();
    <div class="stack">
      @for (mark of marks; track mark.id) {
        <ox-hrm-mark [name]="mark.name" [value]="own.marks[mark.id]" [disabled]="!editable()" (valueChange)="$event && rate(mark.id, $event)" />
      }
      @for (question of questions; track question.id) {
        @let asks = side() === 'self' ? question.self : question.other;
        <div class="field"><p class="small strong">{{ asks }}</p>@if (editable()) { <ox-hrm-editor [key]="key() + question.id" [label]="asks" [start]="own.texts[question.id] ?? ''" (typed)="write(question.id, $event)" /> } @else if (own.texts[question.id]) { <ox-rich-text-view [html]="own.texts[question.id]" /> } @else { <p class="muted">–</p> }</div>
      }
      @if (editable()) { <div class="line end"><span class="small muted grow">Kept while you type. {{ side() === 'self' ? 'Your lead reads it once you send it.' : 'They read it once you share it.' }}</span><p-button size="small" [label]="side() === 'self' ? 'Send' : 'Ready'" [disabled]="!ready()" (onClick)="reviews.send(person(), side())" /></div> }
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .end { justify-content: flex-end; }
  `],
})
export class ReviewForm {
  protected readonly reviews = inject(Reviews);
  readonly person = input.required<string>();
  readonly side = input.required<'self' | 'other'>();
  readonly editable = input(false);
  protected readonly marks = MARKS;
  protected readonly questions = QUESTIONS;
  protected readonly key = computed(() => `review-${this.person()}-${this.side()}-`);
  protected readonly answers = computed<Answers>(() => this.reviews.of(this.person())[this.side()]);
  protected readonly ready = computed(() => MARKS.every(({ id }) => this.answers().marks[id]) && QUESTIONS.every(({ id }) => !isRichTextEmpty(this.answers().texts[id] ?? '')));

  protected rate(id: string, value: number): void {
    this.reviews.write(this.person(), this.side(), { marks: { ...this.answers().marks, [id]: value } });
  }
  protected write(id: string, text: string): void {
    this.reviews.write(this.person(), this.side(), { texts: { ...this.answers().texts, [id]: text } });
  }
}
