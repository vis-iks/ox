import { Component, ElementRef, effect, inject, input, linkedSignal, output, signal, untracked, viewChild } from '@angular/core';
import { Desk } from './desk';
import { Filing } from './filing';
import type { VaultFile } from './model';
import { titleOf } from './paths';

/** The name of the file as the title of the note. Another name goes to all links as well. */
@Component({
  selector: 'ox-notes-title',
  template: `
    <div class="grow" [attr.data-text]="typed() + ' '">
      <textarea #field rows="1" aria-label="Name of the note" [value]="typed()" [attr.aria-invalid]="!!wrong()" [attr.aria-describedby]="wrong() ? id : null" spellcheck="false" placeholder="Untitled" (input)="typing(field.value)" (blur)="save()" (keydown.enter)="$event.preventDefault(); save() && onDown.emit()" (keydown.escape)="cancel(); $event.stopPropagation()" (keydown.arrowdown)="$event.preventDefault(); save() && onDown.emit()"></textarea>
    </div>
    @if (wrong()) { <p class="wrong" role="alert" [id]="id">{{ wrong() }}</p> }
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .grow { display: grid; grid-template-columns: minmax(0, 1fr); }
    /* The same words behind the field give it its height, so a long name wraps. */
    .grow::after { visibility: hidden; content: attr(data-text); white-space: pre-wrap; }
    .grow::after, textarea { grid-area: 1 / 1; box-sizing: border-box; min-width: 0; width: 100%; margin: 0; padding: 0; border: 0 none; font: inherit; font-size: 1.875rem; font-weight: 700; line-height: 1.25; letter-spacing: -0.02em; overflow-wrap: anywhere; }
    textarea { outline: 0 none; background: transparent; color: var(--p-text-color); resize: none; overflow: hidden; }
    textarea::placeholder { color: var(--p-text-muted-color); }
    .wrong { margin: 0.25rem 0 0; color: var(--p-red-500); font-size: 0.875rem; }
  `,
})
export class NoteTitle {
  protected readonly desk = inject(Desk);
  private readonly filing = inject(Filing);
  readonly file = input.required<VaultFile>();
  /** Only the pane where somebody works answers when a name is asked for. */
  readonly active = input(true);
  /** On to the text under it. */
  readonly onDown = output<void>();
  protected readonly typed = linkedSignal(() => titleOf(this.file()));
  protected readonly wrong = signal('');
  protected readonly id = `ox-notes-title-${Math.random().toString(36).slice(2)}`;
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

  constructor() {
    effect(() => {
      const naming = this.desk.naming();
      if (naming?.at !== 'note' || naming.id !== this.file().id || !this.active()) return;
      const field = this.field().nativeElement;
      untracked(() => this.desk.naming.set(null));
      setTimeout(() => (field.focus(), field.select()));
    });
  }

  protected typing(value: string): void {
    const name = value.replace(/\n/g, ' ');
    this.typed.set(name);
    this.wrong.set(name.trim() ? this.filing.refusal(this.file(), this.filing.fullName(this.file(), name)) : '');
  }
  protected save(): boolean {
    const refused = this.typed().trim() ? this.filing.rename(this.file().id, this.typed()) : '';
    // Nothing is lost: the field keeps the name it had.
    if (refused || !this.typed().trim()) this.cancel();
    if (refused) this.desk.say(refused);
    return !refused;
  }
  protected cancel(): void {
    this.typed.set(titleOf(this.file()));
    this.field().nativeElement.value = this.typed();
    this.wrong.set('');
  }
}
