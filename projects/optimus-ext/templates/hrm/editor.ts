import { Component, booleanAttribute, computed, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxRichText, OxRichTextToolbar, type RichTextTool, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Office } from './office';
import { Staff } from './staff';

const TOOLS: readonly RichTextTool[] = ['bold', 'italic', 'link', '|', 'bulletList', 'orderedList', 'taskList', '|', 'blockquote'];

/** Where you write: `@` for a colleague, and pictures from the clipboard. What you typed stays until you send it. */
@Component({
  selector: 'ox-hrm-editor',
  imports: [Button, FormsModule, OxRichText, OxRichTextToolbar],
  template: `
    <ox-rich-text [ngModel]="html()" (ngModelChange)="write($event)" [ariaLabel]="label()" [placeholder]="placeholder()" [triggers]="triggers()" (onSubmit)="submit()" (onFiles)="pictures($event)" (onReady)="focused() && field().focus()"><ox-rich-text-toolbar [tools]="tools" /></ox-rich-text>
    @if (send(); as send) {
      <footer>
        @if (closable()) { <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="write(''); left.emit()" /> }
        <p-button size="small" [label]="send" [disabled]="empty()" (onClick)="submit()" />
      </footer>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; min-width: 0; --p-oxrichtext-field-min-height: 5rem; }
    footer { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `,
})
export class Editor {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  /** Under which name an unfinished text is kept. */
  readonly key = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input('');
  /** The text to change. */
  readonly start = input('');
  /** The word on the button; `null` for a form that has its own. */
  readonly send = input<string | null>(null);
  readonly closable = input(false, { transform: booleanAttribute });
  readonly focused = input(false, { transform: booleanAttribute });
  readonly sent = output<string>();
  readonly left = output<void>();
  /** Every change, for a form that keeps the text itself. */
  readonly typed = output<string>();

  protected readonly tools = TOOLS;
  readonly html = linkedSignal(() => this.office.drafts.get(this.key()) ?? this.start());
  readonly empty = computed(() => isRichTextEmpty(this.html()));
  protected readonly triggers = computed(() => [{ char: '@', options: this.staff.here().map(({ id, name, role }) => ({ value: id, label: name, description: role })) }]);
  protected readonly field = viewChild.required(OxRichText);

  write(html: string | null): void {
    this.html.set(html ?? '');
    this.typed.emit(html ?? '');
    if (html) this.office.drafts.set(this.key(), html);
    else this.office.drafts.delete(this.key());
  }
  protected submit(): void {
    if (!this.send() || this.empty()) return;
    const html = this.html();
    this.write('');
    this.sent.emit(html);
  }
  focus(): void {
    this.field().focus();
  }
  /** Here a picture goes into the text itself; upload it in a real app, and insert its address. */
  protected pictures(files: readonly File[]): void {
    for (const file of files.filter(({ type }) => type.startsWith('image/'))) {
      const reader = new FileReader();
      reader.onload = () => this.field().insertImage(reader.result as string, file.name);
      reader.readAsDataURL(file);
    }
  }
}
