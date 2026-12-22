import { applyMove, expandableIds, expandableSiblingIds, filterTree, findNode, isDescendant, type OxTreeNode, planDrop, planKeyMove, toggleTreeSelection, treeRangeSelection, typeAheadIndex, validMove, visibleRows } from './tree-model';

const TREE: readonly OxTreeNode[] = [
  {
    id: 'db',
    label: 'warehouse',
    children: [
      { id: 'orders', label: 'orders', children: [{ id: 'orders.id', label: 'id' }, { id: 'orders.total', label: 'total' }] },
      { id: 'customers', label: 'customers', children: [{ id: 'customers.email', label: 'email' }] },
      { id: 'lazy', label: 'events', hasChildren: true },
    ],
  },
  { id: 'other', label: 'analytics', children: [{ id: 'kpi', label: 'kpi_daily' }] },
];

describe('visibleRows', () => {
  it('shows only top level when nothing is expanded', () => {
    const rows = visibleRows(TREE, new Set());
    expect(rows.map((row) => row.node.id)).toEqual(['db', 'other']);
    expect(rows[0]).toMatchObject({ level: 1, position: 1, setSize: 2, expandable: true, expanded: false });
  });

  it('walks expanded nodes depth first with levels and positions', () => {
    const rows = visibleRows(TREE, new Set(['db', 'orders']));
    expect(rows.map((row) => `${row.level}:${row.node.id}`)).toEqual(['1:db', '2:orders', '3:orders.id', '3:orders.total', '2:customers', '2:lazy', '1:other']);
    expect(rows[1]).toMatchObject({ parentId: 'db', position: 1, setSize: 3 });
  });

  it('treats a node with unloaded children as expandable', () => {
    const lazy = visibleRows(TREE, new Set(['db'])).find((row) => row.node.id === 'lazy');
    expect(lazy?.expandable).toBe(true);
  });
});

describe('filterTree', () => {
  it('keeps ancestors of a match and drops the rest', () => {
    const filtered = filterTree(TREE, 'EMAIL');
    expect(filtered.map((node) => node.id)).toEqual(['db']);
    expect(filtered[0].children?.map((node) => node.id)).toEqual(['customers']);
    expect(filtered[0].children?.[0].children?.map((node) => node.id)).toEqual(['customers.email']);
  });

  it('keeps the whole subtree of a matching node', () => {
    const filtered = filterTree(TREE, 'orders');
    expect(filtered[0].children?.[0].children?.length).toBe(2);
  });

  it('finds a node by its keywords too', () => {
    const nodes: readonly OxTreeNode[] = [{ id: 'a', label: 'Dock 1', keywords: 'CAM-014' }, { id: 'b', label: 'Dock 2' }];
    expect(filterTree(nodes, 'cam-0').map((node) => node.id)).toEqual(['a']);
  });

  it('returns everything for an empty query and nothing for no match', () => {
    expect(filterTree(TREE, '  ')).toBe(TREE);
    expect(filterTree(TREE, 'zzz')).toEqual([]);
  });

  it('lists loaded parents for auto-expanding a filtered tree', () => {
    expect(expandableIds(filterTree(TREE, 'email'))).toEqual(['db', 'customers']);
  });
});

describe('typeAheadIndex', () => {
  const rows = visibleRows(TREE, new Set(['db']));

  it('finds the next label with the prefix, wrapping around', () => {
    expect(typeAheadIndex(rows, 0, 'c')).toBe(2);
    expect(typeAheadIndex(rows, 4, 'w')).toBe(0);
  });

  it('stays on the current row while a longer prefix still matches it', () => {
    expect(typeAheadIndex(rows, 2, 'cu')).toBe(2);
  });

  it('returns -1 without a match', () => {
    expect(typeAheadIndex(rows, 0, 'x')).toBe(-1);
  });
});

describe('expandableSiblingIds and findNode', () => {
  it('lists the siblings * expands', () => {
    const rows = visibleRows(TREE, new Set(['db']));
    expect(expandableSiblingIds(rows, rows[1])).toEqual(['orders', 'customers', 'lazy']);
  });

  it('finds a nested node', () => {
    expect(findNode(TREE, 'orders.total')?.label).toBe('total');
    expect(findNode(TREE, 'nope')).toBeUndefined();
  });
});

// a
// ├ a1
// │ └ a1x
// └ a2
// b
// c
const SHAPES: readonly OxTreeNode[] = [
  { id: 'a', label: 'A', children: [{ id: 'a1', label: 'A1', children: [{ id: 'a1x', label: 'A1x' }] }, { id: 'a2', label: 'A2' }] },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'C' },
];
const NONE = new Set<string>();
const shape = (nodes: readonly OxTreeNode[]): string => nodes.map((node) => (node.children?.length ? `${node.id}(${shape(node.children)})` : node.id)).join(' ');

describe('planDrop', () => {
  it('puts a node before or after a sibling, counting without the node itself', () => {
    expect(planDrop(SHAPES, 'c', 'a', 'before', NONE)).toEqual({ id: 'c', parentId: null, index: 0 });
    expect(planDrop(SHAPES, 'a', 'b', 'after', NONE)).toEqual({ id: 'a', parentId: null, index: 1 });
    expect(planDrop(SHAPES, 'a', 'c', 'after', NONE)).toEqual({ id: 'a', parentId: null, index: 2 });
  });

  it('moves across levels', () => {
    expect(planDrop(SHAPES, 'b', 'a2', 'before', NONE)).toEqual({ id: 'b', parentId: 'a', index: 1 });
    expect(planDrop(SHAPES, 'a1x', 'c', 'before', NONE)).toEqual({ id: 'a1x', parentId: null, index: 2 });
  });

  it('nests inside a node at the end of its children', () => {
    expect(planDrop(SHAPES, 'c', 'a', 'inside', NONE)).toEqual({ id: 'c', parentId: 'a', index: 2 });
    expect(planDrop(SHAPES, 'c', 'b', 'inside', NONE)).toEqual({ id: 'c', parentId: 'b', index: 0 });
  });

  it('after an open node with children means its first child', () => {
    expect(planDrop(SHAPES, 'c', 'a', 'after', new Set(['a']))).toEqual({ id: 'c', parentId: 'a', index: 0 });
    expect(planDrop(SHAPES, 'c', 'a', 'after', NONE)).toEqual({ id: 'c', parentId: null, index: 1 });
  });

  it('refuses a drop into the node itself or its own subtree', () => {
    expect(planDrop(SHAPES, 'a', 'a', 'inside', NONE)).toBeNull();
    expect(planDrop(SHAPES, 'a', 'a1', 'inside', NONE)).toBeNull();
    expect(planDrop(SHAPES, 'a', 'a1x', 'before', NONE)).toBeNull();
    expect(planDrop(SHAPES, 'a', 'a2', 'after', NONE)).toBeNull();
  });

  it('drops a move that changes nothing', () => {
    expect(planDrop(SHAPES, 'b', 'a', 'after', NONE)).toBeNull();
    expect(planDrop(SHAPES, 'b', 'c', 'before', NONE)).toBeNull();
    expect(planDrop(SHAPES, 'a2', 'a', 'inside', NONE)).toBeNull();
  });
});

describe('planKeyMove', () => {
  it('moves up and down among siblings, not past the ends', () => {
    expect(planKeyMove(SHAPES, 'b', 'up')).toEqual({ id: 'b', parentId: null, index: 0 });
    expect(planKeyMove(SHAPES, 'b', 'down')).toEqual({ id: 'b', parentId: null, index: 2 });
    expect(planKeyMove(SHAPES, 'a', 'up')).toBeNull();
    expect(planKeyMove(SHAPES, 'c', 'down')).toBeNull();
  });

  it('nests under the previous sibling (at its end) and outdents to just after the parent', () => {
    expect(planKeyMove(SHAPES, 'b', 'in')).toEqual({ id: 'b', parentId: 'a', index: 2 });
    expect(planKeyMove(SHAPES, 'a', 'in')).toBeNull();
    expect(planKeyMove(SHAPES, 'a1x', 'out')).toEqual({ id: 'a1x', parentId: 'a', index: 1 });
    expect(planKeyMove(SHAPES, 'a2', 'out')).toEqual({ id: 'a2', parentId: null, index: 1 });
    expect(planKeyMove(SHAPES, 'b', 'out')).toBeNull();
  });
});

describe('validMove, isDescendant and applyMove', () => {
  it('knows descendants', () => {
    expect(isDescendant(SHAPES, 'a', 'a1x')).toBe(true);
    expect(isDescendant(SHAPES, 'a', 'a')).toBe(false);
    expect(isDescendant(SHAPES, 'b', 'a1')).toBe(false);
  });

  it('refuses unknown nodes and parents, clamps the index', () => {
    expect(validMove(SHAPES, { id: 'zz', parentId: null, index: 0 })).toBeNull();
    expect(validMove(SHAPES, { id: 'b', parentId: 'zz', index: 0 })).toBeNull();
    expect(validMove(SHAPES, { id: 'a1', parentId: 'a1x', index: 0 })).toBeNull();
    expect(validMove(SHAPES, { id: 'a', parentId: null, index: 99 })).toEqual({ id: 'a', parentId: null, index: 2 });
  });

  it('applies a move to the nodes', () => {
    expect(shape(applyMove(SHAPES, { id: 'c', parentId: null, index: 0 }))).toBe('c a(a1(a1x) a2) b');
    expect(shape(applyMove(SHAPES, { id: 'a1', parentId: 'b', index: 0 }))).toBe('a(a2) b(a1(a1x)) c');
    expect(shape(applyMove(SHAPES, { id: 'a2', parentId: null, index: 1 }))).toBe('a(a1(a1x)) a2 b c');
  });

  it('a planned drop applied lands where the line was drawn', () => {
    const move = planDrop(SHAPES, 'c', 'a1', 'after', NONE);
    expect(move).not.toBeNull();
    expect(shape(applyMove(SHAPES, move!))).toBe('a(a1(a1x) c a2) b');
  });
});

describe('toggleTreeSelection and treeRangeSelection', () => {
  it('adds and takes out, up to the limit', () => {
    expect(toggleTreeSelection(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleTreeSelection(['a', 'b'], 'a', 2)).toEqual(['b']);
    const full = ['a', 'b'];
    expect(toggleTreeSelection(full, 'c', 2)).toBe(full);
  });

  it('takes the visible rows between two, either way, from the first pick when there is a limit', () => {
    const rows = visibleRows([{ id: '1', label: '1' }, { id: '2', label: '2', selectable: false }, { id: '3', label: '3' }, { id: '4', label: '4', disabled: true }, { id: '5', label: '5' }], NONE);
    expect(treeRangeSelection(rows, '1', '5')).toEqual(['1', '3', '5']);
    expect(treeRangeSelection(rows, '5', '1')).toEqual(['1', '3', '5']);
    expect(treeRangeSelection(rows, '1', '5', 2)).toEqual(['1', '3']);
    expect(treeRangeSelection(rows, '5', '1', 2)).toEqual(['3', '5']);
    expect(treeRangeSelection(rows, 'gone', '1')).toBeNull();
  });
});
