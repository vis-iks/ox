import { type CalendarZoom, DAY, PX_PER_DAY, addDays, calendarTicks, daysBetween, startOfDay, startOfUnit } from 'optimus-ext/time-scale';

/**
 * The model of `ox-gantt`, pure functions with no Angular: the chart's range and scale, the rows
 * (group headers and tasks, groups collapsible), the elbow path of a dependency arrow, and how a
 * drag or a key press moves or resizes a bar, snapped to whole days. The time maths is in
 * `optimus-ext/time-scale`.
 */

/** What the model needs of a task: dates (epoch ms; `end` exclusive), an optional group, a milestone flag. */
export interface GanttTaskLike {
  readonly id: string;
  readonly group?: string | null;
  readonly start: number;
  readonly end: number;
  readonly milestone?: boolean;
}

/** One row of the chart: a group header, or a task. */
export type GanttRow<T extends GanttTaskLike> =
  | { readonly kind: 'group'; readonly key: string; readonly group: string; readonly count: number; readonly collapsed: boolean }
  | { readonly kind: 'task'; readonly key: string; readonly task: T };

/** Rows in input order, a header before each group's first task; tasks of collapsed groups left out. */
export function ganttRows<T extends GanttTaskLike>(tasks: readonly T[], collapsed: ReadonlySet<string>): GanttRow<T>[] {
  const groups = new Map<string, T[]>();
  const loose: T[] = [];
  for (const task of tasks) {
    if (!task.group) {
      loose.push(task);
      continue;
    }
    const list = groups.get(task.group);
    if (list) list.push(task);
    else groups.set(task.group, [task]);
  }
  const rows: GanttRow<T>[] = loose.map((task) => ({ kind: 'task', key: task.id, task }));
  for (const [group, list] of groups) {
    const isCollapsed = collapsed.has(group);
    rows.push({ kind: 'group', key: `group:${group}`, group, count: list.length, collapsed: isCollapsed });
    if (!isCollapsed) for (const task of list) rows.push({ kind: 'task', key: task.id, task });
  }
  return rows;
}

/** What a drag changes: both ends, only the start or only the end. */
export type DragMode = 'move' | 'start' | 'end';

/**
 * `task`'s new dates after moving by `days`: `move` shifts both ends, `start`/`end` move one end,
 * never past the other (a task lasts at least one day; a milestone only moves).
 */
export function shiftTask(task: GanttTaskLike, mode: DragMode, days: number): { start: number; end: number } {
  if (days === 0) return { start: task.start, end: task.end };
  if (task.milestone || mode === 'move') return { start: addDays(task.start, days), end: addDays(task.end, days) };
  if (mode === 'start') {
    const limit = daysBetween(task.start, task.end) - 1;
    return { start: addDays(task.start, Math.min(days, limit)), end: task.end };
  }
  const limit = -(daysBetween(task.start, task.end) - 1);
  return { start: task.start, end: addDays(task.end, Math.max(days, limit)) };
}

/** A pointer drag of `dx` px as whole days at `pxPerDay`. */
export function dragDays(dx: number, pxPerDay: number): number {
  return Math.round(dx / pxPerDay);
}

/** A bar's place in the chart, for the arrows. */
export interface BarBox {
  readonly x: number;
  readonly width: number;
  /** The row's vertical centre. */
  readonly y: number;
}

/**
 * An elbow arrow from the end of `from` to the start of `to`: out to the right, down to the
 * successor's row, in from the left. When the successor starts before the predecessor ends the
 * arrow goes round, through the gap between the rows.
 */
export function dependencyPath(from: BarBox, to: BarBox, rowHeight: number): string {
  const gap = 8;
  const x1 = from.x + from.width;
  const x2 = to.x;
  if (x2 - x1 >= gap * 2) {
    const mid = x1 + gap;
    return `M${x1},${from.y} H${mid} V${to.y} H${x2}`;
  }
  const between = from.y + (to.y > from.y ? rowHeight / 2 : -rowHeight / 2);
  return `M${x1},${from.y} H${x1 + gap} V${between} H${x2 - gap} V${to.y} H${x2}`;
}

/** Days of room the chart keeps before the first and after the last task, per zoom. */
export const GANTT_PAD_DAYS: Readonly<Record<CalendarZoom, number>> = { day: 3, week: 7, month: 21, quarter: 45 };

/** The chart's first and last instant: every task and today, padded, starting on a unit boundary. */
export function ganttRange(tasks: readonly { readonly start: number; readonly end: number }[], zoom: CalendarZoom, today: number): { readonly from: number; readonly to: number } {
  const pad = GANTT_PAD_DAYS[zoom];
  const day = startOfDay(today);
  const min = Math.min(day, ...tasks.map((task) => task.start));
  const max = Math.max(day, ...tasks.map((task) => task.end));
  return { from: startOfUnit(addDays(min, -pad), zoom), to: addDays(max, pad) };
}

/** The x (px) of time `t` in a chart that starts at `from`: whole days plus the time of day. */
export function ganttX(from: number, t: number, zoom: CalendarZoom): number {
  const pxPerDay = PX_PER_DAY[zoom];
  return daysBetween(from, t) * pxPerDay + ((t - startOfDay(t)) / DAY) * pxPerDay;
}

/** The chart's width in px. */
export function ganttWidth(range: { readonly from: number; readonly to: number }, zoom: CalendarZoom): number {
  return Math.ceil(daysBetween(range.from, range.to) * PX_PER_DAY[zoom]);
}

/** A cell of the scale: the zoom's unit with its place, label and whether it is a weekend day. */
export interface GanttCell {
  readonly t: number;
  readonly x: number;
  readonly width: number;
  readonly label: string;
  readonly weekend: boolean;
}
/** A coarser band above the cells (a month, a year) made of the cells with the same label. */
export interface GanttBand {
  readonly key: string;
  readonly x: number;
  readonly width: number;
  readonly label: string;
}

/**
 * The scale's cells and the bands above them. `label(t, 'cell' | 'band')` writes the text (so the
 * caller decides the language); quarter cells are labelled `Q1` to `Q4` by `label` as well.
 */
export function ganttHeader(range: { readonly from: number; readonly to: number }, zoom: CalendarZoom, label: (t: number, kind: 'cell' | 'band') => string): { readonly cells: readonly GanttCell[]; readonly bands: readonly GanttBand[] } {
  const width = ganttWidth(range, zoom);
  const ticks = calendarTicks(range.from, range.to, zoom).filter((t) => t >= range.from);
  const cells = ticks.map((t, i) => {
    const x = ganttX(range.from, t, zoom);
    const next = i + 1 < ticks.length ? ganttX(range.from, ticks[i + 1], zoom) : width;
    const day = new Date(t).getDay();
    return { t, x, width: next - x, label: label(t, 'cell'), weekend: zoom === 'day' && (day === 0 || day === 6) };
  });
  const bands: { key: string; x: number; width: number; label: string }[] = [];
  for (const cell of cells) {
    const text = label(cell.t, 'band');
    const last = bands[bands.length - 1];
    if (last && last.label === text) last.width += cell.width;
    else bands.push({ key: `${cell.t}`, x: cell.x, width: cell.width, label: text });
  }
  return { cells, bands };
}

/** The last day a task covers (`end` is exclusive; a milestone is its own last day). */
export function lastDay(task: { readonly start: number; readonly end: number }): number {
  return task.end > task.start ? addDays(task.end, -1) : task.start;
}
