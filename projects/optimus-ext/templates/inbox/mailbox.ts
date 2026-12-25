import { DestroyRef, Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { EMPTY_QUERY, type Query } from 'optimus-ext/query';
import { isRichTextEmpty, richTextToPlain } from 'optimus-ext/rich-text';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { ITEMS, LABELS, ME, PEOPLE, REPLIES, SETTINGS } from './data';
import { findItems, searchFields } from './search';
import { type Answer, type Draft, type DraftKind, type Folder, type Item, type Label, type Letter, type Person, type Settings, type Task, fullDate, when } from './types';

/** Said at the bottom of the page for a moment, with a way back. */

const COLORS = ['sky', 'violet', 'emerald', 'amber', 'rose', 'teal', 'indigo', 'orange'];
const LAST = (item: Item): number => item.letters.at(-1)!.at;
const subjectOf = (kind: DraftKind, title: string): string => (kind === 'forward' ? `Fwd: ${title}` : kind === 'new' ? title : `Re: ${title}`);

/**
 * All the mail and what you do with it. It keeps everything in memory: ask your server in `deliver()`,
 * `patch()` and where `items` starts, and let its messages come in through `receive()`.
 */
@Injectable()
export class Mailbox {
  readonly items = signal<readonly Item[]>(ITEMS);
  readonly labels = signal<readonly Label[]>(LABELS);
  readonly people = signal<readonly Person[]>(PEOPLE);
  readonly drafts = signal<readonly Draft[]>([]);
  /** Notes and answers that were typed and not sent, by item. */
  readonly notes = signal<Readonly<Record<string, string>>>({});
  readonly settings = signal<Settings>(SETTINGS);
  /** The open box: `inbox`, `later`, `sent`…, or `label:` and its id. */
  readonly box = signal('inbox');
  readonly query = signal<Query>(EMPTY_QUERY);
  readonly unreadOnly = signal(false);
  readonly notice = signal<SnackbarMessage | null>(null);
  /** The new mail that is open in its window. */
  readonly writingId = signal<string | null>(null);

  readonly fields = computed(() => searchFields(this.people(), this.labels()));
  readonly searching = computed(() => this.query().children.length > 0);
  readonly shown = computed<readonly Item[]>(() => {
    const items = this.searching() ? findItems(this.items(), this.query(), this.fields()) : this.itemsIn(this.box());
    const picked = this.unreadOnly() ? items.filter((item) => item.unread || item.id === this.openId()) : items;
    return [...picked].sort((a, b) => (this.box() === 'later' && !this.searching() ? a.until! - b.until! : LAST(b) - LAST(a)));
  });
  readonly openId = signal<string | null>(null);
  readonly open = computed(() => this.items().find((item) => item.id === this.openId()) ?? null);
  /** What is ticked; another box or search starts over. */
  readonly picked = linkedSignal<unknown, ReadonlySet<string>>({ source: () => [this.box(), this.query()], computation: () => new Set() });
  readonly name = computed(() => (this.searching() ? 'Results' : this.nameOf(this.box())));

  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly made = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
  }

  // ---------------------------------------------------------------- reading

  person(id: string): Person {
    return this.people().find((person) => person.id === id) ?? { id, name: id, email: id };
  }

  /** "Ada, you (3)": who is in it, by first name when there are more. */
  who(item: Item): string {
    const names = [...new Set(item.letters.map((letter) => letter.from))].map((id) => (id === ME.id ? 'you' : this.person(id).name));
    const shown = names.length > 1 ? names.map((name) => name.split(' ')[0]) : names;
    const text = shown.join(', ');
    return text[0].toUpperCase() + text.slice(1);
  }

  itemsIn(box: string): readonly Item[] {
    const items = this.items();
    const kept = items.filter((item) => item.folder !== 'trash' && item.folder !== 'spam');
    if (box.startsWith('label:')) return kept.filter((item) => item.labels.includes(box.slice(6)));
    if (box === 'inbox') return items.filter((item) => item.folder === 'inbox' && !item.until);
    if (box === 'later') return items.filter((item) => item.folder === 'inbox' && item.until);
    if (box === 'starred') return kept.filter((item) => item.starred);
    if (box === 'task') return kept.filter((item) => item.kind === 'task' && !item.task?.done);
    if (box === 'sent') return kept.filter((item) => item.kind === 'mail' && item.letters.some((letter) => letter.from === ME.id));
    if (box === 'drafts' || box === 'scheduled') return [];
    return items.filter((item) => item.folder === box);
  }

  draftsIn(box: string): readonly Draft[] {
    if (box !== 'drafts' && box !== 'scheduled') return [];
    return this.drafts().filter((draft) => (box === 'scheduled' ? draft.sendAt : !draft.sendAt && this.isWritten(draft)));
  }

  /** What there is to do in a box; nothing for a box that only keeps things. */
  countOf(box: string): number {
    if (box === 'drafts' || box === 'scheduled') return this.draftsIn(box).length;
    if (box === 'later' || box === 'task') return this.itemsIn(box).length;
    return box === 'inbox' || box === 'spam' ? this.itemsIn(box).filter((item) => item.unread).length : 0;
  }

  nameOf(box: string): string {
    if (box.startsWith('label:')) return this.labels().find((label) => label.id === box.slice(6))?.name ?? 'Label';
    return ({ inbox: 'Inbox', starred: 'Starred', later: 'Later', task: 'Tasks', sent: 'Sent', drafts: 'Drafts', scheduled: 'Scheduled', done: 'Done', spam: 'Spam', trash: 'Bin' } as Record<string, string>)[box] ?? '';
  }

  // ---------------------------------------------------------------- going around

  go(box: string): void {
    this.query.set(EMPTY_QUERY);
    this.unreadOnly.set(false);
    this.box.set(box);
    this.openId.set(null);
  }

  show(id: string | null): void {
    this.openId.set(id);
    if (id) this.patch([id], { unread: false });
  }

  /** The one after the open one, or before it. */
  step(by: 1 | -1): void {
    const list = this.shown();
    const at = list.findIndex((item) => item.id === this.openId());
    const next = list[at === -1 ? 0 : at + by];
    if (next) this.show(next.id);
  }

  toggle(id: string): void {
    this.picked.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  // ---------------------------------------------------------------- doing

  /** What a key or a button works on: what is ticked, else the open one. */
  readonly target = computed<readonly string[]>(() => this.picked().size ? [...this.picked()] : this.openId() ? [this.openId()!] : []);

  move(ids: readonly string[], folder: Folder, until?: number): void {
    if (!ids.length) return;
    const undo = this.keep();
    const many = ids.length > 1 ? `${ids.length} things ` : '';
    const text = until ? `${many}back ${when(until)}` : { done: `${many}done`, trash: `${many}in the bin`, spam: `${many}marked as spam`, inbox: `${many}back in the inbox` }[folder];
    this.leave(ids);
    this.patch(ids, { folder, until, unread: false });
    this.say(text[0].toUpperCase() + text.slice(1), undo);
  }

  /** Away for good. */
  erase(ids: readonly string[]): void {
    const undo = this.keep();
    this.leave(ids);
    this.items.update((items) => items.filter((item) => !ids.includes(item.id)));
    this.say(ids.length > 1 ? `${ids.length} things deleted` : 'Deleted', undo);
  }

  markUnread(ids: readonly string[], unread: boolean): void {
    if (unread && ids.includes(this.openId() ?? '')) this.openId.set(null);
    this.patch(ids, { unread });
  }

  star(id: string): void {
    this.items.update((items) => items.map((item) => (item.id === id ? { ...item, starred: !item.starred } : item)));
  }

  setLabels(ids: readonly string[], labels: readonly string[]): void {
    this.patch(ids, { labels });
  }

  addLabel(name: string): string {
    const id = this.newId('label');
    this.labels.update((labels) => [...labels, { id, name, color: `var(--p-${COLORS[labels.length % COLORS.length]}-500)` }]);
    return id;
  }

  mute(item: Item): void {
    this.patch([item.id], { muted: !item.muted });
    this.say(item.muted ? 'Answers come in again' : 'Muted: answers skip the inbox');
  }

  /** Leaves a newsletter, and puts it away. */
  unsubscribe(item: Item): void {
    const undo = this.keep();
    this.leave([item.id]);
    this.patch([item.id], { list: false, folder: 'done' });
    this.say(`No more mail from ${this.person(item.letters[0].from).name}`, undo);
  }

  respond(item: Item, letter: Letter, answer: Answer): void {
    this.patch([item.id], { letters: item.letters.map((own) => (own.id === letter.id ? { ...own, invite: { ...own.invite!, answer } } : own)) });
    this.say({ yes: 'You go, and it is in your calendar', maybe: 'You might go', no: 'You do not go' }[answer]);
  }

  toTask(item: Item): void {
    if (item.linkId) return this.show(item.linkId);
    const undo = this.keep();
    const id = this.newId('task');
    const task: Task = { done: false, due: null, who: ME.id, steps: [] };
    const from = this.person(item.letters.at(-1)!.from).name;
    this.items.update((items) => [{ id, kind: 'task', title: item.title, folder: 'inbox', unread: false, starred: false, labels: item.labels, task, linkId: item.id, letters: [{ id: `${id}-0`, from: ME.id, to: [], at: Date.now(), html: `<p>From ${from}: ${richTextToPlain(item.letters.at(-1)!.html).split('\n')[0].replace(/</g, '&lt;')}</p>` }] }, ...items]);
    this.patch([item.id], { linkId: id });
    this.say('Made a task', undo);
  }

  addTask(title: string): void {
    const id = this.newId('task');
    this.items.update((items) => [{ id, kind: 'task', title, folder: 'inbox', unread: false, starred: false, labels: [], task: { done: false, due: null, who: ME.id, steps: [] }, letters: [{ id: `${id}-0`, from: ME.id, to: [], at: Date.now(), html: '' }] }, ...items]);
    this.show(id);
  }

  setTask(item: Item, change: Partial<Task>): void {
    this.patch([item.id], { task: { ...item.task!, ...change } });
  }

  finish(item: Item): void {
    const undo = this.keep();
    const done = !item.task!.done;
    this.leave([item.id]);
    this.patch([item.id], { task: { ...item.task!, done }, folder: done ? 'done' : 'inbox' });
    this.say(done ? 'Task done' : 'Task is open again', undo);
  }

  patch(ids: readonly string[], change: Partial<Item>): void {
    this.items.update((items) => items.map((item) => (ids.includes(item.id) ? { ...item, ...change } : item)));
  }

  // ---------------------------------------------------------------- writing

  /** Starts a mail, or opens the answer that was begun before. */
  write(kind: DraftKind, item?: Item, letter = item?.letters.at(-1), start: Partial<Draft> = {}): Draft {
    const begun = item && this.draftFor(item.id);
    if (begun && (begun.kind === kind || this.isWritten(begun))) {
      this.changeDraft(begun.id, this.receivers(kind, letter!));
      return begun;
    }
    if (begun) this.dropDraft(begun.id);
    const id = this.newId('draft');
    const sender = letter && this.person(letter.from);
    const quoted = letter && (kind === 'forward' ? `<p>Forwarded from ${sender!.name}, ${fullDate(letter.at)}:</p>${letter.html}` : `<p>${sender!.name} wrote, ${fullDate(letter.at)}:</p><blockquote>${letter.html}</blockquote>`);
    const draft: Draft = { id, kind, itemId: item?.id, to: [], cc: [], bcc: [], subject: subjectOf(kind, item?.title ?? ''), html: '', quoted, files: kind === 'forward' ? (letter?.files ?? []) : [], signed: true, at: Date.now(), ...(letter ? this.receivers(kind, letter) : {}), ...start };
    this.drafts.update((drafts) => [draft, ...drafts]);
    if (!item) this.writingId.set(id);
    return draft;
  }

  draftFor(itemId: string): Draft | undefined {
    return this.drafts().find((draft) => draft.itemId === itemId && !draft.sendAt);
  }

  changeDraft(id: string, change: Partial<Draft>): void {
    this.drafts.update((drafts) => drafts.map((draft) => (draft.id === id ? { ...draft, ...change, at: Date.now() } : draft)));
  }

  dropDraft(id: string, tell = false): void {
    const kept = this.drafts();
    const draft = kept.find((own) => own.id === id);
    this.drafts.set(kept.filter((own) => own.id !== id));
    if (this.writingId() === id) this.writingId.set(null);
    if (tell && draft && this.isWritten(draft)) this.say('Draft thrown away', () => this.reopen(draft));
  }

  /** Closes the window; what was written stays under Drafts. */
  closeWriter(): void {
    const draft = this.drafts().find((own) => own.id === this.writingId());
    this.writingId.set(null);
    if (!draft) return;
    if (this.isWritten(draft)) this.say('Kept under Drafts');
    else this.dropDraft(draft.id);
  }

  isWritten(draft: Draft): boolean {
    return !isRichTextEmpty(draft.html) || draft.files.length > 0 || (draft.kind === 'new' && (!!draft.subject.trim() || draft.to.length > 0));
  }

  /** Sends after the time in which it can be taken back. */
  send(draft: Draft, andDone = false): void {
    const seconds = this.settings().undoFor;
    this.dropDraft(draft.id);
    const timer = this.later(seconds * 1000, () => {
      this.deliver(draft);
      if (this.notice() === sending) this.say('Sent', undefined, undefined, 2500);
    });
    if (andDone && draft.itemId) {
      this.leave([draft.itemId]);
      this.patch([draft.itemId], { folder: 'done', until: undefined });
    }
    this.say('Sending', () => {
      clearTimeout(timer);
      this.reopen(draft);
      if (andDone && draft.itemId) this.patch([draft.itemId], { folder: 'inbox' });
    }, 'Undo', 0);
    // It stays until the mail is away, because until then it can be taken back.
    const sending = this.notice();
  }

  schedule(draft: Draft, sendAt: number): void {
    this.changeDraft(draft.id, { sendAt });
    if (this.writingId() === draft.id) this.writingId.set(null);
    this.say(`Goes out ${when(sendAt)}`, () => this.reopen(draft));
  }

  /** A note under a task, or an answer to a mention: no mail goes out. */
  comment(item: Item, html: string): void {
    this.patch([item.id], { letters: [...item.letters, { id: this.newId('letter'), from: ME.id, to: [], at: Date.now(), html }] });
    const other = item.letters.map((letter) => letter.from).filter((id) => id !== ME.id).at(-1);
    if (item.kind === 'mention' && other && REPLIES[other]) this.later(9000, () => this.receive(item.id, { id: this.newId('letter'), from: other, to: [ME.id], at: Date.now(), html: REPLIES[other] }));
  }

  /** Back to writing, where it was. */
  reopen(draft: Draft): void {
    this.drafts.update((drafts) => [{ ...draft, sendAt: undefined }, ...drafts.filter((own) => own.id !== draft.id)]);
    if (draft.itemId) this.show(draft.itemId);
    else this.writingId.set(draft.id);
  }

  /** A mail that comes in: a new letter in what is there, back in the inbox. */
  receive(itemId: string, letter: Letter): void {
    const item = this.items().find((own) => own.id === itemId);
    if (!item) return;
    const { away, awayText } = this.settings();
    const letters = [...item.letters, letter, ...(away && item.kind === 'mail' ? [{ id: this.newId('letter'), from: ME.id, to: [letter.from], at: letter.at + 1000, html: awayText }] : [])];
    this.patch([itemId], { letters, unread: this.openId() !== itemId, ...(item.muted ? {} : { folder: 'inbox', until: undefined }) });
    if (this.openId() !== itemId && !item.muted) this.say(`${this.person(letter.from).name} answered`, () => this.show(itemId), 'Open');
  }

  /** What just happened; `run` is what its button does, to undo it unless the label says something else. */
  say(text: string, run?: () => void, label = 'Undo', life?: number): void {
    this.notice.set({ text, action: run && { label, run }, life });
  }

  private deliver(draft: Draft): void {
    const people = [...draft.to, ...draft.cc, ...draft.bcc];
    this.people.update((known) => [...known, ...people.filter((person) => !known.some((own) => own.id === person.id))]);
    const letter: Letter = { id: this.newId('letter'), from: ME.id, to: draft.to.map((person) => person.id), cc: draft.cc.map((person) => person.id), at: Date.now(), html: draft.html + (draft.signed ? this.settings().signature : ''), quoted: draft.quoted, files: draft.files };
    let itemId = draft.itemId;
    const item = this.items().find((own) => own.id === itemId);
    if (item && draft.kind !== 'forward') this.patch([item.id], { letters: [...item.letters, letter] });
    else {
      itemId = this.newId('mail');
      this.items.update((items) => [{ id: itemId!, kind: 'mail', title: draft.subject.trim() || 'No subject', folder: 'done', unread: false, starred: false, labels: [], letters: [letter] }, ...items]);
    }
    const [first] = draft.to;
    const answer = first && REPLIES[first.id];
    if (answer) this.later(9000, () => this.receive(itemId!, { id: this.newId('letter'), from: first.id, to: [ME.id], at: Date.now(), html: answer }));
  }

  private receivers(kind: DraftKind, letter: Letter): Pick<Draft, 'to' | 'cc' | 'kind'> {
    const others = (ids: readonly string[]) => [...new Set(ids)].filter((id) => id !== ME.id).map((id) => this.person(id));
    const mine = letter.from === ME.id;
    if (kind === 'forward') return { kind, to: [], cc: [] };
    const to = others(mine ? letter.to : [letter.from, ...(kind === 'replyAll' ? letter.to : [])]);
    return { kind, to, cc: kind === 'replyAll' ? others(letter.cc ?? []).filter((person) => !to.includes(person)) : [] };
  }

  /** The next one opens when the open one goes, so you can keep going. */
  private leave(ids: readonly string[]): void {
    const open = this.openId();
    if (open && ids.includes(open)) {
      const list = this.shown();
      const at = list.findIndex((item) => item.id === open);
      const next = [...list.slice(at + 1), ...list.slice(0, at).reverse()].find((item) => !ids.includes(item.id));
      this.show(next?.id ?? null);
    }
    this.picked.set(new Set());
  }

  private keep(): () => void {
    const [items, openId] = [this.items(), this.openId()];
    return () => {
      this.items.set(items);
      this.openId.set(openId);
    };
  }

  private later(time: number, run: () => void): ReturnType<typeof setTimeout> {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, time);
    this.timers.add(timer);
    return timer;
  }

  private newId(kind: string): string {
    return `${kind}-${this.next()}`;
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
