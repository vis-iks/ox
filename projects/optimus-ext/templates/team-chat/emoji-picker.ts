import { Component, computed, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { EMOJI } from './data';
import { Tool } from './parts';

/** All emoji behind one button, with a search. */
@Component({
  selector: 'ox-team-chat-emoji',
  imports: [FormsModule, InputText, OxFocusBack, Popover, Tool],
  template: `
    <ox-team-chat-tool icon="pi pi-face-smile" label="Emoji" (click)="popover().toggle($event)" />
    <p-popover #panel ariaLabel="Emoji" (onHide)="words.set('')">
      <div class="panel">
        <input pInputText autofocus placeholder="Search" aria-label="Search emoji" [ngModel]="words()" (ngModelChange)="words.set($event)" (keydown.enter)="first()" />
        <div class="grid">
          @for (emoji of shown(); track emoji.value) {
            <button type="button" [attr.aria-label]="emoji.label" [attr.title]="emoji.label" (click)="choose(emoji.value)">{{ emoji.value }}</button>
          } @empty {
            <p>Nothing is called “{{ words() }}”.</p>
          }
        </div>
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: inline-flex; }
    .panel { display: grid; gap: 0.75rem; width: 18rem; }
    .grid { display: grid; grid-template-columns: repeat(8, 1fr); align-content: start; height: 11rem; overflow-y: auto; }
    button { aspect-ratio: 1; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; font-size: 1.25rem; cursor: pointer; }
    button:hover, button:focus-visible { background: var(--p-content-hover-background); }
    p { grid-column: 1 / -1; margin: 1rem 0; color: var(--p-text-muted-color); text-align: center; }
  `,
})
export class EmojiPicker {
  readonly pick = output<string>();
  protected readonly popover = viewChild.required(Popover);
  protected readonly words = signal('');
  protected readonly shown = computed(() => EMOJI.filter(({ label }) => label.includes(this.words().trim().toLowerCase())));

  protected first(): void {
    const emoji = this.shown().at(0);
    if (emoji) this.choose(emoji.value);
  }

  protected choose(emoji: string): void {
    this.popover().hide();
    this.pick.emit(emoji);
  }
}
