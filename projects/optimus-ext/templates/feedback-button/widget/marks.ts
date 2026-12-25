import type { Box, Mark, Point, Tone } from './model';

/** Sums about what is drawn on a picture. */
export const TONES: readonly { readonly value: Tone; readonly label: string; readonly color: string }[] = [
  { value: 'red', label: 'Red', color: 'var(--p-red-500)' },
  { value: 'amber', label: 'Yellow', color: 'var(--p-amber-400)' },
  { value: 'green', label: 'Green', color: 'var(--p-green-500)' },
  { value: 'blue', label: 'Blue', color: 'var(--p-blue-500)' },
];
export const colourOf = (tone: Tone): string => TONES.find(({ value }) => value === tone)!.color;
export const TYPE_NAMES: Readonly<Record<Mark['type'], string>> = { box: 'Box', hide: 'Hidden part', arrow: 'Arrow', pen: 'Line', text: 'Text', number: 'Number' };

/** Two corners in any order, as a box. */
export const boxOf = (a: Point, b: Point): Box => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) });
/** How thick a line is on a picture of this width, so it looks the same on a small and a large one. */
export const lineWidth = (width: number): number => Math.max(2, width / 360);

/** The room a mark takes. `line` is the width of a line on this picture. */
export function boundsOf(mark: Mark, line: number): Box {
  switch (mark.type) {
    case 'box':
    case 'hide': return mark;
    case 'arrow': return boxOf(mark.from, mark.to);
    case 'pen': {
      const [xs, ys] = [mark.points.map(({ x }) => x), mark.points.map(({ y }) => y)];
      return boxOf({ x: Math.min(...xs), y: Math.min(...ys) }, { x: Math.max(...xs), y: Math.max(...ys) });
    }
    case 'text': return { x: mark.at.x, y: mark.at.y - line * 6, width: Math.max(mark.text.length, 1) * line * 4.2 + line * 4, height: line * 12 };
    case 'number': return { x: mark.at.x - line * 6, y: mark.at.y - line * 6, width: line * 12, height: line * 12 };
  }
}
const plus = ({ x, y }: Point, by: Point): Point => ({ x: x + by.x, y: y + by.y });
export function moved<T extends Mark>(mark: T, by: Point): T {
  switch (mark.type) {
    case 'box':
    case 'hide': return { ...mark, ...plus(mark, by) };
    case 'arrow': return { ...mark, from: plus(mark.from, by), to: plus(mark.to, by) };
    case 'pen': return { ...mark, points: mark.points.map((own) => plus(own, by)) };
    default: return { ...mark, at: plus((mark as { at: Point }).at, by) };
  }
}
/** The places you can take hold of to give a mark another size. */
export function gripsOf(mark: Mark): readonly Point[] {
  if (mark.type === 'arrow') return [mark.from, mark.to];
  if (mark.type !== 'box' && mark.type !== 'hide') return [];
  const { x, y, width, height } = mark;
  return [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
}
/** The mark after one of its grips was dragged somewhere else; the opposite corner stays. */
export function resized(mark: Mark, grip: number, to: Point): Mark {
  if (mark.type === 'arrow') return grip === 0 ? { ...mark, from: to } : { ...mark, to };
  return mark.type === 'box' || mark.type === 'hide' ? { ...mark, ...boxOf(gripsOf(mark)[(grip + 2) % 4], to) } : mark;
}
/** The number in each number mark: they count in the order they were put down, also after one is taken away. */
export const numberOf = (marks: readonly Mark[], id: string): number => marks.filter(({ type }) => type === 'number').findIndex((own) => own.id === id) + 1;
/** Whether a drag was long enough to be meant. */
export const worthIt = (mark: Mark, line: number): boolean => {
  if (mark.type === 'text') return !!mark.text.trim();
  if (mark.type === 'number') return true;
  const { width, height } = boundsOf(mark, line);
  return mark.type === 'arrow' || mark.type === 'pen' ? Math.hypot(width, height) > line * 3 : width > line * 3 && height > line * 3;
};
/** A box kept inside the picture, on whole pixels. */
export function inside(box: Box, width: number, height: number): Box {
  const [x, y] = [Math.max(0, Math.round(box.x)), Math.max(0, Math.round(box.y))];
  return { x, y, width: Math.min(width - x, Math.round(box.x + box.width) - x), height: Math.min(height - y, Math.round(box.y + box.height) - y) };
}
/** The line of a pen, rounded at its corners. */
export function penPath(points: readonly Point[]): string {
  if (points.length < 3) return points.map(({ x, y }, at) => `${at ? 'L' : 'M'}${x} ${y}`).join('');
  const middles = points.slice(1, -1).map((own, at) => ({ own, to: { x: (own.x + points[at + 2].x) / 2, y: (own.y + points[at + 2].y) / 2 } }));
  return `M${points[0].x} ${points[0].y}${middles.map(({ own, to }) => `Q${own.x} ${own.y} ${to.x} ${to.y}`).join('')}`;
}
/** The two short lines at the end of an arrow. */
export function headPath(from: Point, to: Point, line: number): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const end = (turn: number) => `${to.x - Math.cos(angle + turn) * line * 6} ${to.y - Math.sin(angle + turn) * line * 6}`;
  return `M${end(0.5)}L${to.x} ${to.y}L${end(-0.5)}`;
}
