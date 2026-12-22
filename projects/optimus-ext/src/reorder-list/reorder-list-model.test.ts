import { describe, expect, it } from 'vitest';
import { applyReorder, invertReorder, keyboardTarget, moveIndex } from './reorder-list-model';

describe('reorder model', () => {
  it('moves an item and clamps the target', () => {
    expect(moveIndex(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveIndex(['a', 'b', 'c'], 2, 99)).toEqual(['a', 'b', 'c']);
    expect(moveIndex(['a', 'b', 'c'], 2, -1)).toEqual(['c', 'a', 'b']);
  });

  it('applies a move by id and undoes it with the inverse', () => {
    const list = ['a', 'b', 'c'].map((id) => ({ id }));
    const move = { id: 'a', fromIndex: 0, toIndex: 2 };
    const moved = applyReorder(list, move);
    expect(moved.map((x) => x.id)).toEqual(['b', 'c', 'a']);
    expect(applyReorder(moved, invertReorder(move)).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(applyReorder(list, { id: 'zz', fromIndex: 0, toIndex: 1 })).toEqual(list);
  });

  it('maps the Alt keys to a target index, null at the edges', () => {
    expect(keyboardTarget('ArrowUp', 1, 3)).toBe(0);
    expect(keyboardTarget('ArrowUp', 0, 3)).toBeNull();
    expect(keyboardTarget('ArrowDown', 2, 3)).toBeNull();
    expect(keyboardTarget('End', 0, 3)).toBe(2);
    expect(keyboardTarget('Home', 2, 3)).toBe(0);
    expect(keyboardTarget('x', 1, 3)).toBeNull();
  });
});
