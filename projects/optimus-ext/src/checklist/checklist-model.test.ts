import { describe, expect, it } from 'vitest';
import { applyChecklistReorder, checklistProgress, childrenOf, dueState } from './checklist-model';

const items = [
  { id: 'a', text: 'A', done: true },
  { id: 'a1', text: 'A1', done: false, parentId: 'a' },
  { id: 'b', text: 'B', done: false },
  { id: 'a2', text: 'A2', done: true, parentId: 'a' },
  { id: 'c', text: 'C', done: false },
];

describe('checklist model', () => {
  it('lists children and counts progress over all items', () => {
    expect(childrenOf(items, null).map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(childrenOf(items, 'a').map((i) => i.id)).toEqual(['a1', 'a2']);
    expect(checklistProgress(items)).toEqual({ done: 2, total: 5, percent: 40 });
    expect(checklistProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it('tells the due state against today', () => {
    expect(dueState('2026-10-09', '2026-10-10')).toBe('overdue');
    expect(dueState('2026-10-10', '2026-10-10')).toBe('today');
    expect(dueState('2026-10-11', '2026-10-10')).toBe('upcoming');
    expect(dueState('2026-10-09', '2026-10-10', true)).toBeNull();
    expect(dueState(null, '2026-10-10')).toBeNull();
  });

  it('reorders siblings only', () => {
    const top = applyChecklistReorder(items, { id: 'c', fromIndex: 2, toIndex: 0, parentId: null });
    expect(top.map((i) => i.id)).toEqual(['c', 'a1', 'a', 'a2', 'b']);
    const sub = applyChecklistReorder(items, { id: 'a2', fromIndex: 1, toIndex: 0, parentId: 'a' });
    expect(sub.map((i) => i.id)).toEqual(['a', 'a2', 'b', 'a1', 'c']);
  });
});
