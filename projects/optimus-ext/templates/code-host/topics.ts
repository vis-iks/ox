import { Injectable, computed, inject, signal } from '@angular/core';
import { type ReactionEvent, withReaction } from 'optimus-ext/reactions';
import { LABELS, LABEL_COLORS, MILESTONES } from './data-people';
import { TOPICS } from './data-topics';
import { type Change, type Entry, type Label, ME, type Milestone, type Topic } from './model';
import { Repo } from './repo';
import { closedBy, listed, slugOf } from './text-tools';

export type NewTopic = Pick<Topic, 'title' | 'html' | 'labels' | 'assignees' | 'milestone'> & { readonly change?: Change };

/** Issues and pull requests: what is written, who does it, and every change to it as a line in its talk. */
@Injectable()
export class Topics {
  private readonly repo = inject(Repo);
  readonly all = signal<readonly Topic[]>(TOPICS);
  readonly labels = signal<readonly Label[]>(LABELS);
  readonly milestones = signal<readonly Milestone[]>(MILESTONES);
  readonly issues = computed(() => this.all().filter((topic) => !topic.change));
  readonly pulls = computed(() => this.all().filter((topic) => topic.change));
  private readonly made = signal(0);

  get(number: number | undefined): Topic | undefined {
    return this.all().find((topic) => topic.number === number);
  }
  label(id: string): Label | undefined {
    return this.labels().find((label) => label.id === id);
  }
  open(number: number): void {
    const topic = this.get(number);
    if (topic) this.repo.go({ tab: topic.change ? 'pulls' : 'issues', topic: number });
  }
  /** The pull requests of an issue, or the issues of a pull request: linked by hand, or by "Closes #57". */
  linked(topic: Topic): readonly Topic[] {
    const names = (own: Topic) => [...(own.links ?? []), ...(own.change ? closedBy(own.html) : [])];
    return this.all().filter((own) => own !== topic && !!own.change !== !!topic.change && (names(own).includes(topic.number) || names(topic).includes(own.number)));
  }

  patch(number: number, patch: Partial<Topic>): void {
    this.all.update((all) => all.map((topic) => (topic.number === number ? { ...topic, ...patch } : topic)));
  }
  add(number: number, entry: Omit<Entry, 'id' | 'at' | 'author'> & { readonly author?: string }): void {
    const topic = this.get(number)!;
    this.patch(number, { entries: [...topic.entries, { author: ME, ...entry, id: `own${this.next()}`, at: new Date().toISOString() }] });
  }
  did(number: number, icon: string, text: string, author = ME): void {
    this.add(number, { kind: 'event', icon: `pi pi-${icon}`, text, author });
  }

  create({ title, html, labels, assignees, milestone, change }: NewTopic): number {
    const number = Math.max(...this.all().map((topic) => topic.number)) + 1;
    this.all.update((all) => [{ number, title, html, labels, assignees, milestone, change, author: ME, at: new Date().toISOString(), state: 'open', followed: true, entries: [] }, ...all]);
    return number;
  }
  rename(number: number, title: string): void {
    const before = this.get(number)!.title;
    if (!title || title === before) return;
    this.patch(number, { title });
    this.did(number, 'pencil', `changed the title, it was “${before}”`);
  }
  setState(number: number, state: 'open' | 'closed', reason: Topic['reason'] = 'done', quiet = false): void {
    const { change } = this.get(number)!;
    this.patch(number, { state, reason: change || state === 'open' ? undefined : reason });
    if (state === 'open') this.did(number, 'refresh', 'opened this again');
    else this.did(number, change || reason !== 'done' ? 'times-circle' : 'check-circle', change ? 'closed this' : `closed this as ${reason}`);
    if (!quiet) this.repo.say(`#${number} is ${state}`, () => this.setState(number, state === 'open' ? 'closed' : 'open', reason, true));
  }

  assign(number: number, assignees: readonly string[]): void {
    const before = this.get(number)!.assignees;
    this.patch(number, { assignees });
    const name = (id: string) => (id === ME ? 'themself' : this.repo.person(id).name);
    this.tell(number, 'user', 'assigned', 'took off', before.map(name), assignees.map(name));
  }
  tag(number: number, labels: readonly string[]): void {
    const before = this.get(number)!.labels;
    this.patch(number, { labels });
    const name = (id: string) => this.label(id)?.label ?? id;
    this.tell(number, 'tag', 'added the label', 'removed the label', before.map(name), labels.map(name));
  }
  plan(number: number, milestone: string | null): void {
    if ((this.get(number)!.milestone ?? null) === milestone) return;
    this.patch(number, { milestone });
    this.did(number, 'flag', milestone ? `planned this for ${this.milestones().find(({ id }) => id === milestone)?.title}` : 'took this out of its milestone');
  }
  link(number: number, links: readonly number[]): void {
    const before = this.get(number)!.links ?? [];
    this.patch(number, { links });
    const name = (own: number) => `#${own}`;
    this.tell(number, 'link', 'linked', 'unlinked', before.map(name), links.map(name));
  }
  private tell(number: number, icon: string, plus: string, minus: string, before: readonly string[], after: readonly string[]): void {
    const say = (verb: string, names: readonly string[]) => (names.length ? [`${verb}${names.length > 1 && verb.endsWith('label') ? 's' : ''} ${listed(names)}`] : []);
    const text = [...say(plus, after.filter((own) => !before.includes(own))), ...say(minus, before.filter((own) => !after.includes(own)))].join(' and ');
    if (text) this.did(number, icon, text);
  }

  pin(number: number): void {
    const pinned = !this.get(number)!.pinned;
    if (pinned && this.issues().filter((topic) => topic.pinned).length >= 3) return this.repo.say('Three issues are pinned already. Unpin one first.');
    this.patch(number, { pinned });
    this.did(number, 'thumbtack', pinned ? 'pinned this' : 'unpinned this');
  }
  lock(number: number): void {
    const locked = !this.get(number)!.locked;
    this.patch(number, { locked });
    this.did(number, locked ? 'lock' : 'lock-open', locked ? 'locked this talk' : 'opened this talk up');
  }

  comment(number: number, html: string): void {
    this.add(number, { kind: 'comment', html });
    this.patch(number, { followed: true });
  }
  /** Changes a comment, or without an id the first text. */
  edit(number: number, id: string | null, html: string): void {
    this.change(number, id, () => ({ html, edited: true }));
  }
  react(number: number, id: string | null, event: ReactionEvent): void {
    this.change(number, id, (own) => ({ reactions: withReaction(own.reactions ?? [], event) }));
  }
  private change(number: number, id: string | null, patch: (own: Topic | Entry) => Partial<Pick<Entry, 'html' | 'edited' | 'reactions'>>): void {
    const topic = this.get(number)!;
    this.patch(number, id === null ? patch(topic) : { entries: topic.entries.map((entry) => (entry.id === id ? { ...entry, ...patch(entry) } : entry)) });
  }
  remove(number: number, id: string): void {
    const entries = this.get(number)!.entries;
    const at = entries.findIndex((own) => own.id === id);
    this.patch(number, { entries: entries.filter((own) => own.id !== id) });
    this.repo.say('The comment is deleted', () => {
      const now = this.get(number)!.entries;
      this.patch(number, { entries: [...now.slice(0, at), entries[at], ...now.slice(at)] });
    });
  }

  /** Makes a label with this name and gives its id. */
  createLabel(label: string, detail = '', color = LABEL_COLORS[this.labels().length % LABEL_COLORS.length].value): string {
    const id = `${slugOf(label)}-${this.next()}`;
    this.labels.update((all) => [...all, { id, label, detail, color }]);
    return id;
  }
  saveLabel(label: Label): void {
    this.labels.update((all) => all.map((own) => (own.id === label.id ? label : own)));
  }
  removeLabel(label: Label): void {
    const at = this.labels().indexOf(label);
    const had = this.all().filter((topic) => topic.labels.includes(label.id)).map((topic) => topic.number);
    this.labels.update((all) => all.filter((own) => own !== label));
    this.all.update((all) => all.map((topic) => (had.includes(topic.number) ? { ...topic, labels: topic.labels.filter((id) => id !== label.id) } : topic)));
    this.repo.say(`The label ${label.label} is deleted`, () => {
      this.labels.update((all) => [...all.slice(0, at), label, ...all.slice(at)]);
      this.all.update((all) => all.map((topic) => (had.includes(topic.number) ? { ...topic, labels: [...topic.labels, label.id] } : topic)));
    });
  }

  saveMilestone(milestone: Omit<Milestone, 'id'> & { readonly id?: string }): void {
    const { id } = milestone;
    if (id) this.milestones.update((all) => all.map((own) => (own.id === id ? { ...milestone, id } : own)));
    else this.milestones.update((all) => [...all, { ...milestone, id: `m${this.next()}` }]);
  }
  removeMilestone(milestone: Milestone): void {
    const had = this.all().filter((topic) => topic.milestone === milestone.id).map((topic) => topic.number);
    const set = (value: string | null) => this.all.update((all) => all.map((topic) => (had.includes(topic.number) ? { ...topic, milestone: value } : topic)));
    this.milestones.update((all) => all.filter((own) => own !== milestone));
    set(null);
    this.repo.say(`The milestone ${milestone.title} is deleted`, () => {
      this.milestones.update((all) => [...all, milestone]);
      set(milestone.id);
    });
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
