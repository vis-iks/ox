import { Injectable, computed, inject, untracked } from '@angular/core';
import { canvasFacts } from './canvas-file';
import { readFacts } from './facts';
import { newManager } from './language';
import type { Facts, LinkFact, VaultFile } from './model';
import { pathOf } from './paths';
import { splitNote } from './properties';
import { Vault } from './vault';
import { byText } from './words';

/** A link from somewhere else to this note. */
export interface Backlink {
  readonly file: VaultFile;
  readonly link: LinkFact;
}

/** What all notes say about each other: which file a link means, who links to whom, and which tags there are. */
@Injectable()
export class Links {
  private readonly vault = inject(Vault);
  readonly manager = newManager({ exists: (target) => !!this.find(target) });
  /** A file is a new object when its text changes, so each text is read once. */
  private readonly read = new WeakMap<VaultFile, Facts>();

  facts(file: VaultFile): Facts {
    let own = this.read.get(file);
    if (!own) this.read.set(file, (own = file.kind === 'canvas' ? canvasFacts(file.text) : readFacts(file.kind === 'note' ? file.text : '', (text) => this.manager.instance.lexer(text) as never)));
    return own;
  }

  /** Which block of a note a line is in, counted from the top. */
  blockAt(file: VaultFile, line: number): number {
    let at = this.facts(file).first;
    let block = -1;
    for (const { raw, type } of this.manager.instance.lexer(splitNote(file.text).body)) {
      if (type !== 'space') block++;
      at += raw.split('\n').length - 1;
      if (at > line || (at === line && !raw.endsWith('\n'))) break;
    }
    return Math.max(0, block);
  }

  /** Changes only when a name or a folder does, not with every letter somebody types. */
  private readonly names = computed(() => this.vault.files().map((file) => `${file.id}\n${pathOf(file)}`).join('\n'));
  private readonly places = computed(() => {
    this.names();
    const places = new Map<string, string>();
    // With two of the same name, the one nearest to the top is meant.
    const files = [...untracked(this.vault.files)].sort((a, b) => a.folder.split('/').length - b.folder.split('/').length || byText(a.folder, b.folder));
    for (const file of files) {
      const steps = pathOf(file).toLowerCase().split('/');
      // `Zwaluw`, `Boats/Zwaluw`: every end of the path is a name for it.
      for (let from = steps.length - 1; from >= 0; from--) {
        const name = steps.slice(from).join('/');
        if (!places.has(name)) places.set(name, file.id);
      }
    }
    return places;
  });
  /** The id of the file that a link means, or `null` when it is not there yet. */
  find(target: string): string | null {
    return this.places().get(target.toLowerCase().replace(/^\/|\.md$/g, '')) ?? null;
  }
  /** The shortest name that means this file and no other. */
  shortest(file: VaultFile): string {
    return this.find(file.name) === file.id ? file.name : pathOf(file);
  }

  /** For every file, the links that lead to it. */
  private readonly back = computed(() => {
    const back = new Map<string, Backlink[]>();
    for (const file of this.vault.files()) {
      for (const link of this.facts(file).links) {
        const to = link.target ? this.find(link.target) : null;
        if (to && to !== file.id) back.set(to, [...(back.get(to) ?? []), { file, link }]);
      }
    }
    return back;
  });
  to(id: string): readonly Backlink[] {
    return this.back().get(id) ?? [];
  }

  /** Names that are linked to and are not there yet, with how often. */
  readonly missing = computed<ReadonlyMap<string, number>>(() => {
    const missing = new Map<string, number>();
    for (const file of this.vault.files()) for (const { target } of this.facts(file).links) if (target && !this.find(target)) missing.set(target, (missing.get(target) ?? 0) + 1);
    return missing;
  });

  /** All tags with the number of notes that have them. A note with `#boats/zwaluw` counts for `boats` too. */
  readonly tags = computed<ReadonlyMap<string, number>>(() => {
    const tags = new Map<string, number>();
    for (const file of this.vault.notes()) {
      const own = new Set(this.facts(file).tags.flatMap(({ name }) => name.split('/').map((_, at, all) => all.slice(0, at + 1).join('/'))));
      for (const tag of own) tags.set(tag, (tags.get(tag) ?? 0) + 1);
    }
    return new Map([...tags].sort(([a], [b]) => byText(a, b)));
  });
}
