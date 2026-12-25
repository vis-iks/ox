import type { Panel, Spot } from './model';

/** Where panels go on the grid: 24 columns, and as many rows as there have to be. */
export const COLUMNS = 24;
/** The height of a row and the gap under it, in pixels. */
export const ROW = 24;
export const GAP = 8;
type Placed = Pick<Panel, 'id' | 'spot'>;

const meets = (a: Spot, b: Spot): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const bottomOf = (panels: readonly Placed[]): number => Math.max(0, ...panels.map(({ spot }) => spot.y + spot.h));
/** Keeps a panel on the grid, and large enough to see something. */
export function bounded({ x, y, w, h }: Spot): Spot {
  const wide = Math.min(COLUMNS, Math.max(3, Math.round(w)));
  return { x: Math.min(COLUMNS - wide, Math.max(0, Math.round(x))), y: Math.max(0, Math.round(y)), w: wide, h: Math.max(2, Math.round(h)) };
}
const inOrder = <T extends Placed>(panels: readonly T[], first?: string): T[] => [...panels].sort((a, b) => a.spot.y - b.spot.y || Number(b.id === first) - Number(a.id === first) || a.spot.x - b.spot.x);

/** Every panel as high as it can go. */
export function settle<T extends Placed>(panels: readonly T[], first?: string): readonly T[] {
  const done: T[] = [];
  for (const own of inOrder(panels, first)) {
    let y = own.spot.y;
    while (y > 0 && !done.some(({ spot }) => meets(spot, { ...own.spot, y: y - 1 }))) y--;
    while (done.some(({ spot }) => meets(spot, { ...own.spot, y }))) y++;
    done.push(y === own.spot.y ? own : { ...own, spot: { ...own.spot, y } });
  }
  return panels.map(({ id }) => done.find((own) => own.id === id)!);
}
/** Puts one panel somewhere. What is in its way goes down, and then everything settles. */
export function put<T extends Placed>(panels: readonly T[], id: string, to: Spot): readonly T[] {
  const spot = bounded(to);
  const moved = panels.map((own) => (own.id === id ? { ...own, spot } : own));
  const pushed = new Map<string, Spot>([[id, spot]]);
  for (const own of inOrder(moved.filter((other) => other.id !== id))) {
    let y = own.spot.y;
    let hit: Spot | undefined;
    while ((hit = [...pushed.values()].find((other) => meets(other, { ...own.spot, y })))) y = hit.y + hit.h;
    pushed.set(own.id, { ...own.spot, y });
  }
  return settle(moved.map((own) => ({ ...own, spot: pushed.get(own.id)! })), id);
}
/** The first place where something of this size fits. */
export function roomFor(panels: readonly Placed[], w: number, h: number): Spot {
  for (let y = 0; ; y++) for (let x = 0; x + w <= COLUMNS; x++) if (!panels.some(({ spot }) => meets(spot, { x, y, w, h }))) return { x, y, w, h };
}

/** A panel on the screen: itself, or one of those that a variable gives. */
export interface Shown {
  readonly key: string;
  readonly panel: Panel;
  readonly spot: Spot;
  /** The value it is for. */
  readonly of: { readonly variable: string; readonly value: string } | null;
}
/** Draws a panel that repeats once for each value, next to each other over whole lines, and moves down what is in the way. */
export function spread(panels: readonly Panel[], values: Readonly<Record<string, readonly string[]>>): readonly Shown[] {
  const all: Shown[] = [];
  /** The first line from `spot` down where nothing stands yet. */
  const free = (spot: Spot): Spot => {
    const hit = all.find((own) => meets(own.spot, spot));
    return hit ? free({ ...spot, y: hit.spot.y + hit.spot.h }) : spot;
  };
  let lower = 0;
  // From top to bottom: what grows pushes down only what comes after it.
  for (const panel of inOrder(panels)) {
    const own = panel.repeat ? values[panel.repeat] : undefined;
    const spot = { ...panel.spot, y: panel.spot.y + lower };
    if (!own || own.length < 2) {
      all.push({ key: panel.id, panel, spot: free(spot), of: own?.length ? { variable: panel.repeat!, value: own[0] } : null });
      continue;
    }
    const perRow = Math.max(1, Math.floor(COLUMNS / spot.w));
    const more = (Math.ceil(own.length / perRow) - 1) * spot.h;
    const { y } = free({ x: 0, y: spot.y, w: COLUMNS, h: spot.h + more });
    all.push(...own.map((value, at) => ({ key: at ? `${panel.id}~${value}` : panel.id, panel, spot: { ...spot, x: (at % perRow) * spot.w, y: y + Math.floor(at / perRow) * spot.h }, of: { variable: panel.repeat!, value } })));
    lower += more;
  }
  return all;
}
