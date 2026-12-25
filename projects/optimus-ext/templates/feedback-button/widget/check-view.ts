import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Draft } from './draft';
import { LOOK } from './look';
import type { FeedbackApi, FeedbackSetup } from './model';
import { PictureView } from './picture-view';
import { inWords } from './questions';

/** The last look before it goes: what you said, and what is sent along, each to leave out. */
@Component({
  selector: 'ox-feedback-check',
  imports: [Button, Checkbox, FormsModule, InputText, Message, PictureView],
  template: `
    <dl>
      @for (own of said(); track own.id) { <div><dt class="muted small">{{ own.label }}</dt><dd>{{ own.text }}</dd></div> }
    </dl>
    @if (draft.pictures().length) { <div class="pictures">@for (picture of draft.pictures(); track picture.id) { <ox-feedback-picture [picture]="picture" /> }</div> }
    @if (draft.files().length) { <ul>@for (file of draft.files(); track file.id) { <li class="line small"><i class="pi pi-file" aria-hidden="true"></i><span class="cut">{{ file.name }}</span></li> }</ul> }
    <section>
      <h3>Goes along with it</h3>
      <ul class="facts">
        @for (fact of draft.facts(); track fact.id) {
          <li><label class="line"><p-checkbox [binary]="true" [inputId]="'fact-' + fact.id" [ngModel]="!draft.leftOut().includes(fact.id)" (ngModelChange)="along(fact.id, $event)" /><span class="muted name">{{ fact.name }}</span><span class="grow cut" [title]="fact.value">{{ fact.value }}</span></label>@if (fact.lines) { <pre>{{ fact.lines.join('\\n') }}</pre> }</li>
        }
      </ul>
    </section>
    @if (setup().mail) { <div class="field"><label for="feedback-mail">Mail me the answer</label><input pInputText id="feedback-mail" type="email" autocomplete="email" placeholder="Leave it empty and you find it here" [ngModel]="draft.mail()" (ngModelChange)="draft.mail.set($event)" [invalid]="!mailFits()" />@if (!mailFits()) { <p class="bad">This is not a mail address</p> }</div> }
    @if (draft.problem(); as problem) { <p-message severity="error" role="alert">{{ problem }} Everything is still here.</p-message> }
    <footer>
      <p-button severity="secondary" [text]="true" label="Change" (onClick)="draft.view.set('form')" />
      <p-button icon="pi pi-send" [label]="draft.problem() ? 'Try again' : 'Send'" [loading]="draft.sending()" [disabled]="!mailFits()" (onClick)="draft.send(api())" />
    </footer>
  `,
  styles: [LOOK, `
    dl { display: grid; gap: 0.75rem; }
    dd { white-space: pre-line; overflow-wrap: anywhere; }
    .pictures { display: grid; grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr)); gap: 0.5rem; }
    ox-feedback-picture { max-height: 14rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: hidden; }
    section, .facts { grid-template-columns: minmax(0, 1fr); }
    section { display: grid; gap: 0.5rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    h3 { font-size: 0.875rem; }
    .facts { display: grid; gap: 0.5rem; font-size: 0.875rem; }
    .facts label { cursor: pointer; }
    .facts .name { flex: none; width: 8.5rem; }
    pre { margin: 0.375rem 0 0 1.75rem; padding: 0.5rem; border-radius: var(--p-content-border-radius); background: var(--p-content-background); font-size: 0.75rem; white-space: pre-wrap; overflow-wrap: anywhere; }
  `],
})
export class CheckView {
  readonly api = input.required<FeedbackApi>();
  readonly setup = input.required<FeedbackSetup>();
  protected readonly draft = inject(Draft);
  protected readonly said = computed(() => [
    ...this.draft.questions().map((own) => ({ id: own.id, label: own.label, text: own.type === 'part' ? (this.draft.part()?.name ?? '') : inWords(own, this.draft.answers()) })).filter(({ text }) => text),
  ]);
  protected readonly mailFits = computed(() => !this.draft.mail().trim() || /^\S+@\S+\.\S+$/.test(this.draft.mail().trim()));
  protected along(id: string, on: boolean): void {
    this.draft.leftOut.update((all) => (on ? all.filter((own) => own !== id) : [...all, id]));
  }
}
