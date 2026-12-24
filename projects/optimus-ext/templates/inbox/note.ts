import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxRichText, OxRichTextToolbar, RICH_TEXT_CHAT_TOOLS } from 'optimus-ext/rich-text';
import { Mailbox } from './mailbox';

/** An answer under a mention or a note under a task. */
@Component({
  selector: 'ox-inbox-note',
  imports: [Button, FormsModule, OxRichText, OxRichTextToolbar],
  template: `
    <ox-rich-text [ariaLabel]="placeholder()" [placeholder]="placeholder()" [dt]="{ field: { minHeight: '4rem' } }" [triggers]="triggers" [ngModel]="text()" (ngModelChange)="write($event)" (onSubmit)="send()">
      <ox-rich-text-toolbar [tools]="tools" />
      <div class="end"><p-button size="small" icon="pi pi-send" label="Send" [disabled]="!text()" (onClick)="send()" /></div>
    </ox-rich-text>
  `,
  styles: `.end { display: flex; justify-content: flex-end; padding: 0.5rem; }`,
})
export class InboxNote {
  private readonly mailbox = inject(Mailbox);
  readonly placeholder = input('Answer');
  readonly key = input.required<string>();
  readonly onSend = output<string>();
  protected readonly tools = RICH_TEXT_CHAT_TOOLS;
  protected readonly triggers = [{ char: '@', options: this.mailbox.people().filter((person) => person.about).map((person) => ({ value: person.id, label: person.name, description: person.about })) }];
  protected readonly text = computed(() => this.mailbox.notes()[this.key()] ?? '');
  private readonly field = viewChild.required(OxRichText);

  focus(): void {
    this.field().focus();
  }

  protected write(text: string): void {
    this.mailbox.notes.update((notes) => ({ ...notes, [this.key()]: text }));
  }

  protected send(): void {
    if (!this.text()) return;
    this.onSend.emit(this.text());
    this.write('');
  }
}
