/**
 * Line diff for `app-diff`: the shortest edit script between two texts (Myers' O(ND) algorithm),
 * as a list of kept, removed and added lines with their line numbers on each side. Pure.
 */

export type DiffKind = 'same' | 'removed' | 'added';

export interface DiffLine {
  readonly kind: DiffKind;
  readonly text: string;
  /** 1-based line number in the old text; `null` for an added line. */
  readonly oldLine: number | null;
  /** 1-based line number in the new text; `null` for a removed line. */
  readonly newLine: number | null;
}

/** The lines of a text, without the empty one a final newline would leave. */
export function splitLines(text: string): readonly string[] {
  if (text === '') return [];
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  return lines.at(-1) === '' ? lines.slice(0, -1) : lines;
}

/** The edit script turning `oldText` into `newText`, removals before additions within a change. */
export function diffLines(oldText: string, newText: string): readonly DiffLine[] {
  return diffSequences(splitLines(oldText), splitLines(newText));
}

/** The same edit script for two lists of lines you split yourself. */
export function diffSequences(a: readonly string[], b: readonly string[]): readonly DiffLine[] {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = false;
  for (let d = 0; d <= max && !found; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]) ? v[offset + k + 1] : v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) {
        found = true;
        break;
      }
    }
  }

  // Walk the trace back from (n, m) to (0, 0).
  const script: DiffLine[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d >= 0; d--) {
    const vd = trace[d];
    const k = x - y;
    const prevK = k === -d || (k !== d && vd[offset + k - 1] < vd[offset + k + 1]) ? k + 1 : k - 1;
    const prevX = d === 0 ? 0 : vd[offset + prevK];
    const prevY = d === 0 ? 0 : prevX - prevK;
    while (x > prevX && y > prevY) {
      script.push({ kind: 'same', text: a[x - 1], oldLine: x, newLine: y });
      x--;
      y--;
    }
    if (d === 0) break;
    if (x === prevX) script.push({ kind: 'added', text: b[y - 1], oldLine: null, newLine: y });
    else script.push({ kind: 'removed', text: a[x - 1], oldLine: x, newLine: null });
    x = prevX;
    y = prevY;
  }
  return reorder(script.reverse());
}

/** Within each run of changes, removals first, then additions — how people read a change. */
function reorder(lines: readonly DiffLine[]): readonly DiffLine[] {
  const out: DiffLine[] = [];
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];
  const flush = (): void => {
    out.push(...removed, ...added);
    removed = [];
    added = [];
  };
  for (const line of lines) {
    if (line.kind === 'same') {
      flush();
      out.push(line);
    } else if (line.kind === 'removed') removed.push(line);
    else added.push(line);
  }
  flush();
  return out;
}

/** A side-by-side row: the old line on the left, the new on the right, either may be empty. */
export interface DiffPair {
  readonly left: DiffLine | null;
  readonly right: DiffLine | null;
}

/** Pairs each run's removals with its additions, line by line, for a two-column view. */
export function pairLines(lines: readonly DiffLine[]): readonly DiffPair[] {
  const pairs: DiffPair[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.kind === 'same') {
      pairs.push({ left: line, right: line });
      i++;
      continue;
    }
    const removed: DiffLine[] = [];
    const added: DiffLine[] = [];
    while (i < lines.length && lines[i].kind === 'removed') removed.push(lines[i++]);
    while (i < lines.length && lines[i].kind === 'added') added.push(lines[i++]);
    for (let j = 0; j < Math.max(removed.length, added.length); j++) pairs.push({ left: removed[j] ?? null, right: added[j] ?? null });
  }
  return pairs;
}

export interface DiffStats {
  readonly added: number;
  readonly removed: number;
}

/** How many lines were added and removed in an edit script. */
export function diffStats(lines: readonly DiffLine[]): DiffStats {
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.kind === 'added') added++;
    else if (line.kind === 'removed') removed++;
  }
  return { added, removed };
}

/** A piece of a changed line: `changed` marks the words that differ from its counterpart. */
export interface DiffSegment {
  readonly text: string;
  readonly changed: boolean;
}

/** Words and the whitespace and punctuation between them, so a highlight never splits a word. */
function tokens(text: string): string[] {
  return text.match(/\w+|\s+|[^\w\s]/g) ?? [];
}

/**
 * Word-level highlights for a removed line and the added line that replaces it: the words they
 * share at the start and the end stay plain, the middle is marked changed on each side.
 */
export function wordSegments(oldText: string, newText: string): { readonly old: readonly DiffSegment[]; readonly new: readonly DiffSegment[] } {
  const a = tokens(oldText);
  const b = tokens(newText);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const split = (parts: string[]): DiffSegment[] =>
    [
      { text: parts.slice(0, start).join(''), changed: false },
      { text: parts.slice(start, parts.length - end).join(''), changed: true },
      { text: parts.slice(parts.length - end).join(''), changed: false },
    ].filter((segment) => segment.text !== '');
  return { old: split(a), new: split(b) };
}

/**
 * Word highlights for every changed line that has a counterpart (the k-th removal of a run with the
 * k-th addition). Lines without one are wholly new or gone and get no highlight. Nor does a pair
 * that shares less than half its text: that is a different line, not an edit of it, and marking
 * most of it says nothing.
 */
export function wordHighlights(lines: readonly DiffLine[]): ReadonlyMap<DiffLine, readonly DiffSegment[]> {
  const map = new Map<DiffLine, readonly DiffSegment[]>();
  for (const pair of pairLines(lines)) {
    if (pair.left?.kind !== 'removed' || pair.right?.kind !== 'added') continue;
    const segments = wordSegments(pair.left.text, pair.right.text);
    if (!similar(segments.old, Math.max(pair.left.text.length, pair.right.text.length))) continue;
    map.set(pair.left, segments.old);
    map.set(pair.right, segments.new);
  }
  return map;
}

function similar(segments: readonly DiffSegment[], longest: number): boolean {
  const kept = segments.filter((segment) => !segment.changed).reduce((sum, segment) => sum + segment.text.trim().length, 0);
  return longest > 0 && kept / longest >= 0.5;
}

/** A line of a diff by side and number: what a review comment is attached to. */
export interface DiffAnchor {
  /** `old` for a removed line, `new` for an added or unchanged one. */
  readonly side: 'old' | 'new';
  readonly line: number;
}

/** Where a comment on this line attaches. */
export function anchorOf(line: DiffLine): DiffAnchor {
  return line.kind === 'removed' ? { side: 'old', line: line.oldLine ?? 0 } : { side: 'new', line: line.newLine ?? 0 };
}

/** The anchor as one string (`new:12`), for a map or a `track` key. */
export function anchorKey(anchor: DiffAnchor): string {
  return `${anchor.side}:${anchor.line}`;
}
