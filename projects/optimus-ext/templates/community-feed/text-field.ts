import { Component, ElementRef, computed, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxRichText, OxRichTextToolbar, RICH_TEXT_CHAT_TOOLS, type RichTextTrigger, isRichTextEmpty } from 'optimus-ext/rich-text';
import { PEOPLE } from './people';

/** A few of them, found by typing `:` and a name. Give the field your own list. */
const EMOJI: Readonly<Record<string, string>> = { smile: '😄', wink: '😉', laughing: '😂', thinking: '🤔', heart: '❤️', 'thumbs up': '👍', clap: '👏', party: '🎉', fire: '🔥', eyes: '👀', bike: '🚲', plant: '🪴', map: '🗺️', star: '⭐', bird: '🐦', train: '🚆', coffee: '☕' };
export const TRIGGERS: readonly RichTextTrigger[] = [
  { char: '@', options: PEOPLE.map((own) => ({ value: own.name, label: own.name })) },
  { char: ':', asText: true, options: Object.entries(EMOJI).map(([label, value]) => ({ value, label })) },
];

/** Where you write or change a comment. It takes the focus, and Escape leaves it. */
@Component({
  selector: 'ox-community-feed-text',
  imports: [Button, FormsModule, OxRichText, OxRichTextToolbar],
  host: { '(keydown.escape)': '$event.defaultPrevented || onCancel.emit()' },
  template: `
    <ox-rich-text #field [ngModel]="html()" (onChange)="html.set($event.value); onChange.emit($event.value)" [ariaLabel]="label()" [placeholder]="placeholder()" [triggers]="triggers" (onReady)="ready($event)" (onSubmit)="done()">
      <ox-rich-text-toolbar [tools]="tools" />
      <div><p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="onCancel.emit()" /><p-button size="small" [label]="send()" [disabled]="empty()" (onClick)="done()" /></div>
    </ox-rich-text>
  `,
  styles: `:host { display: block; min-width: 0; scroll-margin: 1rem; } div { display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.5rem; }`,
})
export class TextField {
  readonly label = input.required<string>();
  readonly send = input.required<string>();
  readonly placeholder = input('');
  readonly value = input('');
  readonly onChange = output<string>();
  readonly onSend = output<string>();
  readonly onCancel = output<void>();
  protected readonly tools = RICH_TEXT_CHAT_TOOLS;
  protected readonly triggers = TRIGGERS;
  private readonly field = viewChild<OxRichText>('field');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly html = linkedSignal(() => this.value());
  protected readonly empty = computed(() => isRichTextEmpty(this.html()));

  protected ready(editor: { focus(): void }): void {
    editor.focus();
    // The buttons under it have to be in sight as well.
    this.host.scrollIntoView({ block: 'nearest' });
  }

  protected done(): void {
    if (!this.empty()) this.onSend.emit(this.html());
    else this.field()?.focus();
  }
}
