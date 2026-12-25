import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxDiff } from 'optimus-ext/diff';
import { Code } from './code';
import { CommitDialog, type CommitChoice } from './commit-dialog';
import { highlight } from './highlight';
import { LOOK } from './look';
import { markdownToHtml } from './markdown';
import { Repo } from './repo';
import { TextView } from './text';

/** Changes a file, or makes a new one, and puts it in a commit. */
@Component({
  selector: 'ox-code-host-file-editor',
  imports: [Button, CommitDialog, FormsModule, InputText, OxDiff, SelectButton, TextView],
  template: `
    <div class="line wrap">
      <div class="line grow name"><label for="path" class="strong">File</label><input pInputText id="path" class="grow" spellcheck="false" placeholder="docs/new-page.md" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
      <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="leave()" />
      <p-button label="Commit changes" [disabled]="problem() !== null" [title]="problem() ?? ''" (onClick)="asking.set(true)" />
    </div>
    @if (name() && problem(); as problem) { <p class="muted small">{{ problem }}</p> }
    <section class="box" aria-label="Editor">
      <header><p-selectbutton size="small" ariaLabel="What to show" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="views()" [ngModel]="view()" (ngModelChange)="view.set($event)" /></header>
      @switch (view()) {
        @case ('changes') { <ox-diff flush [showBar]="false" [oldText]="before()" [newText]="text()" ariaLabel="Your changes" /> }
        @case ('page') { <ox-code-host-text class="page" [html]="html()" /> }
        @default {
          <div class="code">
            <ol aria-hidden="true">@for (line of lines(); track $index) { <li>{{ $index + 1 }}</li> }</ol>
            <div class="paper">
              <pre aria-hidden="true">@for (line of lines(); track $index) {<span class="row">@for (piece of line; track $index) {<span [class]="piece.tone">{{ piece.text }}</span>}
</span>}</pre>
              <textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" [attr.aria-label]="'Text of ' + (name() || 'the new file')" [ngModel]="text()" (ngModelChange)="write($event)" (keydown)="keys($event)"></textarea>
            </div>
          </div>
        }
      }
    </section>
    <p class="muted small">Tab puts in two spaces; press Escape first to leave the field with Tab. What you typed stays here until you commit it.</p>
    <ox-code-host-commit-dialog [(visible)]="asking" [start]="message()" [branch]="code.ref()" [busy]="busy()" (chosen)="save($event)" />
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
      .name { flex-basis: 16rem; }
      .code { display: flex; min-height: 20rem; padding-block: 0.5rem; }
      .code, textarea { font: 0.8125rem/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; tab-size: 2; }
      ol { flex: none; width: 3rem; padding-inline-end: 1rem; color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; text-align: end; user-select: none; }
      .paper { display: grid; flex: 1; min-width: 0; overflow: auto hidden; }
      pre, textarea { grid-area: 1 / 1; box-sizing: border-box; min-width: 100%; margin: 0; padding: 0 1rem 0 0; border: 0; font: inherit; white-space: pre; }
      .row { display: block; min-height: 1.6em; }
      textarea { width: 100%; overflow: hidden; background: transparent; color: transparent; caret-color: var(--p-text-color); resize: none; outline: none; }
      textarea::selection { background: color-mix(in srgb, var(--p-primary-color) 30%, transparent); }
      .page { padding: 1.5rem 2rem; }
      .keyword { color: color-mix(in srgb, var(--p-violet-500), var(--p-text-color) 30%); }
      .string { color: color-mix(in srgb, var(--p-emerald-500), var(--p-text-color) 35%); }
      .number { color: color-mix(in srgb, var(--p-orange-500), var(--p-text-color) 25%); }
      .name:is(span) { color: color-mix(in srgb, var(--p-sky-500), var(--p-text-color) 30%); }
      .comment { color: var(--p-text-muted-color); font-style: italic; }
    `,
  ],
})
export class FileEditor {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  /** The file that is changed; none for a new one, then `section` says in which folder. */
  private readonly path = computed(() => this.repo.place().path);
  private readonly key = computed(() => `file-${this.code.ref()}-${this.path() ?? 'new'}`);
  protected readonly before = computed(() => (this.path() ? (this.code.files().get(this.path()!) ?? '') : ''));
  protected readonly name = linkedSignal(() => this.path() ?? (this.repo.place().section ? `${this.repo.place().section}/` : ''));
  protected readonly text = linkedSignal(() => this.repo.drafts.get(this.key()) ?? this.before());
  protected readonly view = signal<'edit' | 'changes' | 'page'>('edit');
  protected readonly views = computed(() => [{ label: 'Edit', value: 'edit' }, ...(this.name().endsWith('.md') ? [{ label: 'Read', value: 'page' }] : []), { label: 'Changes', value: 'changes' }]);
  protected readonly lines = computed(() => highlight(`${this.text()}\n`, this.name()));
  protected readonly html = computed(() => markdownToHtml(this.text()));
  protected readonly asking = signal(false);
  protected readonly busy = signal(false);
  protected readonly message = computed(() => {
    const file = this.name().split('/').at(-1);
    return this.path() ? (this.name() === this.path() ? `Update ${file}` : `Move ${this.path()} to ${this.name()}`) : `Add ${file}`;
  });
  /** Why it cannot be saved yet. */
  protected readonly problem = computed(() => {
    const name = this.name().trim();
    if (!name || name.endsWith('/') || name.startsWith('/')) return 'Give the file a name.';
    if (name !== this.path() && this.code.files().has(name)) return 'There is a file with this name already.';
    return name === this.path() && this.text() === this.before() ? 'Nothing changed yet.' : null;
  });

  protected write(text: string): void {
    this.text.set(text);
    this.repo.drafts.set(this.key(), text);
  }
  private readonly free = signal(false);
  protected keys(event: KeyboardEvent): void {
    if (event.key === 'Tab' && !this.free() && !event.shiftKey) {
      event.preventDefault();
      const field = event.target as HTMLTextAreaElement;
      field.setRangeText('  ', field.selectionStart, field.selectionEnd, 'end');
      this.write(field.value);
    } else if (event.key === 's' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!this.problem()) this.asking.set(true);
    }
    this.free.set(event.key === 'Escape');
  }
  protected leave(): void {
    this.repo.drafts.delete(this.key());
    this.repo.go({ tab: 'code', ref: this.repo.place().ref, path: this.path() ?? this.repo.place().section });
  }

  protected async save({ message, body, branch, pull }: CommitChoice): Promise<void> {
    this.busy.set(true);
    await this.repo.wait(600);
    this.busy.set(false);
    this.asking.set(false);
    const [from, name, text] = [this.code.ref(), this.name().trim(), this.text() && !this.text().endsWith('\n') ? `${this.text()}\n` : this.text()];
    this.repo.drafts.delete(this.key());
    if (branch !== from) this.code.createBranch(branch, from);
    this.code.commit(branch, { message, body, changes: { ...(this.path() && this.path() !== name ? { [this.path()!]: null } : {}), [name]: text } });
    if (pull) this.repo.go({ tab: 'pulls', view: 'new', from: branch, section: from });
    else this.repo.go({ tab: 'code', ref: branch === this.code.main() ? undefined : branch, path: name });
    this.repo.say(`Saved in ${branch}`);
  }
}
