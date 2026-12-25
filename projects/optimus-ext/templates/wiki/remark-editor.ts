import { Component, booleanAttribute, computed, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxRichText, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Desk } from './desk';
import type { Doc } from './model';
import { Pages } from './pages';

/** Where you say something: `@` for a person. What you typed stays until you send it. */
@Component({
  selector: 'ox-wiki-remark-editor',
  imports: [Button, FormsModule, OxRichText],
  template: `
    <ox-rich-text singleLine [ngModel]="html()" (ngModelChange)="write($event)" [ariaLabel]="label()" [placeholder]="label()" [triggers]="triggers()" (onSubmit)="submit()" (onReady)="focused() && field().focus()" />
    @if (!empty() || closable()) {
      <footer>
        @if (closable()) { <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="clear(); left.emit()" /> }
        <p-button size="small" [label]="send()" [disabled]="empty()" (onClick)="submit()" />
      </footer>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; min-width: 0; }
    footer { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `,
  host: { '(keydown.escape)': 'escape($event)' },
})
export class RemarkEditor {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  readonly doc = input.required<Doc>();
  /** Under which name an unfinished text is kept. */
  readonly key = input.required<string>();
  readonly label = input('Say something about this page');
  readonly start = input('');
  readonly send = input('Send');
  readonly closable = input(false, { transform: booleanAttribute });
  readonly focused = input(false, { transform: booleanAttribute });
  readonly sent = output<string>();
  readonly left = output<void>();

  protected readonly html = linkedSignal(() => this.desk.drafts.get(this.key()) ?? this.start());
  protected readonly empty = computed(() => isRichTextEmpty(this.html()));
  /** Only who can read the page can be named: the others would get a message about something they cannot open. */
  protected readonly triggers = computed(() => [{ char: '@', options: this.desk.people.filter(({ id }) => id !== this.desk.viewer() && this.pages.may(this.doc(), 'read', id)).map(({ id, name, role }) => ({ value: id, label: name, description: role })) }]);
  protected readonly field = viewChild.required(OxRichText);

  protected write(html: string | null): void {
    this.html.set(html ?? '');
    if (html) this.desk.drafts.set(this.key(), html);
    else this.desk.drafts.delete(this.key());
  }
  protected submit(): void {
    if (this.empty()) return;
    const html = this.html();
    this.clear();
    this.sent.emit(html);
  }
  protected escape(event: Event): void {
    if (!this.closable() || event.defaultPrevented) return;
    event.stopPropagation();
    event.preventDefault();
    this.left.emit();
  }
  protected clear(): void {
    this.desk.drafts.delete(this.key());
    this.html.set('');
  }
}
