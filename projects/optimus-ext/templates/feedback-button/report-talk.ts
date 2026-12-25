import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { LOOK } from './look';
import type { Received } from './model';
import { Reports, personOf } from './reports';
import { since } from './widget/words';

/** The talk with whoever sent it, and the notes that stay in the team. */
@Component({
  selector: 'ox-feedback-talk',
  imports: [Button, FormsModule, OxMessageBubble, SelectButton, Textarea],
  template: `
    <h3>Talk</h3>
    <div class="talk" role="log" aria-label="Talk">
      @for (said of own().talk; track said.id) {
        @let team = person(said.by).team;
        <ox-message-bubble [class.inside]="said.inside" [mine]="team" [variant]="said.inside ? 'outlined' : 'filled'" [author]="team ? '' : person(said.by).name" [text]="said.text" [meta]="(team ? person(said.by).name + ', ' : '') + (said.inside ? 'a note, ' : '') + since(said.at)" />
      } @empty { <p class="muted small">Nobody answered yet.</p> }
    </div>
    <form (submit)="$event.preventDefault(); send()">
      <p-selectbutton size="small" ariaLabel="Who reads it" [allowEmpty]="false" [options]="ways()" optionLabel="name" optionValue="id" [ngModelOptions]="{ standalone: true }" [ngModel]="inside()" (ngModelChange)="inside.set($event)" />
      <div class="write"><textarea pTextarea [autoResize]="true" rows="2" [attr.aria-label]="inside() ? 'Note for the team' : 'Answer'" [placeholder]="inside() ? 'Only the team reads this' : 'Write an answer'" [ngModelOptions]="{ standalone: true }" [ngModel]="text()" (ngModelChange)="text.set($event)" (keydown.control.enter)="send()" (keydown.meta.enter)="send()"></textarea><p-button type="submit" [label]="inside() ? 'Keep' : 'Send'" title="Ctrl+Enter" [disabled]="!text().trim()" /></div>
    </form>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .talk { display: grid; gap: 0.75rem; }
    form { display: grid; justify-items: start; gap: 0.5rem; }
    .write { display: flex; align-items: flex-end; gap: 0.5rem; width: 100%; }
    textarea { flex: 1; min-width: 0; max-height: 14rem; }
  `],
})
export class ReportTalk {
  readonly own = input.required<Received>();
  private readonly reports = inject(Reports);
  protected readonly text = signal('');
  protected readonly inside = signal(false);
  protected readonly ways = computed(() => [{ id: false, name: `Answer ${personOf(this.own().by).name.split(' ')[0]}` }, { id: true, name: 'Note for the team' }]);
  protected readonly person = personOf;
  protected readonly since = since;
  protected send(): void {
    if (!this.text().trim()) return;
    this.reports.say(this.own().id, this.text().trim(), this.inside());
    this.text.set('');
  }
}
