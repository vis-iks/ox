import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Draft } from './draft';
import { LOOK } from './look';
import type { Question } from './model';
import { PicturesField } from './pictures-field';
import { StepsField } from './steps-field';

/** One question, drawn as its type asks. A type of your own gets its `@case` here. */
@Component({
  selector: 'ox-feedback-question',
  imports: [Button, Checkbox, FormsModule, InputText, PicturesField, RadioButton, StepsField, Textarea],
  template: `
    @let own = question();
    @let id = 'feedback-' + own.id;
    @switch (own.type) {
      @case ('line') {
        <div class="field"><label [for]="id">{{ own.label }}</label><input pInputText [id]="id" type="text" [placeholder]="own.placeholder ?? ''" [ngModel]="text()" (ngModelChange)="draft.put(own.id, $event)" [attr.aria-required]="own.needed" [invalid]="wrong()" /></div>
      }
      @case ('text') {
        <div class="field"><label [for]="id">{{ own.label }}</label><textarea pTextarea [autoResize]="true" rows="3" [id]="id" [placeholder]="own.placeholder ?? ''" [ngModel]="text()" (ngModelChange)="draft.put(own.id, $event)" [attr.aria-required]="own.needed" [attr.aria-describedby]="wrong() ? id + '-wrong' : null" [invalid]="wrong()"></textarea></div>
      }
      @case ('choice') {
        <div class="field" role="radiogroup" [attr.aria-labelledby]="id" [attr.aria-required]="own.needed">
          <span class="label" [id]="id">{{ own.label }}</span>
          <div class="choices">
            @for (choice of own.choices; track choice.id) { <label class="line choice"><p-radiobutton [name]="id" [inputId]="id + choice.id" [value]="choice.id" [ngModel]="draft.answers()[own.id]" (ngModelChange)="draft.put(own.id, $event)" />{{ choice.name }}</label> }
          </div>
        </div>
      }
      @case ('steps') { <div class="field" role="group" [attr.aria-labelledby]="id"><span class="label" [id]="id">{{ own.label }}</span><ox-feedback-steps [steps]="list()" (stepsChange)="draft.put(own.id, $event)" /></div> }
      @case ('part') {
        <div class="field" role="group" [attr.aria-labelledby]="id">
          <span class="label" [id]="id">{{ own.label }}</span>
          @if (draft.part(); as part) {
            <div class="line part"><i class="pi pi-bullseye" aria-hidden="true"></i><span class="grow cut">{{ part.name }}</span><p-button size="small" severity="secondary" [text]="true" label="Another" ariaLabel="Point at another part" (onClick)="draft.pointing.set(true)" /><p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Take the part away" title="Take away" (onClick)="draft.part.set(null)" /></div>
          } @else { <div><p-button size="small" severity="secondary" icon="pi pi-bullseye" label="Point at it" (onClick)="draft.pointing.set(true)" /></div> }
        </div>
      }
      @case ('pictures') { <div class="field" role="group" [attr.aria-labelledby]="id"><span class="label" [id]="id">{{ own.label }}</span><ox-feedback-pictures [page]="pictures()" /></div> }
      @case ('yes') { <label class="line yes"><p-checkbox [binary]="true" [inputId]="id" [ngModel]="!!draft.answers()[own.id]" (ngModelChange)="draft.put(own.id, $event)" /><span>{{ own.label }}@if (own.text) { <span class="muted small more">{{ own.text }}</span> }</span></label> }
    }
    @if (wrong()) { <p class="bad" [id]="id + '-wrong'">{{ own.type === 'choice' ? 'Choose one' : 'Fill this in' }}</p> }
  `,
  styles: [LOOK, `
    :host { gap: 0.375rem; }
    .choices { display: grid; gap: 0.5rem; padding-block: 0.125rem; }
    .choice, .yes { width: fit-content; cursor: pointer; }
    .yes { align-items: flex-start; gap: 0.625rem; }
    .more { display: block; }
    .part { padding: 0.25rem 0.25rem 0.25rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .part i { color: var(--p-primary-color); }
  `],
})
export class QuestionView {
  readonly question = input.required<Question>();
  /** Whether a picture of the page can be made. */
  readonly pictures = input(true);
  protected readonly draft = inject(Draft);
  protected readonly text = computed(() => String(this.draft.answers()[this.question().id] ?? ''));
  protected readonly list = computed(() => (this.draft.answers()[this.question().id] as readonly string[] | undefined) ?? []);
  protected readonly wrong = computed(() => this.draft.tried() && this.draft.missing().some(({ id }) => id === this.question().id));
}
