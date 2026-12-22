import { describe, expect, it } from 'vitest';
import { anchorKey, anchorOf, diffLines, diffStats, pairLines, splitLines, wordHighlights, wordSegments } from './diff-lines';

/** Applies the script to rebuild both texts — the property every diff must have. */
function rebuild(lines: ReturnType<typeof diffLines>): { old: string[]; new: string[] } {
  return {
    old: lines.filter((l) => l.kind !== 'added').map((l) => l.text),
    new: lines.filter((l) => l.kind !== 'removed').map((l) => l.text),
  };
}

describe('diffLines', () => {
  it('finds nothing to change in equal texts', () => {
    const lines = diffLines('a\nb\nc', 'a\nb\nc');
    expect(lines.every((l) => l.kind === 'same')).toBe(true);
    expect(lines.map((l) => [l.oldLine, l.newLine])).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it('reports a changed line as removed then added', () => {
    expect(diffLines('a\nb\nc', 'a\nB\nc').map((l) => `${l.kind}:${l.text}`)).toEqual(['same:a', 'removed:b', 'added:B', 'same:c']);
  });

  it('handles empty sides', () => {
    expect(diffLines('', 'x\ny').map((l) => l.kind)).toEqual(['added', 'added']);
    expect(diffLines('x\ny', '').map((l) => l.kind)).toEqual(['removed', 'removed']);
    expect(diffLines('', '')).toEqual([]);
  });

  it('is minimal for the classic example', () => {
    const lines = diffLines('A\nB\nC\nA\nB\nB\nA', 'C\nB\nA\nB\nA\nC');
    const stats = diffStats(lines);
    expect(stats.added + stats.removed).toBe(5);
    expect(rebuild(lines)).toEqual({ old: ['A', 'B', 'C', 'A', 'B', 'B', 'A'], new: ['C', 'B', 'A', 'B', 'A', 'C'] });
  });

  it('rebuilds both sides from the script with right line numbers', () => {
    const before = 'replicas: 3\nimage: checkout:1.4.2\nport: 8080\nenv: prod\n';
    const after = 'replicas: 4\nimage: checkout:1.5.0\nport: 8080\nenv: prod\nprobe: /healthz\n';
    const lines = diffLines(before, after);
    expect(rebuild(lines)).toEqual({ old: splitLines(before), new: splitLines(after) });
    expect(lines.at(-1)).toEqual({ kind: 'added', text: 'probe: /healthz', oldLine: null, newLine: 5 });
    expect(diffStats(lines)).toEqual({ added: 3, removed: 2 });
  });
});

describe('pairLines', () => {
  it('pairs removals with additions for side-by-side', () => {
    const pairs = pairLines(diffLines('a\nb\nc', 'a\nB\nB2\nc'));
    expect(pairs.map((p) => [p.left?.text ?? null, p.right?.text ?? null])).toEqual([
      ['a', 'a'],
      ['b', 'B'],
      [null, 'B2'],
      ['c', 'c'],
    ]);
  });
});

describe('wordSegments', () => {
  it('marks only the words that differ', () => {
    const { old, new: next } = wordSegments('const timeout = 500;', 'const timeout = 2000;');
    expect(old).toEqual([
      { text: 'const timeout = ', changed: false },
      { text: '500', changed: true },
      { text: ';', changed: false },
    ]);
    expect(next.map((s) => s.text).join('')).toBe('const timeout = 2000;');
    expect(next.find((s) => s.changed)?.text).toBe('2000');
  });

  it('handles an insertion at the end', () => {
    const { old, new: next } = wordSegments('a b', 'a b c');
    expect(old).toEqual([{ text: 'a b', changed: false }]);
    expect(next).toEqual([
      { text: 'a b', changed: false },
      { text: ' c', changed: true },
    ]);
  });
});

describe('wordHighlights', () => {
  it('pairs the k-th removal with the k-th addition and skips full rewrites', () => {
    const lines = diffLines('keep\nconst timeout = 500;\nold words here', 'keep\nconst timeout = 2000;\ntotally different');
    const map = wordHighlights(lines);
    const removed = lines.find((l) => l.text === 'const timeout = 500;')!;
    expect(map.get(removed)?.find((s) => s.changed)?.text).toBe('500');
    expect(map.has(lines.find((l) => l.text === 'old words here')!)).toBe(false);
  });
});

describe('anchorOf', () => {
  it('attaches removed lines to the old side and the rest to the new side', () => {
    const lines = diffLines('a\nb', 'a\nc');
    expect(lines.map((l) => anchorKey(anchorOf(l)))).toEqual(['new:1', 'old:2', 'new:2']);
  });
});
