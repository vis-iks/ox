import { Injectable, computed, inject, signal } from '@angular/core';
import { type ReactionEvent, withReaction } from 'optimus-ext/reactions';
import { COLORS } from './data';
import { ISSUES } from './data-issues';
import { type Entry, type Issue, type IssueLink, type LinkKind, ME, type Status } from './model';
import { KINDS, LINKS, PRIORITIES } from './names';
import { Project } from './project';
import { Sprints } from './sprints';
import { shortDay, slugOf, spell } from './words';

export type NewIssue = Partial<Issue> & Pick<Issue, 'kind' | 'title'>;
const BACK: Readonly<Record<LinkKind, LinkKind>> = { blocks: 'blocked', blocked: 'blocks', relates: 'relates', copies: 'copied', copied: 'copies' };

/** Every issue, in the order of the board and the backlog, and all that can happen to one. Each change is a line in its history. */
@Injectable()
export class Issues {
  private readonly project = inject(Project);
  private readonly sprints = inject(Sprints);
  readonly all = signal<readonly Issue[]>(ISSUES);
  private readonly byKey = computed(() => new Map(this.all().map((issue) => [issue.key, issue])));
  readonly epics = computed(() => this.all().filter(({ kind }) => kind === 'epic'));
  /** What goes on the board and in the backlog: not the epics, and not the parts of an issue. */
  readonly work = computed(() => this.all().filter(({ kind }) => kind !== 'epic' && kind !== 'part'));
  private readonly made = signal(0);

  get(key: string | null | undefined): Issue | undefined {
    return key ? this.byKey().get(key) : undefined;
  }
  statusOf(issue: Issue): Status {
    return this.project.status(issue.status);
  }
  isDone(issue: Issue): boolean {
    return this.statusOf(issue).group === 'done';
  }
  /** The parts of an issue, or the issues of an epic. */
  under(key: string): readonly Issue[] {
    return this.all().filter((issue) => issue.parent === key || issue.epic === key);
  }
  spent(issue: Issue): number {
    return issue.entries.reduce((sum, entry) => sum + (entry.spent ?? 0), 0);
  }
  /** Something that has to be finished first, and is not. */
  blocker(issue: Issue): Issue | undefined {
    return issue.links.filter(({ kind }) => kind === 'blocked').map(({ key }) => this.get(key)).find((own) => own && !this.isDone(own));
  }

  private patch(keys: readonly string[], patch: (issue: Issue) => Partial<Issue>): void {
    this.all.update((all) => all.map((issue) => (keys.includes(issue.key) ? { ...issue, ...patch(issue) } : issue)));
  }
  private entry(entry: Omit<Entry, 'id' | 'at' | 'author'>): Entry {
    return { ...entry, id: `own${this.next()}`, at: new Date().toISOString(), author: ME };
  }
  private event(icon: string, text: string): Entry {
    return this.entry({ kind: 'event', icon: `pi pi-${icon}`, text });
  }

  /** The way back for these issues: what they were and where they stood. What was said since stays. */
  private back(keys: readonly string[]): () => void {
    const order = new Map(this.all().map((issue, index) => [issue.key, index]));
    const had = this.all().filter(({ key }) => keys.includes(key));
    return () => {
      const now = this.byKey();
      const old = had.map((issue) => ({ ...issue, entries: [...issue.entries, ...(now.get(issue.key)?.entries ?? []).filter((own) => own.kind !== 'event' && !issue.entries.some(({ id }) => id === own.id))] }));
      const rest = this.all().filter(({ key }) => !keys.includes(key));
      this.all.set([...rest.filter(({ key }) => !order.has(key)), ...[...rest.filter(({ key }) => order.has(key)), ...old].sort((a, b) => order.get(a.key)! - order.get(b.key)!)]);
    };
  }

  /** Changes issues, writes in each what changed, and gives the way back. */
  change(keys: readonly string[], patch: Partial<Issue>): () => void {
    const undo = this.back(keys);
    this.patch(keys, (issue) => {
      const events = this.describe(issue, patch).map(([icon, text]) => this.event(icon, text));
      if (!events.length) return patch;
      const group = patch.status && this.project.status(patch.status).group;
      const done = !group ? issue.done : group !== 'done' ? null : (issue.done ?? new Date().toISOString());
      return { ...patch, done, entries: [...issue.entries, ...events] };
    });
    return undo;
  }
  /** The same, with a line at the bottom to undo it. */
  set(keys: readonly string[], patch: Partial<Issue>, text: string): void {
    this.project.undoable(text, this.change(keys, patch));
  }

  private describe(issue: Issue, patch: Partial<Issue>): readonly (readonly [string, string])[] {
    const { status, assignee, priority, points, sprint, epic, due, labels, title, kind, flagged, estimate, html, from, to } = { ...issue, ...patch };
    const lines: (readonly [string, string])[] = [];
    if (title !== issue.title) lines.push(['pencil', `changed the title, it was “${issue.title}”`]);
    if (html !== issue.html) lines.push(['pencil', 'changed the text']);
    if (kind !== issue.kind) lines.push(['tag', `made this a ${KINDS[kind].name.toLowerCase()}`]);
    if (status !== issue.status) lines.push(['arrow-right', `moved this from ${this.statusOf(issue).name} to ${this.project.status(status).name}`]);
    if (assignee !== issue.assignee) lines.push(['user', assignee === ME ? 'took this' : assignee ? `gave this to ${this.project.person(assignee).name}` : `took this off ${this.project.person(issue.assignee).name}`]);
    if (priority !== issue.priority) lines.push(['sort-alt', `set the priority from ${PRIORITIES[issue.priority].name} to ${PRIORITIES[priority].name}`]);
    if (points !== issue.points) lines.push(['hashtag', points === null ? 'took the points off' : `set the points to ${points}`]);
    if (estimate !== issue.estimate) lines.push(['clock', estimate === null ? 'took the estimate off' : `set the estimate to ${spell(estimate)}`]);
    if (sprint !== issue.sprint) lines.push(['calendar', sprint ? `put this in ${this.sprints.get(sprint)?.name}` : 'put this back in the backlog']);
    if (epic !== issue.epic) lines.push(['bolt', epic ? `put this under ${this.get(epic)?.title}` : 'took this out of its epic']);
    if (due !== issue.due) lines.push(['calendar-clock', due ? `set the date to ${shortDay(due)}` : 'took the date off']);
    if (from !== issue.from || to !== issue.to) lines.push(['calendar', from && to ? `planned this from ${shortDay(from)} to ${shortDay(to)}` : 'took this off the timeline']);
    if (flagged !== issue.flagged) lines.push(['flag', flagged ? 'flagged this' : 'took the flag off']);
    const names = (ids: readonly string[]) => ids.map((id) => this.project.label(id)?.label ?? id).join(', ');
    const [more, less] = [labels.filter((id) => !issue.labels.includes(id)), issue.labels.filter((id) => !labels.includes(id))];
    if (more.length) lines.push(['tag', `added ${names(more)}`]);
    if (less.length) lines.push(['tag', `removed ${names(less)}`]);
    return lines;
  }

  create({ kind, title, ...rest }: NewIssue): string {
    const number = Math.max(...this.all().map(({ key }) => Number(key.split('-')[1]))) + 1;
    const key = `${this.project.id}-${number}`;
    const status = rest.status ?? this.project.statuses()[0].id;
    const issue: Issue = {
      html: '', priority: 'normal', assignee: null, labels: [], points: null, epic: null, parent: null, sprint: null, due: null, flagged: false, estimate: null, links: [], entries: [],
      ...(kind === 'epic' ? { from: null, to: null, color: COLORS[this.epics().length % COLORS.length].value } : {}),
      ...rest, kind, title, key, status, author: ME, made: new Date().toISOString(), done: this.project.status(status).group === 'done' ? new Date().toISOString() : null, watched: true,
    };
    this.all.update((all) => [...all, issue]);
    return key;
  }
  /** Another one just like it, right under it. */
  copy(key: string): string {
    const { entries: _, links: __, done: ___, status: ____, ...issue } = this.get(key)!;
    const own = this.create({ ...issue, title: `Copy of ${issue.title}` });
    this.link(own, 'copies', key);
    this.move([own], {}, key, true);
    return own;
  }
  remove(keys: readonly string[]): void {
    const parts = this.all().filter(({ parent }) => parent && keys.includes(parent)).map(({ key }) => key);
    const gone = [...keys, ...parts];
    const near = this.all().filter((issue) => !gone.includes(issue.key) && (gone.includes(issue.epic ?? '') || issue.links.some((link) => gone.includes(link.key)))).map(({ key }) => key);
    const undo = this.back([...gone, ...near]);
    this.all.update((all) => all.filter(({ key }) => !gone.includes(key)).map((issue) => (near.includes(issue.key) ? { ...issue, epic: gone.includes(issue.epic ?? '') ? null : issue.epic, links: issue.links.filter((link) => !gone.includes(link.key)) } : issue)));
    if (gone.includes(this.project.place().issue ?? '')) this.project.close();
    this.project.undoable(keys.length === 1 ? `${keys[0]} is deleted` : `${keys.length} issues are deleted`, undo);
  }

  /** Changes issues and puts them before another one, or after it, or without one at the end. The order is the same on the board and in the backlog. */
  move(keys: readonly string[], patch: Partial<Issue>, beside: string | null, after = false): () => void {
    const undo = this.change(keys, patch);
    this.all.update((all) => {
      const moved = all.filter(({ key }) => keys.includes(key));
      const rest = all.filter(({ key }) => !keys.includes(key));
      const found = beside === null ? -1 : rest.findIndex(({ key }) => key === beside);
      const at = found < 0 ? rest.length : found + Number(after);
      return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
    });
    return undo;
  }

  link(key: string, kind: LinkKind, other: string): void {
    if (key === other) return;
    const add = (kind: LinkKind, to: string) => (issue: Issue): Partial<Issue> => ({ links: [...issue.links.filter((link) => link.key !== to), { kind, key: to }], entries: [...issue.entries, this.event('link', `linked this: it ${LINKS[kind]} ${to}`)] });
    this.patch([key], add(kind, other));
    this.patch([other], add(BACK[kind], key));
  }
  unlink(key: string, { key: other }: IssueLink): void {
    const undo = this.back([key, other]);
    const drop = (to: string) => (issue: Issue): Partial<Issue> => ({ links: issue.links.filter((link) => link.key !== to), entries: [...issue.entries, this.event('link', `took away the link with ${to}`)] });
    this.patch([key], drop(other));
    this.patch([other], drop(key));
    this.project.undoable(`${other} is not linked any more`, undo);
  }

  comment(key: string, html: string): void {
    this.patch([key], (issue) => ({ watched: true, entries: [...issue.entries, this.entry({ kind: 'comment', html })] }));
  }
  log(key: string, spent: number): void {
    this.patch([key], (issue) => ({ entries: [...issue.entries, this.entry({ kind: 'work', spent })] }));
  }
  edit(key: string, id: string, html: string): void {
    this.patchEntry(key, id, () => ({ html, edited: true }));
  }
  react(key: string, id: string, event: ReactionEvent): void {
    this.patchEntry(key, id, (own) => ({ reactions: withReaction(own.reactions ?? [], event) }));
  }
  private patchEntry(key: string, id: string, patch: (entry: Entry) => Partial<Entry>): void {
    this.patch([key], (issue) => ({ entries: issue.entries.map((entry) => (entry.id === id ? { ...entry, ...patch(entry) } : entry)) }));
  }
  drop(key: string, id: string): void {
    const at = this.get(key)!.entries.findIndex((entry) => entry.id === id);
    const gone = this.get(key)!.entries[at];
    this.patch([key], (issue) => ({ entries: issue.entries.filter((entry) => entry !== gone) }));
    this.project.undoable(gone.kind === 'work' ? 'The time is deleted' : 'The comment is deleted', () => this.patch([key], ({ entries }) => ({ entries: [...entries.slice(0, at), gone, ...entries.slice(at)] })));
  }
  watch(key: string): void {
    this.patch([key], ({ watched }) => ({ watched: !watched }));
  }

  /** Makes a label with this name and gives its id. */
  createLabel(name: string): string {
    const id = `${slugOf(name)}-${this.next()}`;
    this.project.labels.update((all) => [...all, { id, label: name, color: COLORS[all.length % COLORS.length].value }]);
    return id;
  }
  removeLabel(id: string): void {
    const labels = this.project.labels();
    const undo = this.back(this.all().filter((issue) => issue.labels.includes(id)).map(({ key }) => key));
    this.project.labels.set(labels.filter((label) => label.id !== id));
    this.all.update((all) => all.map((issue) => (issue.labels.includes(id) ? { ...issue, labels: issue.labels.filter((own) => own !== id) } : issue)));
    this.project.undoable(`The label ${labels.find((label) => label.id === id)?.label} is deleted`, () => {
      this.project.labels.set(labels);
      undo();
    });
  }
  /** Takes a column off the board; what is in it goes to the one beside it. */
  removeStatus(id: string): void {
    const statuses = this.project.statuses();
    const at = statuses.findIndex((status) => status.id === id);
    const next = statuses[at - 1] ?? statuses[at + 1];
    const undo = this.change(this.all().filter(({ status }) => status === id).map(({ key }) => key), { status: next.id });
    this.project.statuses.set(statuses.filter((status) => status.id !== id));
    this.project.undoable(`${statuses[at].name} is gone, its issues are in ${next.name}`, () => {
      this.project.statuses.set(statuses);
      undo();
    });
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
