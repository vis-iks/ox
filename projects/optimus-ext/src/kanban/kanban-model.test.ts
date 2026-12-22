import { describe, expect, it } from 'vitest';
import { applyKanbanMove, cardsByColumn, kanbanInitials, keyboardMove, moveToColumn, wipState } from './kanban-model';

const columns = [{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'Doing', wipLimit: 2 }, { id: 'done', title: 'Done' }];
const cards = [
  { id: 'a', columnId: 'todo', title: 'A' },
  { id: 'b', columnId: 'todo', title: 'B' },
  { id: 'c', columnId: 'doing', title: 'C' },
  { id: 'd', columnId: 'todo', title: 'D' },
];
const ids = (list: readonly { id: string; columnId: string }[], column: string) => list.filter((c) => c.columnId === column).map((c) => c.id);

describe('kanban model', () => {
  it('groups cards by column in order', () => {
    expect(cardsByColumn(columns, cards).get('todo')?.map((c) => c.id)).toEqual(['a', 'b', 'd']);
    expect(cardsByColumn(columns, cards).get('done')).toEqual([]);
  });

  it('applies moves within and between columns', () => {
    const within = applyKanbanMove(cards, { cardId: 'a', fromColumn: 'todo', toColumn: 'todo', fromIndex: 0, toIndex: 2 });
    expect(ids(within, 'todo')).toEqual(['b', 'd', 'a']);
    const across = applyKanbanMove(cards, { cardId: 'b', fromColumn: 'todo', toColumn: 'doing', fromIndex: 1, toIndex: 0 });
    expect(ids(across, 'doing')).toEqual(['b', 'c']);
    expect(ids(across, 'todo')).toEqual(['a', 'd']);
    const empty = applyKanbanMove(cards, { cardId: 'c', fromColumn: 'doing', toColumn: 'done', fromIndex: 0, toIndex: 5 });
    expect(ids(empty, 'done')).toEqual(['c']);
  });

  it('tells the WIP state', () => {
    expect(wipState(1, 2)).toBe('ok');
    expect(wipState(2, 2)).toBe('at');
    expect(wipState(3, 2)).toBe('over');
    expect(wipState(9, null)).toBe('none');
  });

  it('makes the keyboard moves, null at the edges', () => {
    expect(keyboardMove(columns, cards, 'b', 'up')).toEqual({ cardId: 'b', fromColumn: 'todo', toColumn: 'todo', fromIndex: 1, toIndex: 0 });
    expect(keyboardMove(columns, cards, 'a', 'up')).toBeNull();
    expect(keyboardMove(columns, cards, 'd', 'right')).toEqual({ cardId: 'd', fromColumn: 'todo', toColumn: 'doing', fromIndex: 2, toIndex: 1 });
    expect(keyboardMove(columns, cards, 'a', 'left')).toBeNull();
    expect(moveToColumn(columns, cards, 'a', 'done')).toEqual({ cardId: 'a', fromColumn: 'todo', toColumn: 'done', fromIndex: 0, toIndex: 0 });
    expect(moveToColumn(columns, cards, 'a', 'todo')).toBeNull();
  });

  it('writes initials for the default card', () => {
    expect(kanbanInitials('Robin Vermeulen')).toBe('RV');
    expect(kanbanInitials('noor')).toBe('N');
    expect(kanbanInitials('Jan van der Berg')).toBe('JB');
    expect(kanbanInitials('  ')).toBe('');
  });
});
