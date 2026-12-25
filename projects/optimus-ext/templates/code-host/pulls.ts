import { Injectable, inject, signal } from '@angular/core';
import type { StatusCheck } from 'optimus-ext/status-checks';
import { checksSummary } from 'optimus-ext/status-checks';
import { splitLines } from 'optimus-ext/diff';
import { Code } from './code';
import { type Comparison, mergeFiles, mergeTexts } from './git';
import { type Anchor, type Change, type Commit, ME, type Remark, type Run, type Thread, type Topic, type Verdict } from './model';
import { Repo } from './repo';
import { Runs } from './runs';
import { closedBy, count, escapeHtml } from './text-tools';
import { Topics } from './topics';

export type Method = 'merge' | 'squash' | 'rebase';
type Pull = Topic & { readonly change: Change };

/** What only a pull request does: compare, review line by line, and merge. */
@Injectable()
export class Pulls {
  private readonly repo = inject(Repo);
  private readonly code = inject(Code);
  private readonly runs = inject(Runs);
  private readonly topics = inject(Topics);
  /** The files you ticked off, per pull request. */
  readonly viewed = signal<ReadonlyMap<number, readonly string[]>>(new Map());
  private readonly made = signal(0);

  private pull(number: number): Pull {
    return this.topics.get(number) as Pull;
  }
  private patch(number: number, patch: Partial<Change>): void {
    this.topics.patch(number, { change: { ...this.pull(number).change, ...patch } });
  }

  /** Its commits and files: live while it is open, as it was once it is merged or closed. */
  comparison({ change }: Pull): Comparison {
    return change.fixed ? this.code.compare(change.fixed.base, change.fixed.head) : this.code.compare(change.into, change.from);
  }
  head({ change }: Pull): string {
    return change.fixed?.head ?? this.code.head(change.from);
  }
  run(pull: Pull): Run | undefined {
    return this.runs.of(this.head(pull));
  }
  checks(pull: Pull): readonly StatusCheck[] {
    return this.runs.checks(this.head(pull));
  }
  conflicts({ state, change }: Pull): readonly string[] {
    return state === 'open' ? this.code.conflicts(change.into, change.from) : [];
  }
  /** The open pull request of a branch. */
  ofBranch(branch: string): Topic | undefined {
    return this.topics.pulls().find((topic) => topic.state === 'open' && topic.change!.from === branch);
  }

  /** Everything that keeps it from being merged, in words. */
  blocked(pull: Pull): readonly string[] {
    const { change } = pull;
    const rules = this.repo.rules();
    const verdicts = Object.values(change.reviewers);
    const approved = verdicts.filter((verdict) => verdict === 'approved').length;
    const { status } = checksSummary(this.checks(pull));
    const open = change.threads.filter((thread) => !thread.resolved && !thread.pending).length;
    return [
      ...(change.draft ? ['This is still a draft.'] : []),
      ...(this.conflicts(pull).length ? ['It changes the same lines as the other branch.'] : []),
      ...(rules.checks && status === 'failed' ? ['A check failed.'] : []),
      ...(rules.checks && (status === 'running' || status === 'queued') && this.checks(pull).length ? ['The checks are still running.'] : []),
      ...(verdicts.includes('changes') ? ['Someone asked for changes.'] : []),
      ...(approved < rules.reviews ? [`It needs ${count(rules.reviews - approved, 'more approval')}.`] : []),
      ...(rules.tidy && open ? [`${count(open, 'conversation is', 'conversations are')} still open.`] : []),
    ];
  }

  create(from: string, into: string, title: string, html: string, more: { readonly draft: boolean; readonly reviewers: readonly string[]; readonly labels?: readonly string[]; readonly assignees?: readonly string[]; readonly milestone?: string | null }): number {
    const number = this.topics.create({ title, html, labels: more.labels ?? [], assignees: more.assignees ?? [ME], milestone: more.milestone, change: { from, into, draft: more.draft, reviewers: {}, threads: [] } });
    if (!this.runs.of(this.code.head(from))) this.runs.start('Checks', 'pull request', from, this.code.head(from), title, this.code.filesOf(from));
    if (more.reviewers.length) this.ask(number, more.reviewers);
    return number;
  }
  /** Asks these people for a review, and no longer asks the others. Here somebody answers after a while. */
  ask(number: number, ids: readonly string[]): void {
    const { change, title } = this.pull(number);
    const fresh = ids.filter((id) => !(id in change.reviewers));
    this.patch(number, { reviewers: Object.fromEntries(ids.map((id) => [id, change.reviewers[id] ?? 'waiting'])) });
    if (!fresh.length) return;
    this.topics.did(number, 'eye', `asked ${fresh.map((id) => this.repo.person(id).name).join(' and ')} for a review`);
    const [first] = fresh;
    this.repo.later(9000, () => {
      const own = this.pull(number);
      if (own.state !== 'open' || own.change.reviewers[first] !== 'waiting') return;
      this.patch(number, { reviewers: { ...own.change.reviewers, [first]: 'approved' } });
      this.topics.add(number, { kind: 'review', author: first, verdict: 'approved', html: '<p>Read it and tried it. Good to go.</p>' });
      this.repo.notify(first, 'check-circle', `${this.repo.person(first).name.split(' ')[0]} approved your pull request`, `${title} #${number}`, { tab: 'pulls', topic: number });
    });
  }
  again(number: number, id: string): void {
    const { reviewers } = this.pull(number).change;
    this.ask(number, Object.keys(reviewers).filter((own) => own !== id));
    this.ask(number, Object.keys(reviewers));
  }
  draft(number: number, draft: boolean): void {
    this.patch(number, { draft });
    this.topics.did(number, draft ? 'pencil' : 'eye', draft ? 'made this a draft again' : 'marked this as ready for review');
  }

  // Review
  tick(number: number, path: string, on: boolean): void {
    const own = (this.viewed().get(number) ?? []).filter((one) => one !== path);
    this.viewed.update((all) => new Map(all).set(number, on ? [...own, path] : own));
  }
  thread(number: number, path: string, anchor: Anchor, html: string, pending: boolean, suggestion?: string): void {
    const { change } = this.pull(number);
    this.patch(number, { threads: [...change.threads, { ...anchor, id: `own${this.next()}`, path, resolved: false, pending, remarks: [this.remark(html, suggestion)] }] });
  }
  reply(number: number, id: string, html: string): void {
    this.touch(number, id, (thread) => ({ remarks: [...thread.remarks, this.remark(html)] }));
  }
  resolve(number: number, id: string, resolved: boolean): void {
    this.touch(number, id, () => ({ resolved }));
  }
  discard(number: number, id: string): void {
    const { threads } = this.pull(number).change;
    const thread = threads.find((own) => own.id === id)!;
    this.patch(number, { threads: threads.filter((own) => own !== thread) });
    this.repo.say('The comment is deleted', () => this.patch(number, { threads: [...this.pull(number).change.threads, thread] }));
  }
  review(number: number, verdict: Exclude<Verdict, 'waiting'>, html: string): void {
    const { change } = this.pull(number);
    const mine = change.threads.filter((thread) => thread.pending).length;
    this.patch(number, { threads: change.threads.map((thread) => ({ ...thread, pending: false })), reviewers: { ...change.reviewers, [ME]: verdict } });
    this.topics.add(number, { kind: 'review', verdict, html: `${html}${mine ? `<p><em>${count(mine, 'comment')} in the files</em></p>` : ''}` });
  }
  /** Puts the suggested text in the file, as a commit on the branch. */
  apply(number: number, id: string): void {
    const { change } = this.pull(number);
    const thread = change.threads.find((own) => own.id === id)!;
    const { author, suggestion } = thread.remarks.find((remark) => remark.suggestion !== undefined)!;
    const lines = [...splitLines(this.code.filesOf(change.from).get(thread.path) ?? '')];
    const more = suggestion!.split('\n');
    lines.splice(thread.line - 1, 1, ...more);
    this.code.commit(change.from, { message: `Take over the suggestion of ${this.repo.person(author).name}`, changes: { [thread.path]: `${lines.join('\n')}\n` }, cause: 'pull request' });
    // What hangs lower in the file moves along.
    this.patch(number, { threads: change.threads.map((own) => (own.id === id ? { ...own, resolved: true, applied: true } : own.path === thread.path && own.side === 'new' && own.line > thread.line ? { ...own, line: own.line + more.length - 1 } : own)) });
  }
  private touch(number: number, id: string, patch: (thread: Thread) => Partial<Thread>): void {
    this.patch(number, { threads: this.pull(number).change.threads.map((thread) => (thread.id === id ? { ...thread, ...patch(thread) } : thread)) });
  }
  private remark(html: string, suggestion?: string): Remark {
    return { id: `own${this.next()}`, author: ME, at: new Date().toISOString(), html, suggestion };
  }

  // The branches
  /** Brings the branch up to date; `keep` says per file with a conflict whose lines stay. */
  update(number: number, keep: Readonly<Record<string, 'ours' | 'theirs'>> = {}): void {
    const { change } = this.pull(number);
    const [from, into] = [this.code.filesOf(change.from), this.code.filesOf(change.into)];
    const { changes } = mergeFiles(this.code.log(), this.code.head(change.from), this.code.head(change.into));
    const kept = Object.fromEntries(Object.entries(keep).map(([path, side]) => [path, (side === 'ours' ? from : into).get(path) ?? null]));
    this.code.commit(change.from, { message: `Merge ${change.into} into ${change.from}`, changes: { ...changes, ...kept }, second: change.into, cause: 'pull request' });
    this.topics.did(number, 'sync', `brought <code>${escapeHtml(change.from)}</code> up to date with <code>${escapeHtml(change.into)}</code>`);
  }

  merge(number: number, method: Method, message: string, body: string): void {
    const pull = this.pull(number);
    const { change } = pull;
    const { base, commits } = this.comparison(pull);
    const head = this.code.head(change.from);
    const into = this.code.head(change.into);
    let result: Commit | undefined;
    if (method === 'rebase') {
      const target = this.code.filesOf(change.into);
      for (const commit of commits.filter((own) => own.parents.length < 2)) {
        const { changes } = mergeFiles(this.code.log(), into, commit.sha);
        const now = this.code.filesOf(change.into);
        result = this.code.commit(change.into, { message: commit.message, body: commit.body, changes: Object.fromEntries(Object.entries(changes).filter(([path, text]) => now.get(path) !== text && (text !== null || target.has(path)))) });
      }
    } else {
      const { changes } = mergeFiles(this.code.log(), into, head);
      result = this.code.commit(change.into, { message, body: body || undefined, changes, second: method === 'merge' ? change.from : undefined });
    }
    this.topics.patch(number, { state: 'merged', change: { ...change, fixed: { base, head }, mergedAs: result!.sha } });
    this.topics.did(number, 'check-circle', `merged ${count(commits.length, 'commit')} into <code>${escapeHtml(change.into)}</code> as <code>${result!.sha.slice(0, 7)}</code>`);
    for (const issue of closedBy(pull.html)) {
      if (this.topics.get(issue)?.state !== 'open') continue;
      this.topics.patch(issue, { state: 'closed', reason: 'done' });
      this.topics.did(issue, 'check-circle', `closed this with #${number}`);
    }
  }
  close(number: number): void {
    const pull = this.pull(number);
    this.patch(number, { fixed: { base: this.comparison(pull).base, head: this.head(pull) } });
    this.topics.setState(number, 'closed', undefined, true);
    this.repo.say(`#${number} is closed`, () => this.reopen(number));
  }
  reopen(number: number): void {
    const { change } = this.pull(number);
    if (!this.code.isBranch(change.from)) this.code.restoreBranch(change.from);
    this.patch(number, { fixed: undefined });
    this.topics.setState(number, 'open', undefined, true);
  }

  /** Makes a branch that undoes a merged pull request, and opens a pull request for it. */
  revert(number: number): number {
    const { title, change } = this.pull(number);
    const merged = this.code.log().get(change.mergedAs!)!;
    const files = change.fixed ? this.code.compare(change.fixed.base, change.fixed.head).files : this.code.changes(merged);
    const now = this.code.filesOf(change.into);
    // A file that nobody touched since goes back as it was; of the others only this change is taken out.
    const changes = Object.fromEntries(files.map(({ path, oldText, newText, status }) => [path, status === 'added' ? null : now.get(path) === newText ? oldText : (mergeTexts(newText, now.get(path) ?? '', oldText) ?? oldText)]));
    let branch = `revert-${number}`;
    while (this.code.isBranch(branch)) branch += '-again';
    this.code.createBranch(branch, change.into);
    this.code.commit(branch, { message: `Revert “${title}”`, changes, cause: 'pull request' });
    return this.create(branch, change.into, `Revert “${title}”`, `<p>Takes back #${number}.</p>`, { draft: false, reviewers: [] });
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
