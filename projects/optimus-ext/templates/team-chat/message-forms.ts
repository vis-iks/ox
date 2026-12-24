import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { plainToRichText } from 'optimus-ext/rich-text';
import { FORM_STYLES } from './form-styles';
import { Messages, gist } from './messages';
import { type ChatMessage, ME } from './model';
import { Face, Tool } from './parts';
import { Places } from './places';
import { View } from './view';

/** Asks a question with a few answers to choose from. */
@Component({
  selector: 'ox-team-chat-poll-form',
  imports: [ButtonModule, Checkbox, FormsModule, InputText, Tool],
  template: `
    <form (ngSubmit)="ask()">
      <div class="field"><label for="poll-question">Question</label><input pInputText id="poll-question" name="question" autocomplete="off" autofocus maxlength="140" [ngModel]="text()" (ngModelChange)="text.set($event)" /></div>
      <div class="field">
        <span class="label">Answers</span>
        @for (option of options(); track $index; let i = $index) {
          <div class="option"><input pInputText autocomplete="off" maxlength="60" [name]="'option' + i" [attr.aria-label]="'Answer ' + (i + 1)" [placeholder]="'Answer ' + (i + 1)" [ngModel]="option" (ngModelChange)="set(i, $event)" /><ox-team-chat-tool icon="pi pi-times" [label]="'Remove answer ' + (i + 1)" [disabled]="options().length < 3" (click)="drop(i)" /></div>
        }
        @if (options().length < 8) {
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add an answer" (onClick)="options.set([...options(), ''])" />
        }
      </div>
      <label class="check"><p-checkbox name="multiple" [binary]="true" [ngModel]="multiple()" (ngModelChange)="multiple.set($event)" />People may choose more than one</label>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Ask" [disabled]="!ready()" /></div>
    </form>
  `,
  styles: [FORM_STYLES, `.option { display: flex; align-items: center; gap: 0.25rem; } .option input { flex: 1; min-width: 0; } .field p-button { justify-self: start; } .check { display: flex; align-items: center; gap: 0.625rem; font-weight: 400; }`],
})
export class PollForm {
  private readonly messages = inject(Messages);
  private readonly places = inject(Places);
  readonly question = input('');
  readonly done = output<void>();
  protected readonly text = linkedSignal(() => this.question());
  protected readonly options = signal<readonly string[]>(['', '']);
  protected readonly multiple = signal(false);
  private readonly filled = computed(() => this.options().map((option) => option.trim()).filter(Boolean));
  protected readonly ready = computed(() => this.text().trim() !== '' && this.filled().length > 1);

  protected set(index: number, value: string): void {
    this.options.update((options) => options.map((option, i) => (i === index ? value : option)));
  }

  protected drop(index: number): void {
    if (this.options().length > 2) this.options.update((options) => options.filter((_, i) => i !== index));
  }

  protected ask(): void {
    if (!this.ready()) return;
    this.messages.send(this.places.roomId(), { html: '', poll: { question: this.text().trim(), multiple: this.multiple(), options: this.filled().map((label) => ({ label, votes: [] })) } });
    this.done.emit();
  }
}

/** Sends a message on to other channels and people, with a word of your own. */
@Component({
  selector: 'ox-team-chat-forward-form',
  imports: [ButtonModule, Checkbox, Face, FormsModule, InputText],
  template: `
    <form (ngSubmit)="send()">
      <blockquote><strong>{{ places.person(message().authorId).name }}</strong><span>{{ gist(message()) }}</span></blockquote>
      <div class="field">
        <label for="forward-find">To</label>
        <input pInputText id="forward-find" name="find" autocomplete="off" autofocus placeholder="Search people and channels" [ngModel]="words()" (ngModelChange)="words.set($event)" />
        <ul>
          @for (room of rooms(); track room.id) {
            <li><label><p-checkbox [name]="'to-' + room.id" [binary]="true" [ngModel]="chosen().includes(room.id)" (ngModelChange)="toggle(room.id)" />@if (room.kind === 'person') {<ox-team-chat-face [id]="room.id" size="1.5rem" />} @else {<i [class]="room.icon" aria-hidden="true"></i>}<span>{{ room.name }}</span><span class="hint">{{ room.space }}</span></label></li>
          } @empty { <li class="hint">Nothing is called that.</li> }
        </ul>
      </div>
      <div class="field"><label for="forward-word">Add a message</label><input pInputText id="forward-word" name="word" autocomplete="off" [ngModel]="word()" (ngModelChange)="word.set($event)" /></div>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" [label]="chosen().length > 1 ? 'Forward to ' + chosen().length : 'Forward'" [disabled]="!chosen().length" /></div>
    </form>
  `,
  styles: [
    FORM_STYLES,
    `
      blockquote { display: grid; margin: 0; padding-inline-start: 0.75rem; border-inline-start: 3px solid var(--p-content-border-color); }
      blockquote span { overflow: hidden; color: var(--p-text-muted-color); text-overflow: ellipsis; white-space: nowrap; }
      ul { height: 13rem; margin: 0.25rem 0 0; padding: 0; overflow-y: auto; list-style: none; }
      li label { display: flex; align-items: center; gap: 0.75rem; padding: 0.4375rem 0.25rem; font-weight: 400; cursor: pointer; }
      li label > span:not(.hint) { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      li .pi { width: 1.5rem; color: var(--p-text-muted-color); text-align: center; }
    `,
  ],
})
export class ForwardForm {
  protected readonly places = inject(Places);
  private readonly messages = inject(Messages);
  private readonly view = inject(View);
  readonly message = input.required<ChatMessage>();
  readonly done = output<void>();
  protected readonly gist = gist;
  protected readonly words = signal('');
  protected readonly word = signal('');
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly rooms = computed(() => {
    const words = this.words().trim().toLowerCase();
    const directs = this.places.directs();
    return this.places
      .rooms()
      .filter((room) => room.kind !== 'voice' && room.id !== ME && room.name.toLowerCase().includes(words))
      .map((room) => ({ ...room, space: this.places.spaces().find((space) => space.id === this.places.spaceOf(room.id))?.name ?? '' }))
      .sort((a, b) => Number(directs.includes(b.id)) - Number(directs.includes(a.id)));
  });

  protected toggle(id: string): void {
    this.chosen.update((ids) => (ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id]));
  }

  protected send(): void {
    const chosen = this.chosen();
    if (!chosen.length) return;
    const { html, files } = this.message();
    const from = this.places.atHome() ? 'a conversation' : this.places.nameOf(this.places.roomId());
    for (const id of chosen) {
      if (this.word().trim()) this.messages.send(id, { html: plainToRichText(this.word().trim()) });
      this.messages.send(id, { html, files, forwarded: from });
    }
    this.done.emit();
    this.view.say(chosen.length === 1 ? `Forwarded to ${this.places.nameOf(chosen[0])}` : `Forwarded to ${chosen.length} places`, { label: 'Open', run: () => this.view.go(chosen[0]) });
  }
}
