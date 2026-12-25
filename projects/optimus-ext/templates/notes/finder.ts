import { Injectable, computed, inject, signal } from '@angular/core';
import { Desk } from './desk';
import { Links } from './links';
import type { Hit } from './search';
import { type Searched, search } from './search';
import { Vault } from './vault';
import { byText } from './words';
import { titleOf } from './paths';

export type SearchOrder = 'name' | 'name-down' | 'new' | 'old';
export const SEARCH_ORDERS: readonly { readonly value: SearchOrder; readonly label: string }[] = [
  { value: 'new', label: 'Last changed first' },
  { value: 'old', label: 'Longest unchanged first' },
  { value: 'name', label: 'Name, A to Z' },
  { value: 'name-down', label: 'Name, Z to A' },
];

/** The search over all notes, as the panel at the left shows it. */
@Injectable()
export class Finder {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly desk = inject(Desk);

  readonly query = signal('');
  readonly order = signal<SearchOrder>('new');
  /** What was asked before, the last one first. */
  readonly before = signal<readonly string[]>(['tag:#boats', 'path:Shed "end grain"', 'line:(Wim roves)']);
  /** Goes up when the field should take the focus. */
  readonly asked = signal(0);

  readonly notes = computed<readonly Searched[]>(() => this.vault.files().filter(({ kind }) => kind !== 'picture').map((file) => ({ file, facts: this.links.facts(file) })));
  readonly hits = computed<readonly Hit[]>(() => {
    const by = this.order();
    const hits = [...search(this.query(), this.notes())];
    if (by.startsWith('name')) hits.sort((a, b) => byText(titleOf(a.file), titleOf(b.file)) * (by === 'name' ? 1 : -1));
    else hits.sort((a, b) => b.file.changed.localeCompare(a.file.changed) * (by === 'new' ? 1 : -1));
    return hits;
  });

  /** Opens the panel with these words. */
  ask(query = this.query()): void {
    this.query.set(query);
    this.desk.panel('left', 'search', true);
    this.remember();
    this.asked.update((count) => count + 1);
  }
  remember(): void {
    const query = this.query().trim();
    if (query) this.before.update((all) => [query, ...all.filter((own) => own !== query)].slice(0, 8));
  }
}
