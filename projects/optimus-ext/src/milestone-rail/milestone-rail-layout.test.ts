import { milestoneLanes } from './milestone-rail-layout';

const DAY = 24 * 60 * 60 * 1000;

describe('milestone layout', () => {
  it('groups by lane, sorts by date, alternates sides and counts done', () => {
    const items = [
      { id: 'b', date: 10 * DAY, group: 'Web', state: 'planned' },
      { id: 'a', date: 2 * DAY, group: 'Web', state: 'done' },
      { id: 'c', date: 5 * DAY, group: 'API', state: 'at-risk' },
    ];
    const { lanes, today } = milestoneLanes(items, 6 * DAY);
    expect(lanes.map((lane) => lane.group)).toEqual(['Web', 'API']);
    expect(lanes[0].items.map((p) => [p.item.id, p.side])).toEqual([
      ['a', 'above'],
      ['b', 'below'],
    ]);
    expect(lanes[0].done).toBe(1);
    expect(lanes[0].items[0].at).toBeLessThan(today);
    expect(lanes[0].items[1].at).toBeGreaterThan(today);
    expect(lanes[0].items[1].at).toBeLessThan(1);
  });
});
