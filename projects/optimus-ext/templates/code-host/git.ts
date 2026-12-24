import { type DiffLine, diffLines, diffStats, splitLines } from 'optimus-ext/diff';
import type { Commit } from './model';

export type Log = ReadonlyMap<string, Commit>;
export type Files = ReadonlyMap<string, string>;
export interface FileChange {
  readonly path: string;
  readonly oldText: string;
  readonly newText: string;
  readonly status: 'added' | 'removed' | 'changed';
  readonly added: number;
  readonly removed: number;
}

/** Forty characters that look like a commit's address, always the same for the same text. */
export function shaOf(seed: string): string {
  let out = '';
  for (let part = 0; part < 5; part++) {
    let hash = 0x811c9dc5 ^ (part * 0x9e3779b1);
    for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 0x01000193);
    hash ^= hash >>> 15;
    out += (Math.imul(hash, 0x85ebca6b) >>> 0).toString(16).padStart(8, '0');
  }
  return out;
}

const snapshots = new WeakMap<Commit, Files>();
/** Every file as it was at a commit. */
export function filesAt(log: Log, sha: string): Files {
  const todo: Commit[] = [];
  let commit = log.get(sha);
  while (commit && !snapshots.has(commit)) {
    todo.push(commit);
    commit = log.get(commit.parents[0]);
  }
  let files: Files = commit ? snapshots.get(commit)! : new Map();
  for (const next of todo.reverse()) {
    const own = new Map(files);
    for (const [path, text] of Object.entries(next.changes)) text === null ? own.delete(path) : own.set(path, text);
    snapshots.set(next, (files = own));
  }
  return files;
}

/** A commit and all before it. */
export function reachable(log: Log, sha: string): ReadonlySet<string> {
  const seen = new Set<string>();
  const todo = [sha];
  for (let next = todo.pop(); next; next = todo.pop()) {
    if (seen.has(next) || !log.has(next)) continue;
    seen.add(next);
    todo.push(...log.get(next)!.parents);
  }
  return seen;
}

/** The commits of a branch, newest first; with a path only those that changed it, or something in that folder. */
export function historyOf(log: Log, sha: string, path?: string): readonly Commit[] {
  const inside = (own: string) => own === path || own.startsWith(`${path}/`);
  const all = [...reachable(log, sha)].map((own) => log.get(own)!).sort((a, b) => b.at.localeCompare(a.at));
  return path === undefined ? all : all.filter((commit) => commit.parents.length < 2 && Object.keys(commit.changes).some(inside));
}

/** What changed between two sets of files. */
export function changesBetween(before: Files, after: Files): readonly FileChange[] {
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((path) => before.get(path) !== after.get(path))
    .sort()
    .map((path) => {
      const [oldText, newText] = [before.get(path) ?? '', after.get(path) ?? ''];
      return { path, oldText, newText, status: !before.has(path) ? 'added' : !after.has(path) ? 'removed' : 'changed', ...diffStats(diffLines(oldText, newText)) };
    });
}

/** What one commit changed, against its first parent. */
export function changesOf(log: Log, commit: Commit): readonly FileChange[] {
  return changesBetween(commit.parents[0] ? filesAt(log, commit.parents[0]) : new Map(), filesAt(log, commit.sha));
}

/** The newest commit two branches share. */
export function mergeBase(log: Log, a: string, b: string): string {
  const other = reachable(log, b);
  return historyOf(log, a).find((commit) => other.has(commit.sha))?.sha ?? '';
}

export interface Comparison {
  readonly base: string;
  /** Only on `head`, oldest first. */
  readonly commits: readonly Commit[];
  readonly files: readonly FileChange[];
  readonly ahead: number;
  readonly behind: number;
}
/** What `head` has that `into` has not. */
export function compare(log: Log, into: string, head: string): Comparison {
  const base = mergeBase(log, into, head);
  const [mine, theirs] = [reachable(log, head), reachable(log, into)];
  const commits = historyOf(log, head).filter((commit) => !theirs.has(commit.sha)).reverse();
  return { base, commits, files: changesBetween(filesAt(log, base), filesAt(log, head)), ahead: commits.length, behind: [...theirs].filter((sha) => !mine.has(sha)).length };
}

/** For every line of a file, the commit it comes from. */
export function blame(log: Log, sha: string, path: string): readonly Commit[] {
  const commit = log.get(sha);
  if (!commit) return [];
  const [first, second] = commit.parents;
  const text = filesAt(log, sha).get(path) ?? '';
  if (!(path in commit.changes)) return blame(log, first, path);
  if (second && filesAt(log, second).get(path) === text) return blame(log, second, path);
  const before = first ? blame(log, first, path) : [];
  return diffLines(first ? (filesAt(log, first).get(path) ?? '') : '', text)
    .filter((line) => line.kind !== 'removed')
    .map((line) => (line.kind === 'same' ? before[line.oldLine! - 1] : commit));
}

/** Two changes to the same text put together, or `null` when both changed the same lines. */
export function mergeTexts(base: string, ours: string, theirs: string): string | null {
  if (ours === theirs || theirs === base) return ours;
  if (ours === base) return theirs;
  // Per line of the base: what each side made of it, and what it put in front of it.
  const read = (text: string) => {
    const slots: { before: string[]; kept: boolean }[] = Array.from({ length: splitLines(base).length + 1 }, () => ({ before: [], kept: true }));
    let at = 0;
    for (const line of diffLines(base, text) as readonly DiffLine[]) {
      if (line.kind === 'added') slots[at].before.push(line.text);
      else slots[at++].kept = line.kind === 'same';
    }
    return slots;
  };
  const [a, b, lines] = [read(ours), read(theirs), splitLines(base)];
  const out: string[] = [];
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i].before.join('\n'), b[i].before.join('\n')];
    if (x && y && x !== y) return null;
    if (!a[i].kept && !b[i].kept && a[i + 1].before.join('\n') !== b[i + 1].before.join('\n')) return null;
    if ((x && !b[i].kept && a[i].kept) || (y && !a[i].kept && b[i].kept)) return null;
    out.push(...(a[i].before.length ? a[i].before : b[i].before));
    if (i < lines.length && a[i].kept && b[i].kept) out.push(lines[i]);
  }
  return out.length ? `${out.join('\n')}\n` : '';
}

/** The files of `from` put into `into`: what changes there, and which files both changed on the same lines. */
export function mergeFiles(log: Log, into: string, from: string): { readonly changes: Readonly<Record<string, string | null>>; readonly conflicts: readonly string[] } {
  const base = filesAt(log, mergeBase(log, into, from));
  const [ours, theirs] = [filesAt(log, into), filesAt(log, from)];
  const changes: Record<string, string | null> = {};
  const conflicts: string[] = [];
  for (const { path } of changesBetween(base, theirs)) {
    if (ours.get(path) === theirs.get(path)) continue;
    if (ours.get(path) === base.get(path)) changes[path] = theirs.get(path) ?? null;
    else {
      const merged = ours.has(path) && theirs.has(path) ? mergeTexts(base.get(path) ?? '', ours.get(path)!, theirs.get(path)!) : null;
      if (merged === null) conflicts.push(path);
      else changes[path] = merged;
    }
  }
  return { changes, conflicts };
}
