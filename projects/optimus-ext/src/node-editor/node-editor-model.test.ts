import { describe, expect, it } from 'vitest';
import { type NodeGraphModel, type NodeKind, addNode, connect, connectRefusal, freeSpot, moveNode, nextNodeId, removeNode, validate } from './node-editor-model';

const KINDS: NodeKind[] = [
  { kind: 'trigger', label: 'Trigger', icon: 'pi-bolt', input: false, output: true },
  { kind: 'action', label: 'Action', icon: 'pi-play', input: true, output: true },
  { kind: 'end', label: 'End', icon: 'pi-flag', input: true, output: false },
];

const base: NodeGraphModel = {
  nodes: [
    { id: 'node-1', kind: 'trigger', label: 'Low stock', x: 0, y: 0 },
    { id: 'node-2', kind: 'action', label: 'Create task', x: 200, y: 0 },
    { id: 'node-3', kind: 'end', label: 'Done', x: 400, y: 0 },
  ],
  edges: [{ id: 'node-1->node-2', from: 'node-1', to: 'node-2' }],
};

describe('node graph edits', () => {
  it('adds a node with the next free id and moves it', () => {
    expect(nextNodeId(base)).toBe('node-4');
    const added = addNode(base, KINDS[1], { x: 10.4, y: 20.6 });
    expect(added.nodes.at(-1)).toEqual({ id: 'node-4', kind: 'action', label: 'Action', x: 10, y: 21 });
    expect(moveNode(added, 'node-4', 50, 60).nodes.at(-1)).toMatchObject({ x: 50, y: 60 });
    expect(base.nodes).toHaveLength(3);
  });

  it('refuses impossible connections and connects valid ones', () => {
    expect(connectRefusal(base, KINDS, 'node-2', 'node-2')).toBe('self');
    expect(connectRefusal(base, KINDS, 'node-1', 'node-2')).toBe('duplicate');
    expect(connectRefusal(base, KINDS, 'node-3', 'node-2')).toBe('noOutput');
    expect(connectRefusal(base, KINDS, 'node-2', 'node-1')).toBe('noInput');
    expect(connectRefusal(base, KINDS, 'node-2', 'nope')).toBe('missing');
    expect(connect(base, KINDS, 'node-2', 'node-3').edges).toHaveLength(2);
    expect(connect(base, KINDS, 'node-3', 'node-2')).toBe(base);
  });

  it('removes a node with its edges', () => {
    const removed = removeNode(base, 'node-2');
    expect(removed.nodes.map((node) => node.id)).toEqual(['node-1', 'node-3']);
    expect(removed.edges).toEqual([]);
  });

  it('reports unconnected nodes and cycles', () => {
    expect(validate(base)).toEqual([{ kind: 'unconnected', nodeId: 'node-3' }]);
    const looped: NodeGraphModel = {
      nodes: [...base.nodes, { id: 'node-4', kind: 'action', label: 'Retry', x: 0, y: 100 }],
      edges: [...base.edges, { id: 'a', from: 'node-2', to: 'node-4' }, { id: 'b', from: 'node-4', to: 'node-2' }, { id: 'c', from: 'node-2', to: 'node-3' }],
    };
    expect(validate(looped)).toEqual([{ kind: 'cycle', nodeIds: ['node-2', 'node-4', 'node-2'] }]);
  });

  it('finds a spot that overlaps no node', () => {
    const spot = freeSpot(base, { x: 0, y: 0 });
    expect(base.nodes.some((node) => Math.abs(node.x - spot.x) < 168 && Math.abs(node.y - spot.y) < 52)).toBe(false);
  });
});
