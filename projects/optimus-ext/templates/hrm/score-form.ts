import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Hiring } from './hiring';
import { LOOK } from './look';
import { MarkInput } from './mark-input';
import type { Candidate, Verdict } from './model';
import { VERDICTS } from './names';
import { Office } from './office';

/** What you think of a candidate: the marks of this job, hire or not, and why. */
@Component({
  selector: 'ox-hrm-score-form',
  imports: [Button, FormsModule, MarkInput, SelectButton, Textarea],
  template: `
    <form class="stack" (ngSubmit)="save()">
      <div class="marks">@for (name of job().marks; track name) { <ox-hrm-mark [name]="name" [value]="own().marks[name]" (valueChange)="mark(name, $event)" /> }</div>
      <div class="field"><span class="small strong" id="hrm-verdict">Would you hire them?</span><p-selectbutton size="small" name="verdict" ariaLabelledBy="hrm-verdict" optionLabel="name" optionValue="id" [options]="verdicts" [ngModel]="own().verdict" (ngModelChange)="patch({ verdict: $event })" /></div>
      <div class="field"><label for="hrm-score-text">Why</label><textarea pTextarea id="hrm-score-text" name="text" rows="3" [ngModel]="own().text" (ngModelChange)="patch({ text: $event })"></textarea></div>
      <div class="line end">@if (closable()) { <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /> }<p-button size="small" type="submit" label="Save" [disabled]="!ready()" /></div>
    </form>
  `,
  styles: [LOOK, `:host { display: block; } .marks { display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: 0.5rem 2rem; } p-selectbutton { justify-self: start; } .end { justify-content: flex-end; }`],
})
export class ScoreForm {
  private readonly hiring = inject(Hiring);
  private readonly office = inject(Office);
  readonly candidate = input.required<Candidate>();
  readonly closable = input(false);
  readonly done = output<void>();
  protected readonly verdicts = Object.entries(VERDICTS).map(([id, { name }]) => ({ id, name }));
  protected readonly job = computed(() => this.hiring.job(this.candidate().job));
  /** What you said before, or nothing yet. */
  protected readonly own = linkedSignal<{ readonly marks: Readonly<Record<string, number>>; readonly verdict: Verdict | null; readonly text: string }>(() => this.hiring.scoresOf(this.candidate().id).find(({ by }) => by === this.office.viewer()) ?? { marks: {}, verdict: null, text: '' });
  protected readonly ready = computed(() => !!this.own().verdict && this.job().marks.every((name) => this.own().marks[name]));

  protected patch(patch: { readonly verdict?: Verdict; readonly text?: string }): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected mark(name: string, value: number | undefined): void {
    if (value) this.own.update((own) => ({ ...own, marks: { ...own.marks, [name]: value } }));
  }
  protected save(): void {
    const { marks, verdict, text } = this.own();
    if (!this.ready() || !verdict) return;
    this.hiring.score(this.candidate().id, { marks, verdict, text: text.trim() });
    this.done.emit();
  }
}
