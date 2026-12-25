import { Injectable, computed, inject } from '@angular/core';
import { Desk, type Where } from './desk';
import { Filing } from './filing';
import type { VaultFile } from './model';
import { Options } from './options';
import { Stencils } from './stencils';
import { Vault } from './vault';
import { dateOf, dayFromNow, formatDate, today } from './words';

/** A note for each day, made from a template the first time that you open it. */
@Injectable()
export class Daily {
  private readonly vault = inject(Vault);
  private readonly options = inject(Options);
  private readonly desk = inject(Desk);
  private readonly filing = inject(Filing);
  private readonly stencils = inject(Stencils);

  /** What the note of each day is called, for two years back and one ahead. */
  private readonly names = computed(() => {
    const form = this.options.dailyForm();
    return new Map(Array.from({ length: 1096 }, (_, at) => dayFromNow(at - 730)).map((day) => [formatDate(dateOf(day), form), day]));
  });
  private readonly notes = computed(() => {
    const folder = this.options.dailyFolder();
    const notes = new Map<string, VaultFile>();
    for (const file of this.vault.files()) {
      const day = file.kind === 'note' && file.folder === folder ? this.names().get(file.name) : undefined;
      if (day) notes.set(day, file);
    }
    return notes;
  });
  /** The days that have a note, the last one first. */
  readonly days = computed(() => [...this.notes().keys()].sort().reverse());
  readonly marked = computed<ReadonlySet<string>>(() => new Set(this.days()));
  /** The day of the note that shows. */
  readonly day = computed(() => {
    const file = this.desk.file();
    return file ? (this.days().find((day) => this.notes().get(day)!.id === file.id) ?? null) : null;
  });

  note(day: string): VaultFile | undefined {
    return this.notes().get(day);
  }
  open(day = today(), where: Where = 'here'): void {
    const own = this.note(day);
    if (own) return this.desk.openFile(own.id, where);
    const title = formatDate(dateOf(day), this.options.dailyForm());
    const file = this.vault.create(this.options.dailyFolder(), title, this.stencils.filled(this.options.dailyTemplate(), title, dateOf(day)));
    this.desk.openFile(file.id, where);
    this.desk.undoable(`A new note for ${formatDate(dateOf(day), 'dddd D MMMM')}`, () => this.filing.forget(file.id));
  }
  /** The nearest day before or after this one that has a note. */
  step(by: 1 | -1): void {
    const from = this.day() ?? today();
    const next = by < 0 ? this.days().find((day) => day < from) : [...this.days()].reverse().find((day) => day > from);
    if (next) this.open(next);
    else this.desk.say(by < 0 ? 'There is no daily note before this one' : 'There is no daily note after this one');
  }
}
