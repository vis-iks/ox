import { Injectable, computed, inject } from '@angular/core';
import { Desk } from './desk';
import { Filing } from './filing';
import type { VaultFile } from './model';
import { Options } from './options';
import { fill, mergeTemplate } from './templates';
import { Vault } from './vault';
import { byText } from './words';

/** The notes in the folder of templates, and what happens when you use one. */
@Injectable()
export class Stencils {
  private readonly vault = inject(Vault);
  private readonly options = inject(Options);
  private readonly desk = inject(Desk);
  private readonly filing = inject(Filing);
  readonly all = computed(() => this.vault.notes().filter(({ folder }) => folder === this.options.templateFolder()).sort((a, b) => byText(a.name, b.name)));

  /** The text of a template with its dates and title filled in; `''` when there is no such template. */
  filled(name: string, title: string, at = new Date()): string {
    const template = this.all().find((own) => own.name === name);
    return template ? fill(template.text, { title, at, dateForm: this.options.dateForm(), timeForm: this.options.timeForm() }) : '';
  }
  /** Puts a template at the caret of the open note, and its properties at the top. */
  insert({ name }: VaultFile): void {
    const file = this.desk.shown();
    if (file?.kind !== 'note') return this.start(name);
    const { note, body } = mergeTemplate(file.text, this.filled(name, file.name));
    const writer = this.desk.writer();
    if (this.desk.tab().mode === 'read' || !writer) this.vault.write(file.id, `${note.trimEnd()}\n\n${body}`.trimStart());
    else {
      this.vault.write(file.id, note);
      // The properties come in first; then the caret is at its place again.
      setTimeout(() => writer.insert(body.trim()));
    }
  }
  /** A new note that begins as this template. */
  start(name: string): void {
    const file = this.vault.create(this.filing.home(), 'Untitled', '');
    this.vault.write(file.id, this.filled(name, 'Untitled'));
    this.desk.openFile(file.id);
    this.desk.naming.set({ id: file.id, at: 'note' });
  }
}
