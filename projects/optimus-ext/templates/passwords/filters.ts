import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { Frame } from './frame';
import { shortAddress } from './matching';
import type { Item, Kind, View } from './model';
import { KINDS } from './names';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { byName } from './words';

export type Order = 'name' | 'used' | 'changed' | 'made';
export const ORDERS: readonly { readonly id: Order; readonly name: string }[] = [
  { id: 'name', name: 'By name' },
  { id: 'used', name: 'Last used' },
  { id: 'changed', name: 'Last changed' },
  { id: 'made', name: 'Newest' },
];

/** The words of an item that a search looks through. Never the hidden ones: the search field shows what you type. */
export function wordsOf(item: Item, folder = ''): string {
  const facts = KINDS[item.kind].facts.filter(({ secret }) => !secret).map(({ id }) => item.facts[id] ?? '');
  const notes = item.again ? '' : item.notes;
  return [item.name, ...facts, ...item.sites.map(({ address }) => shortAddress(address)), notes, ...item.own.filter(({ type }) => type === 'text').flatMap(({ name, value }) => [name, value]), ...item.files.map(({ name }) => name), folder].join('\n').toLowerCase();
}
/** Whether every word is somewhere in it. */
export const finds = (words: string, search: string): boolean => search.toLowerCase().split(/\s+/).every((word) => words.includes(word));

/** What the list shows: the part of the vault you chose, what you search for, and in which order. */
@Injectable()
export class Filters {
  private readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  readonly view = computed<View>(() => this.frame.place().view ?? 'all');
  readonly search = signal('');
  readonly order = signal<Order>('name');
  readonly inBin = computed(() => this.view() === 'bin');

  /** What a view holds, before the search. */
  of(view: View): readonly Item[] {
    if (view === 'bin') return this.safe.bin();
    const [way, id] = view.split(':');
    const live = this.safe.live();
    if (way === 'vault') return live.filter(({ vault }) => vault === id);
    if (way === 'folder') return live.filter(({ folder }) => folder === id);
    return view === 'all' ? live : view === 'favourites' ? live.filter(({ favourite }) => favourite) : live.filter(({ kind }) => kind === view);
  }
  /** The kind you are looking at, for something new. A passkey is made by its site, not by you. */
  readonly kind = computed<Kind>(() => (this.view() in KINDS && this.view() !== 'passkey' ? (this.view() as Kind) : 'login'));
  /** The vault or folder you are looking at. */
  readonly here = computed<{ readonly vault?: string; readonly folder?: string }>(() => {
    const [way, id] = this.view().split(':');
    return way === 'folder' ? { folder: id } : way === 'vault' && this.sharing.may({ vault: id }, 'change') ? { vault: id } : {};
  });
  readonly shown = computed<readonly Item[]>(() => {
    const [search, order] = [this.search().trim(), this.order()];
    const found = this.of(this.view()).filter((item) => !search || finds(wordsOf(item, this.safe.folder(item.folder)?.name), search));
    const starts = (item: Item) => (search && item.name.toLowerCase().startsWith(search.toLowerCase()) ? 0 : 1);
    return [...found].sort((a, b) => starts(a) - starts(b) || (order === 'name' ? 0 : (b[order] ?? '').localeCompare(a[order] ?? '')) || byName(a, b));
  });
  readonly title = computed(() => {
    const view = this.view();
    const [way, id] = view.split(':');
    if (way === 'vault') return this.sharing.vault(id).name;
    if (way === 'folder') return this.safe.folder(id)?.name ?? 'Folder';
    return view === 'all' ? 'Everything' : view === 'favourites' ? 'Favourites' : view === 'bin' ? 'Bin' : KINDS[view as Kind].more;
  });

  /** What you ticked, to do something with all of it. Another view begins with nothing ticked. */
  readonly picked = linkedSignal<View, readonly string[]>({ source: this.view, computation: () => [] });
  /** What hangs under the pointer now. */
  readonly dragging = signal<readonly string[]>([]);
  private readonly last = signal<string | null>(null);
  /** Ticks one, or with Shift everything up to the last one. */
  pick(id: string, upTo = false): void {
    const ids = this.shown().map((item) => item.id);
    const [from, to] = [ids.indexOf(this.last() ?? ''), ids.indexOf(id)];
    if (upTo && from >= 0) this.picked.update((all) => [...new Set([...all, ...ids.slice(Math.min(from, to), Math.max(from, to) + 1)])]);
    else this.picked.update((all) => (all.includes(id) ? all.filter((own) => own !== id) : [...all, id]));
    this.last.set(id);
  }
}
