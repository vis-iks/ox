import { describe, expect, it } from 'vitest';
import { addDays, daysBetween } from 'optimus-ext/time-scale';
import { dependencyPath, dragDays, ganttHeader, ganttRange, ganttRows, ganttWidth, ganttX, lastDay, shiftTask } from './gantt-model';

const day0 = new Date(2026, 3, 6).getTime();
const task = { id: 't', start: day0, end: addDays(day0, 3) };

describe('gantt model', () => {
  it('groups rows behind headers and hides collapsed groups', () => {
    const tasks = [
      { id: 'a', group: 'Build', start: 0, end: 1 },
      { id: 'b', group: 'Launch', start: 0, end: 1 },
      { id: 'c', group: 'Build', start: 0, end: 1 },
      { id: 'd', start: 0, end: 1 },
    ];
    expect(ganttRows(tasks, new Set()).map((r) => r.key)).toEqual(['d', 'group:Build', 'a', 'c', 'group:Launch', 'b']);
    expect(ganttRows(tasks, new Set(['Build'])).map((r) => r.key)).toEqual(['d', 'group:Build', 'group:Launch', 'b']);
  });

  it('moves and resizes by whole days, keeping at least a day', () => {
    const moved = shiftTask(task, 'move', 2);
    expect(daysBetween(day0, moved.start)).toBe(2);
    expect(daysBetween(moved.start, moved.end)).toBe(3);
    expect(daysBetween(task.start, shiftTask(task, 'end', -10).end)).toBe(1);
    expect(daysBetween(shiftTask(task, 'start', 10).start, task.end)).toBe(1);
    expect(shiftTask({ ...task, milestone: true }, 'end', 1).start).toBe(addDays(day0, 1));
    expect(dragDays(50, 36)).toBe(1);
  });

  it('draws elbow arrows, going round when the successor starts early', () => {
    expect(dependencyPath({ x: 0, width: 10, y: 5 }, { x: 40, width: 10, y: 35 }, 30)).toBe('M10,5 H18 V35 H40');
    expect(dependencyPath({ x: 0, width: 50, y: 5 }, { x: 20, width: 10, y: 35 }, 30)).toBe('M50,5 H58 V20 H12 V35 H20');
  });

  it('pads the range to a unit boundary and puts times on the scale', () => {
    const range = ganttRange([{ start: day0, end: addDays(day0, 10) }], 'week', day0);
    expect(new Date(range.from).getDay()).toBe(1);
    expect(daysBetween(range.from, day0)).toBeGreaterThanOrEqual(7);
    expect(daysBetween(day0, range.to)).toBe(17);
    expect(ganttX(range.from, addDays(range.from, 2), 'week')).toBe(28);
    expect(ganttWidth(range, 'week')).toBe(daysBetween(range.from, range.to) * 14);
  });

  it('writes the scale as cells and bands from the labels it is given', () => {
    const range = { from: new Date(2026, 3, 27).getTime(), to: new Date(2026, 4, 12).getTime() };
    const { cells, bands } = ganttHeader(range, 'week', (t, kind) => (kind === 'band' ? String(new Date(t).getMonth()) : `w${new Date(t).getDate()}`));
    expect(cells.map((c) => c.label)).toEqual(['w27', 'w4', 'w11']);
    expect(cells[0].x).toBe(0);
    expect(cells[0].width).toBe(7 * 14);
    expect(bands.map((b) => b.label)).toEqual(['3', '4']);
    const days = ganttHeader(range, 'day', () => 'x').cells;
    expect(days.filter((c) => c.weekend)).toHaveLength(4);
  });

  it('knows the last day of a task, and of a milestone', () => {
    expect(lastDay(task)).toBe(addDays(day0, 2));
    expect(lastDay({ start: day0, end: day0 })).toBe(day0);
  });
});
