import { describe, expect, it } from 'vitest';
import { layoutForces } from './force-graph-layout';

const distance = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('layoutForces', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const links = [
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
  ];

  it('is deterministic', () => {
    expect([...layoutForces({ ids, links })]).toEqual([...layoutForces({ ids, links })]);
  });

  it('keeps linked nodes closer than unlinked ones and nothing on top of another', () => {
    const at = layoutForces({ ids, links });
    expect(distance(at.get('a')!, at.get('b')!)).toBeLessThan(distance(at.get('a')!, at.get('c')!));
    for (const x of ids) for (const y of ids) if (x < y) expect(distance(at.get(x)!, at.get(y)!)).toBeGreaterThan(20);
  });

  it('leaves pinned nodes where they are and places new nodes near a neighbour', () => {
    const previous = new Map([
      ['a', { x: 500, y: 500 }],
      ['b', { x: 600, y: 500 }],
    ]);
    const at = layoutForces({ ids: ['a', 'b', 'e'], links: [{ source: 'a', target: 'e' }], previous, pinned: new Set(['a']), energy: 0.3 });
    expect(at.get('a')).toEqual({ x: 500, y: 500 });
    expect(distance(at.get('e')!, at.get('a')!)).toBeLessThan(250);
  });
});

describe('layoutCircular and layoutLayers', () => {
  it('puts every node on one circle, evenly', async () => {
    const { layoutCircular } = await import('./force-graph-layout');
    const at = layoutCircular(['a', 'b', 'c', 'd']);
    const radii = [...at.values()].map((p) => Math.round(Math.hypot(p.x, p.y)));
    expect(new Set(radii).size).toBe(1);
  });

  it('layers by distance from the root, one row per distance', async () => {
    const { layoutLayers } = await import('./force-graph-layout');
    const at = layoutLayers(['a', 'b', 'c', 'd', 'x'], [{ source: 'a', target: 'b' }, { source: 'b', target: 'c' }, { source: 'a', target: 'd' }], 'a');
    expect(at.get('a')!.y).toBe(0);
    expect(at.get('b')!.y).toBe(at.get('d')!.y);
    expect(at.get('c')!.y).toBeGreaterThan(at.get('b')!.y);
    expect(at.has('x')).toBe(true);
  });
});
