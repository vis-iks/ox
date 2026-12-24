import { Component, booleanAttribute, computed, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxRichText, OxRichTextToolbar, RICH_TEXT_CHAT_TOOLS, type RichTextTool, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Repo } from './repo';
import { Topics } from './topics';

const TOOLS: readonly RichTextTool[] = ['style', '|', ...RICH_TEXT_CHAT_TOOLS, '|', 'taskList'];

/** Where you write: bold, lists and code, `@` for a person and `#` for an issue. What you typed stays until you send it. */
@Component({
  selector: 'ox-code-host-editor',
  imports: [Button, FormsModule, OxRichText, OxRichTextToolbar],
  template: `
    <ox-rich-text [ngModel]="html()" (ngModelChange)="write($event)" [ariaLabel]="label()" [placeholder]="placeholder()" [triggers]="triggers()" [class.low]="low()" (onSubmit)="submit()" (onFiles)="pictures($event)" (onReady)="ready()">
      <ox-rich-text-toolbar [tools]="tools" />
    </ox-rich-text>
    @if (send(); as send) {
      <footer>
        <ng-content />
        <span class="grow"></span>
        @if (closable()) { <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="cancel()" /> }
        <ng-content select="[oxEnd]" />
        <p-button size="small" [label]="send" [disabled]="empty() && !optional()" [loading]="busy()" (onClick)="submit()" />
      </footer>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; min-width: 0; }
    ox-rich-text { --p-oxrichtext-field-min-height: 7rem; }
    ox-rich-text.low { --p-oxrichtext-field-min-height: 3.5rem; }
    footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .grow { flex: 1; }
  `,
  host: { '(keydown.escape)': 'closable() && !$event.defaultPrevented && left.emit()' },
})
export class Editor {
  private readonly repo = inject(Repo);
  private readonly topics = inject(Topics);
  /** Under which name an unfinished text is kept. */
  readonly key = input.required<string>();
  readonly label = input('Your comment');
  readonly placeholder = input('Write a comment');
  /** The text to change. */
  readonly start = input('');
  /** The words on the button; none for no buttons at all. */
  readonly send = input<string | null>('Comment');
  readonly busy = input(false);
  readonly low = input(false, { transform: booleanAttribute });
  /** Sending nothing is fine too. */
  readonly optional = input(false, { transform: booleanAttribute });
  readonly closable = input(false, { transform: booleanAttribute });
  readonly focused = input(false, { transform: booleanAttribute });
  readonly sent = output<string>();
  readonly left = output<void>();
  readonly changed = output<string>();

  protected readonly tools = TOOLS;
  readonly html = linkedSignal(() => this.repo.drafts.get(this.key()) ?? this.start());
  readonly empty = computed(() => isRichTextEmpty(this.html()));
  protected readonly triggers = computed(() => [
    { char: '@', options: this.repo.people.map(({ id, name }) => ({ value: name, label: id, description: name })) },
    { char: '#', options: this.topics.all().map(({ number, title }) => ({ value: title, label: String(number), description: title })) },
  ]);
  private readonly field = viewChild.required(OxRichText);

  protected write(html: string | null): void {
    this.html.set(html ?? '');
    if (html) this.repo.drafts.set(this.key(), html);
    else this.repo.drafts.delete(this.key());
    this.changed.emit(html ?? '');
  }
  protected submit(): void {
    if (this.busy() || (this.empty() && !this.optional())) return;
    const html = this.html();
    this.clear();
    this.sent.emit(html);
  }
  protected cancel(): void {
    this.clear();
    this.left.emit();
  }
  clear(): void {
    this.repo.drafts.delete(this.key());
    this.html.set('');
  }
  focus(): void {
    this.field().focus();
  }
  /** Puts what somebody said above the answer. */
  quote(html: string): void {
    this.write(`${this.html()}<blockquote>${html}</blockquote><p></p>`);
    this.focus();
  }
  protected ready(): void {
    if (this.focused()) this.focus();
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
