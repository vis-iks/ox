import { Injectable, computed, inject, signal } from '@angular/core';
import { BRANCHES, GONE, LOG, RELEASES } from './data-code';
import { type Comparison, type FileChange, type Files, changesOf, compare, filesAt, historyOf, mergeFiles, shaOf } from './git';
import { type Branch, type Commit, ME, type Release, type RunCause } from './model';
import { Repo } from './repo';
import { Runs } from './runs';

export interface NewCommit {
  readonly message: string;
  readonly body?: string;
  readonly changes: Readonly<Record<string, string | null>>;
  /** The branch that is merged in with it. */
  readonly second?: string;
  readonly cause?: RunCause;
}

/** The commits, branches and releases. In a real app every method here is a call to your server. */
@Injectable()
export class Code {
  private readonly repo = inject(Repo);
  private readonly runs = inject(Runs);
  readonly log = signal<ReadonlyMap<string, Commit>>(LOG);
  readonly branches = signal<readonly Branch[]>(BRANCHES);
  /** Deleted branches, to bring back. */
  readonly gone = signal<readonly Branch[]>(GONE);
  readonly releases = signal<readonly Release[]>(RELEASES);
  readonly main = signal('main');
  /** The branch, tag or commit you are looking at. */
  readonly ref = computed(() => this.repo.place().ref ?? this.main());
  readonly files = computed<Files>(() => this.filesOf(this.ref()));
  private readonly comparisons = new Map<string, Comparison>();

  /** The commit a branch, a tag or a sha stands for. */
  head(ref: string): string {
    return this.branches().find((branch) => branch.name === ref)?.head ?? this.releases().find((release) => release.tag === ref)?.sha ?? (this.log().has(ref) ? ref : this.gone().find((branch) => branch.name === ref)?.head) ?? '';
  }
  isBranch(ref: string): boolean {
    return this.branches().some((branch) => branch.name === ref);
  }
  filesOf(ref: string): Files {
    return filesAt(this.log(), this.head(ref));
  }
  commits(ref: string, path?: string): readonly Commit[] {
    return historyOf(this.log(), this.head(ref), path);
  }
  changes(commit: Commit): readonly FileChange[] {
    return changesOf(this.log(), commit);
  }
  /** What one branch has that the other has not; kept, since commits never change. */
  compare(into: string, from: string): Comparison {
    const [base, head] = [this.head(into), this.head(from)];
    const key = `${base} ${head}`;
    if (!this.comparisons.has(key)) this.comparisons.set(key, compare(this.log(), base, head));
    return this.comparisons.get(key)!;
  }
  conflicts(into: string, from: string): readonly string[] {
    return mergeFiles(this.log(), this.head(into), this.head(from)).conflicts;
  }

  /** Adds a commit to a branch, and starts its checks. */
  commit(branch: string, { message, body, changes, second, cause = 'push' }: NewCommit): Commit {
    const at = new Date().toISOString();
    const parents = [this.head(branch), ...(second ? [this.head(second)] : [])];
    const commit: Commit = { sha: shaOf(`${branch}${at}${message}${this.log().size}`), parents, author: ME, at, message, body, changes };
    this.log.update((log) => new Map(log).set(commit.sha, commit));
    this.branches.update((all) => all.map((own) => (own.name === branch ? { ...own, head: commit.sha } : own)));
    this.runs.start('Checks', cause, branch, commit.sha, message, this.filesOf(branch));
    return commit;
  }

  /** `null` when the name is free and fits, else what is wrong with it. */
  nameProblem(name: string): string | null {
    if (!/^[\w][\w./-]*$/.test(name)) return 'Use letters, numbers, dashes and slashes, without spaces.';
    return this.isBranch(name) || this.releases().some(({ tag }) => tag === name) ? 'This name is taken.' : null;
  }
  createBranch(name: string, from: string): void {
    const head = this.head(from);
    this.branches.update((all) => [...all, { name, head }]);
  }
  deleteBranch(name: string): void {
    const branch = this.branches().find((own) => own.name === name)!;
    this.branches.update((all) => all.filter((own) => own !== branch));
    this.gone.update((all) => [branch, ...all]);
    if (this.repo.place().ref === name) this.repo.go({ tab: 'code' });
    this.repo.say(`Branch ${name} is deleted`, () => this.restoreBranch(name));
  }
  restoreBranch(name: string): void {
    const branch = this.gone().find((own) => own.name === name);
    if (!branch) return;
    this.gone.update((all) => all.filter((own) => own !== branch));
    this.branches.update((all) => [...all, branch]);
    this.repo.say(`Branch ${name} is back`);
  }

  release(release: Omit<Release, 'sha' | 'author' | 'at'>, target: string): void {
    const sha = this.head(target);
    this.releases.update((all) => [{ ...release, sha, author: ME, at: new Date().toISOString() }, ...all]);
    this.runs.start('Release', 'push', release.tag, sha, release.title);
  }
  removeRelease(tag: string): void {
    const release = this.releases().find((own) => own.tag === tag)!;
    this.releases.update((all) => all.filter((own) => own !== release));
    this.repo.say(`Release ${tag} is deleted`, () => this.releases.update((all) => [...all, release].sort((a, b) => b.at.localeCompare(a.at))));
  }
}
