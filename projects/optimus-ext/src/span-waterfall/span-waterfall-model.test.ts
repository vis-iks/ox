import { describe, expect, it } from 'vitest';
import { criticalPath, spanExtent, visibleRows } from './span-waterfall-model';

//  root 0–100
//   ├ a 5–40
//   │  └ a1 10–30
//   └ b 20–95
//      └ b1 30–60
const spans = [
  { id: 'b1', parentId: 'b', start: 30, duration: 30 },
  { id: 'root', parentId: null, start: 0, duration: 100 },
  { id: 'a', parentId: 'root', start: 5, duration: 35 },
  { id: 'b', parentId: 'root', start: 20, duration: 75 },
  { id: 'a1', parentId: 'a', start: 10, duration: 20 },
];

describe('span waterfall model', () => {
  it('flattens the tree depth-first and hides collapsed descendants', () => {
    expect(visibleRows(spans, new Set()).map((r) => `${r.span.id}:${r.depth}`)).toEqual(['root:0', 'a:1', 'a1:2', 'b:1', 'b1:2']);
    const rows = visibleRows(spans, new Set(['a']));
    expect(rows.map((r) => r.span.id)).toEqual(['root', 'a', 'b', 'b1']);
    expect(rows[1].expanded).toBe(false);
    expect(rows[1].hasChildren).toBe(true);
  });

  it('measures the extent and follows the last-finishing child', () => {
    expect(spanExtent(spans)).toEqual({ start: 0, end: 100 });
    expect([...criticalPath(spans)]).toEqual(['root', 'b', 'b1']);
  });

  it('treats spans with a missing parent as roots', () => {
    expect(visibleRows([{ id: 'x', parentId: 'gone', start: 0, duration: 1 }], new Set())[0].depth).toBe(0);
  });
});
