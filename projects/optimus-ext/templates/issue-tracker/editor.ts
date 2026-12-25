import { Component, booleanAttribute, computed, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxRichText, OxRichTextToolbar, RICH_TEXT_CHAT_TOOLS, type RichTextTool, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Issues } from './issues';
import { Project } from './project';

const TOOLS: readonly RichTextTool[] = ['style', '|', ...RICH_TEXT_CHAT_TOOLS, '|', 'taskList'];

/** Where you write: `@` for a person, `#` for an issue, and pictures from the clipboard. What you typed stays until you send it. */
@Component({
  selector: 'ox-tracker-editor',
  imports: [Button, FormsModule, OxRichText, OxRichTextToolbar],
  template: `
    <ox-rich-text [ngModel]="html()" (ngModelChange)="write($event)" [ariaLabel]="label()" [placeholder]="placeholder()" [triggers]="triggers()" (onSubmit)="submit()" (onFiles)="pictures($event)" (onReady)="focused() && field().focus()">
      <ox-rich-text-toolbar [tools]="tools" />
    </ox-rich-text>
    @if (send(); as send) {
      <footer>
        @if (closable()) { <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="clear(); left.emit()" /> }
        <p-button size="small" [label]="send" [disabled]="empty() && !optional()" (onClick)="submit()" />
      </footer>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; min-width: 0; --p-oxrichtext-field-min-height: 5rem; }
    footer { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `,
  host: { '(keydown.escape)': 'escape($event)' },
})
export class Editor {
  private readonly project = inject(Project);
  private readonly issues = inject(Issues);
  /** Under which name an unfinished text is kept. */
  readonly key = input.required<string>();
  readonly label = input('Your comment');
  readonly placeholder = input('Write a comment, @ for a person and # for an issue');
  /** The text to change. */
  readonly start = input('');
  /** The word on the button; `null` for a form that has its own. */
  readonly send = input<string | null>('Comment');
  /** Sending nothing is fine too. */
  readonly optional = input(false, { transform: booleanAttribute });
  readonly closable = input(false, { transform: booleanAttribute });
  readonly focused = input(false, { transform: booleanAttribute });
  readonly sent = output<string>();
  readonly left = output<void>();

  protected readonly tools = TOOLS;
  readonly html = linkedSignal(() => this.project.drafts.get(this.key()) ?? this.start());
  readonly empty = computed(() => isRichTextEmpty(this.html()));
  protected readonly triggers = computed(() => [
    { char: '@', options: this.project.people.map(({ id, name, role }) => ({ value: id, label: name, description: role })) },
    { char: '#', options: this.issues.all().map(({ key, title }) => ({ value: title, label: key, description: title })) },
  ]);
  protected readonly field = viewChild.required(OxRichText);

  protected write(html: string | null): void {
    this.html.set(html ?? '');
    if (html) this.project.drafts.set(this.key(), html);
    else this.project.drafts.delete(this.key());
  }
  protected submit(): void {
    if (!this.send() || (this.empty() && !this.optional())) return;
    const html = this.empty() ? '' : this.html();
    this.clear();
    this.sent.emit(html);
  }
  /** What you typed is kept, so this never loses a thing. */
  protected escape(event: Event): void {
    if (!this.closable() || event.defaultPrevented) return;
    event.stopPropagation();
    this.left.emit();
  }
  clear(): void {
    this.project.drafts.delete(this.key());
    this.html.set('');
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
