import { Component, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { LOOK } from './look';
import type { Doc, Remark } from './model';
import { RemarkEditor } from './remark-editor';
import { RemarkView } from './remark-view';
import { Talk } from './talk';

/** A remark with its answers, and where you answer. */
@Component({
  selector: 'ox-wiki-thread',
  imports: [Button, RemarkEditor, RemarkView],
  template: `
    <ox-wiki-remark [remark]="remark()" [doc]="doc()" />
    @for (own of answers(); track own.id) { <ox-wiki-remark class="answer" [remark]="own" [doc]="doc()" /> }
    @if (!remark().solved) {
      <div class="answer">
        @if (answering()) { <ox-wiki-remark-editor closable [focused]="pressed()" send="Answer" label="Your answer" [doc]="doc()" [key]="'answer-' + remark().id" (sent)="talk.say(doc(), $event, { under: remark().id }); pressed.set(false)" (left)="pressed.set(false)" /> }
        @else { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-reply" label="Answer" (onClick)="pressed.set(true)" /> }
      </div>
    }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; min-width: 0; } .answer { margin-inline-start: 2.125rem; } div.answer { margin-top: -0.375rem; } div.answer > p-button { margin-inline-start: -0.625rem; }`],
})
export class RemarkThread {
  protected readonly talk = inject(Talk);
  readonly remark = input.required<Remark>();
  readonly doc = input.required<Doc>();
  /** The field to answer in is there without asking for it. */
  readonly open = input(false, { transform: booleanAttribute });
  protected readonly pressed = signal(false);
  protected readonly answering = computed(() => this.pressed() || this.open());
  protected readonly answers = computed(() => this.talk.answers(this.remark().id));
}
