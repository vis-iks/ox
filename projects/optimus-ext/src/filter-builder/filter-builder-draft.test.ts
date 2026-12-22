import { describe, expect, it } from 'vitest';
import { condition, formatQuery, group, parseQuery } from 'optimus-ext/query';
import { fromDraft, toDraft } from './filter-builder-draft';

describe('filter builder draft', () => {
  it('applies Match any as an OR group under the AND root', () => {
    const draft = group('or', [condition('status', 'done'), condition('priority', 'high'), condition('status', '')]);
    expect(formatQuery(fromDraft(draft))).toBe('status:done OR priority:high');
  });

  it('shows a typed OR query as Match any, and round-trips it', () => {
    const query = parseQuery('status:done OR priority:high');
    const draft = toDraft(query, 'id');
    expect(draft.join).toBe('or');
    expect(draft.children).toHaveLength(2);
    expect(formatQuery(fromDraft(draft))).toBe(formatQuery(query));
  });

  it('keeps Match all and nested groups as they are', () => {
    const query = parseQuery('(status:done OR status:todo) priority:high');
    expect(toDraft(query, 'id')).toEqual(query);
    expect(formatQuery(fromDraft(toDraft(query, 'id')))).toBe('(status:done OR status:todo) priority:high');
  });

  it('starts an empty query with one blank row of the first field', () => {
    expect(toDraft(group('and', []), 'id')).toEqual(group('and', [condition('id', '')]));
    expect(fromDraft(group('or', [condition('id', '')])).children).toHaveLength(0);
  });
});
