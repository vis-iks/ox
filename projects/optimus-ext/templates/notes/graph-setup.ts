import { Injectable, computed, inject, signal } from '@angular/core';
import { Finder } from './finder';
import { FORCES, type Forces } from './force';
import { type Graph, type GraphGroup, type GraphShow, graphOf } from './graph-model';
import { Links } from './links';
import { newId } from './panes';
import { titleOf } from './paths';
import { matcher } from './search';
import { Vault } from './vault';

export const GROUP_COLORS: readonly { readonly value: string; readonly color: string; readonly label: string }[] = ['blue', 'orange', 'violet', 'green', 'pink', 'yellow', 'teal', 'red'].map((value) => ({ value, color: `var(--p-${value}-500)`, label: value[0].toUpperCase() + value.slice(1) }));
export const colorOf = (value: string): string => `var(--p-${value}-500)`;

/** What the graph shows and how it looks. Every tab with a graph, and the small one at the side, share it. */
@Injectable()
export class GraphSetup {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly finder = inject(Finder);

  readonly query = signal('');
  readonly show = signal<GraphShow>({ tags: false, pictures: false, missing: true, loose: true });
  readonly forces = signal<Forces>(FORCES);
  /** How soon the names show while you zoom out, from 0 to 1. */
  readonly names = signal(0.5);
  readonly groups = signal<readonly GraphGroup[]>([
    { id: 'group-1', query: 'path:Boats', color: 'blue' },
    { id: 'group-2', query: 'path:Shed', color: 'orange' },
    { id: 'group-3', query: 'path:Study', color: 'violet' },
    { id: 'group-4', query: 'path:Kitchen', color: 'green' },
  ]);

  /** All notes with their lines. It changes only when a link, a tag or a name does, so typing does not shake the graph. */
  private readonly source = computed(
    () => ({
      files: this.vault.files().map((file) => {
        const { links, tags } = this.links.facts(file);
        return { file, targets: [...new Set(links.map(({ target }) => target).filter(Boolean))], tags: [...new Set(tags.map(({ name }) => name))] };
      }),
      find: (target: string) => this.links.find(target),
      title: titleOf,
    }),
    { equal: (a, b) => a.files.length === b.files.length && a.files.every((own, at) => own.file.id === b.files[at].file.id && own.file.name === b.files[at].file.name && own.targets.join('\n') === b.files[at].targets.join('\n') && own.tags.join() === b.files[at].tags.join()) },
  );
  private readonly kept = computed(() => {
    const query = this.query().trim();
    if (!query) return null;
    const fits = matcher(query);
    return new Set(this.finder.notes().filter(fits).map(({ file }) => file.id));
  });
  readonly all = computed<Graph>(() => {
    const kept = this.kept();
    return graphOf(this.source(), this.show(), kept ? (id) => kept.has(id) : undefined);
  });
  /** For the graph around one note, which shows everything that is near. */
  readonly whole = computed<Graph>(() => graphOf(this.source(), { ...this.show(), loose: true }));

  /** The colour of each note, by the first group it is in. */
  readonly colors = computed<ReadonlyMap<string, string>>(() => {
    const groups = this.groups().filter(({ query }) => query.trim()).map(({ query, color }) => ({ fits: matcher(query), color: colorOf(color) }));
    return new Map(this.finder.notes().flatMap((note) => {
      const own = groups.find(({ fits }) => fits(note));
      return own ? [[note.file.id, own.color] as const] : [];
    }));
  });

  add(): void {
    const used = this.groups().map(({ color }) => color);
    this.groups.update((all) => [...all, { id: newId('group'), query: '', color: GROUP_COLORS.find(({ value }) => !used.includes(value))?.value ?? 'blue' }]);
  }
  change(id: string, more: Partial<GraphGroup>): void {
    this.groups.update((all) => all.map((own) => (own.id === id ? { ...own, ...more } : own)));
  }
  remove(id: string): void {
    this.groups.update((all) => all.filter((own) => own.id !== id));
  }
}
