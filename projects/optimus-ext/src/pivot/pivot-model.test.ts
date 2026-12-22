import { heatRatio, pivot } from './pivot-model';

interface Rec {
  readonly team: string;
  readonly status: string;
  readonly points: number | null;
}

const RECORDS: readonly Rec[] = [
  { team: 'Platform', status: 'open', points: 3 },
  { team: 'Platform', status: 'open', points: 5 },
  { team: 'Platform', status: 'done', points: 8 },
  { team: 'Checkout', status: 'open', points: 1 },
  { team: 'Checkout', status: 'done', points: null },
];

describe('pivot', () => {
  it('counts records per cell with totals', () => {
    const result = pivot(RECORDS, { row: (r) => r.team, column: (r) => r.status, aggregate: 'count' });
    expect(result.rowKeys).toEqual(['Checkout', 'Platform']);
    expect(result.columnKeys).toEqual(['done', 'open']);
    expect(result.cells).toEqual([
      [1, 1],
      [1, 2],
    ]);
    expect(result.rowTotals).toEqual([2, 3]);
    expect(result.columnTotals).toEqual([2, 3]);
    expect(result.grandTotal).toBe(5);
    expect([result.min, result.max]).toEqual([1, 2]);
  });

  it('averages from raw values, not from cell averages, and skips nulls', () => {
    const result = pivot(RECORDS, { row: (r) => r.team, column: (r) => r.status, value: (r) => r.points, aggregate: 'avg', columnOrder: ['open', 'done'] });
    expect(result.columnKeys).toEqual(['open', 'done']);
    expect(result.cells).toEqual([
      [1, null],
      [4, 8],
    ]);
    expect(result.rowTotals[1]).toBeCloseTo(16 / 3);
    expect(result.grandTotal).toBeCloseTo(17 / 4);
    expect(result.counts[0]).toEqual([1, 1]);
  });

  it('sums, takes min and max', () => {
    const spec = { row: (r: Rec) => r.team, column: (r: Rec) => r.status, value: (r: Rec) => r.points };
    expect(pivot(RECORDS, { ...spec, aggregate: 'sum' }).grandTotal).toBe(17);
    expect(pivot(RECORDS, { ...spec, aggregate: 'min' }).grandTotal).toBe(1);
    expect(pivot(RECORDS, { ...spec, aggregate: 'max' }).columnTotals).toEqual([8, 5]);
  });

  it('handles no records', () => {
    const result = pivot([], { row: (r: Rec) => r.team, column: (r: Rec) => r.status, aggregate: 'count' });
    expect(result.rowKeys).toEqual([]);
    expect(result.grandTotal).toBeNull();
  });
});

describe('heatRatio', () => {
  it('scales between min and max', () => {
    expect(heatRatio(5, 0, 10)).toBe(0.5);
    expect(heatRatio(null, 0, 10)).toBe(0);
    expect(heatRatio(3, 3, 3)).toBe(0);
  });
});
