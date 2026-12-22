import { describe, expect, it } from 'vitest';
import { childPath, expandablePaths, flattenJson, jsonType, pathsToDepth } from './json-tree-model';

const DOC = { kind: 'Deployment', spec: { replicas: 3, containers: [{ image: 'checkout:1.5.0', 'cpu limit': null }] }, ready: true };

describe('flattenJson', () => {
  it('shows only the root when nothing is expanded', () => {
    const lines = flattenJson(DOC, new Set());
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ path: '$', type: 'object', size: 3, expanded: false });
  });

  it('lists expanded children with paths, depth and positions', () => {
    const lines = flattenJson(DOC, new Set(['$', '$.spec', '$.spec.containers', '$.spec.containers[0]']));
    expect(lines.map((l) => l.path)).toEqual([
      '$',
      '$.kind',
      '$.spec',
      '$.spec.replicas',
      '$.spec.containers',
      '$.spec.containers[0]',
      '$.spec.containers[0].image',
      '$.spec.containers[0]["cpu limit"]',
      '$.ready',
    ]);
    expect(lines[3]).toMatchObject({ depth: 2, type: 'number', position: 1, siblings: 2, parentPath: '$.spec' });
    expect(lines[7].type).toBe('null');
  });

  it('collects expandable paths for expand all and by depth', () => {
    expect([...expandablePaths(DOC)]).toEqual(['$', '$.spec', '$.spec.containers', '$.spec.containers[0]']);
    expect([...pathsToDepth(DOC, 2)]).toEqual(['$', '$.spec']);
  });

  it('types and paths values', () => {
    expect(jsonType([])).toBe('array');
    expect(jsonType(1)).toBe('number');
    expect(childPath('$', 'a-b')).toBe('$["a-b"]');
  });
});
