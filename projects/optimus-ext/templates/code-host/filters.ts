import { Injectable, computed, inject, signal } from '@angular/core';
import { richTextToPlain } from 'optimus-ext/rich-text';
import type { Topic } from './model';
import { Repo } from './repo';
import { Topics } from './topics';

export type Sort = 'new' | 'old' | 'active' | 'talked' | 'liked';
export interface Filter {
  readonly open: boolean;
  /** Words from the title or the text, and `author:ada`, `label:bug`, `assignee:mei`, `milestone:1.5`, `is:draft`, `no:label`. */
  readonly words: string;
  readonly labels: readonly string[];
  readonly author: string | null;
  readonly assignee: string | null;
  readonly milestone: string | null;
  readonly sort: Sort;
}
const EMPTY: Filter = { open: true, words: '', labels: [], author: null, assignee: null, milestone: null, sort: 'new' };
export const lastOf = (topic: Topic): string => topic.entries.at(-1)?.at ?? topic.at;
export const talkOf = (topic: Topic): number => topic.entries.filter((entry) => entry.kind !== 'event').length;
const likes = (topic: Topic): number => (topic.reactions ?? []).reduce((sum, reaction) => sum + reaction.count, 0);
const ORDER: Readonly<Record<Sort, (a: Topic, b: Topic) => number>> = {
  new: (a, b) => b.at.localeCompare(a.at),
  old: (a, b) => a.at.localeCompare(b.at),
  active: (a, b) => lastOf(b).localeCompare(lastOf(a)),
  talked: (a, b) => talkOf(b) - talkOf(a),
  liked: (a, b) => likes(b) - likes(a),
};

/** What the two lists show. It stays when you open something and come back. */
@Injectable()
export class Filters {
  private readonly topics = inject(Topics);
  private readonly repo = inject(Repo);
  private readonly state = signal<Readonly<Record<'issues' | 'pulls', Filter>>>({ issues: EMPTY, pulls: EMPTY });
  readonly kind = computed(() => (this.repo.place().tab === 'pulls' ? 'pulls' : 'issues'));
  readonly now = computed(() => this.state()[this.kind()]);
  readonly any = computed(() => {
    const { words, labels, author, assignee, milestone } = this.now();
    return !!(words.trim() || labels.length || author || assignee || milestone);
  });
  /** What fits, open and closed together. */
  private readonly found = computed(() => {
    const filter = this.now();
    return (this.kind() === 'pulls' ? this.topics.pulls() : this.topics.issues()).filter((topic) => this.fits(topic, filter));
  });
  readonly open = computed(() => this.found().filter(({ state }) => state === 'open').length);
  readonly closed = computed(() => this.found().length - this.open());
  readonly shown = computed(() => this.found().filter(({ state }) => (state === 'open') === this.now().open).sort(ORDER[this.now().sort]));

  set(patch: Partial<Filter>): void {
    this.state.update((all) => ({ ...all, [this.kind()]: { ...all[this.kind()], ...patch } }));
  }
  /** Only this: `label:bug`, for the links in the page. */
  only(words: string): void {
    const [key, value] = words.split(':');
    this.set({ ...EMPTY, ...(key === 'label' ? { labels: [value] } : { [key]: value }) });
  }
  clear(): void {
    this.set({ ...EMPTY, open: this.now().open, sort: this.now().sort });
  }

  private fits(topic: Topic, { words, labels, author, assignee, milestone }: Filter): boolean {
    if (!labels.every((id) => topic.labels.includes(id)) || (author && topic.author !== author) || (assignee && !topic.assignees.includes(assignee)) || (milestone && topic.milestone !== milestone)) return false;
    const text = `#${topic.number} ${topic.title} ${richTextToPlain(topic.html)}`.toLowerCase();
    return words.toLowerCase().split(/\s+/).filter(Boolean).every((word) => {
      const [, key, value] = /^(author|label|assignee|milestone|is|no):(.*)$/.exec(word) ?? [];
      const name = (id: string) => this.topics.label(id)?.label.toLowerCase().replaceAll(' ', '-') ?? '';
      if (!key || !value) return key ? true : text.includes(word);
      if (key === 'author') return topic.author.startsWith(value);
      if (key === 'assignee') return topic.assignees.some((id) => id.startsWith(value));
      if (key === 'label') return topic.labels.some((id) => id.startsWith(value) || name(id).startsWith(value));
      if (key === 'milestone') return (topic.milestone ?? '').startsWith(value);
      if (key === 'no') return value === 'label' ? !topic.labels.length : value === 'assignee' ? !topic.assignees.length : value === 'milestone' ? !topic.milestone : true;
      return value === 'draft' ? !!topic.change?.draft : value === 'pinned' ? !!topic.pinned : value === 'locked' ? !!topic.locked : value === 'open' || value === 'closed' ? (topic.state === 'open') === (value === 'open') : true;
    });
  }
}
