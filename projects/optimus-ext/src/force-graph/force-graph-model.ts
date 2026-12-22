import type { Bounds } from 'optimus-ext/pan-zoom';
import type { ForcePoint } from './force-graph-layout';

/** A node on the canvas: its caption and the group (a label) that colours it. */
export interface ForceGraphNode {
  readonly id: string;
  readonly caption: string;
  readonly group: string;
  /** Extra words for screen readers (the other labels, a key property). */
  readonly detail?: string;
  /** A 24×24 SVG path drawn inside the node, so the type shows without relying on colour. */
  readonly iconPath?: string;
  /** Scales the node (0.6 to 2, default 1): a host maps a measure such as the number of links onto it. */
  readonly size?: number;
}

/** A directed link (a relationship) and its text (the type). */
export interface ForceGraphLink {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label: string;
}

/** Nodes and links to emphasise (a path); everything else is dimmed while it is set. */
export interface ForceGraphHighlight {
  readonly nodes: readonly string[];
  readonly links: readonly string[];
}

/** Category colours for groups, in order; they encode data (a node's label), not decoration. */
export const FORCE_GRAPH_COLORS: readonly string[] = [
  'var(--p-blue-500)',
  'var(--p-emerald-500)',
  'var(--p-amber-500)',
  'var(--p-violet-500)',
  'var(--p-rose-500)',
  'var(--p-cyan-500)',
  'var(--p-orange-500)',
  'var(--p-teal-500)',
  'var(--p-indigo-500)',
  'var(--p-lime-600)',
  'var(--p-pink-500)',
  'var(--p-sky-600)',
];

/** A node's base radius in drawing units. */
export const NODE_RADIUS = 18;
/** Captions longer than this are cut with an ellipsis. */
export const CAPTION_CHARS = 18;
/** Movement under this many pixels is a click, not a drag. */
export const NODE_DRAG_THRESHOLD = 4;

/** A node's own radius: the base one times its `size`, held between 0.6 and 2. */
export function nodeRadius(node: ForceGraphNode): number {
  return NODE_RADIUS * Math.min(2, Math.max(0.6, node.size ?? 1));
}

/** A caption cut to `CAPTION_CHARS` with an ellipsis. */
export function shortCaption(caption: string): string {
  return caption.length > CAPTION_CHARS ? `${caption.slice(0, CAPTION_CHARS - 1)}…` : caption;
}

/** One group of the legend: its colour, how many nodes it has and whether the viewer hid it. */
export interface ForceGroup {
  readonly group: string;
  /** A CSS colour. */
  readonly tone: string;
  readonly count: number;
  readonly hidden: boolean;
}

/**
 * The groups of `nodes` in colour order: `order` first (stable colours across results), the others
 * in order of appearance, each with the next colour of `colors`.
 */
export function groupsOf(nodes: readonly ForceGraphNode[], order: readonly string[], hiddenGroups: readonly string[], colors: readonly string[] = FORCE_GRAPH_COLORS): readonly ForceGroup[] {
  const sequence = [...order];
  const counts = new Map<string, number>();
  for (const node of nodes) {
    counts.set(node.group, (counts.get(node.group) ?? 0) + 1);
    if (!sequence.includes(node.group)) sequence.push(node.group);
  }
  const hidden = new Set(hiddenGroups);
  return sequence
    .map((group, index) => ({ group, tone: colors.length ? colors[index % colors.length] : 'var(--p-text-muted-color)', count: counts.get(group) ?? 0, hidden: hidden.has(group) }))
    .filter((entry) => entry.count > 0);
}

/** A link with its path drawn: `d`, the SVG path, and `at`, where its label sits. */
export interface LinkShape {
  readonly d: string;
  readonly at: ForcePoint;
}

/** The SVG path of a link from `a` to `b`, the `index`-th of `count` between the same two nodes. */
export function linkGeometry(a: ForcePoint, b: ForcePoint, index: number, count: number, forward: boolean): LinkShape {
  if (a.x === b.x && a.y === b.y) {
    // A self-loop: a small arc above the node.
    const r = NODE_RADIUS + 10 + index * 8;
    return { d: `M ${a.x - 8} ${a.y - NODE_RADIUS + 2} C ${a.x - r} ${a.y - NODE_RADIUS - r} ${a.x + r} ${a.y - NODE_RADIUS - r} ${a.x + 8} ${a.y - NODE_RADIUS + 2}`, at: { x: a.x, y: a.y - NODE_RADIUS - r * 0.75 } };
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;
  // Offsets alternate either side; the sign is fixed per pair direction so A→B and B→A separate.
  const offset = count > 1 ? (index - (count - 1) / 2) * 34 * (forward ? 1 : -1) : 0;
  const mx = (a.x + b.x) / 2 - uy * offset;
  const my = (a.y + b.y) / 2 + ux * offset;
  const start = towards(a, offset ? { x: mx, y: my } : b, NODE_RADIUS);
  const end = towards(b, offset ? { x: mx, y: my } : a, NODE_RADIUS + 2);
  if (!offset) return { d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`, at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  // The curve's midpoint (t = 0.5 of a quadratic) is halfway between the chord's middle and the control point.
  return { d: `M ${start.x} ${start.y} Q ${mx} ${my} ${end.x} ${end.y}`, at: { x: ((a.x + b.x) / 2 + mx) / 2, y: ((a.y + b.y) / 2 + my) / 2 } };
}

function towards(from: ForcePoint, to: ForcePoint, distance: number): ForcePoint {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: Math.round((from.x + (dx / length) * distance) * 10) / 10, y: Math.round((from.y + (dy / length) * distance) * 10) / 10 };
}

/** The shape of every link of `links` between the placed nodes: parallel links between the same two nodes curve apart. */
export function linkShapes(links: readonly ForceGraphLink[], at: ReadonlyMap<string, ForcePoint>): ReadonlyMap<string, LinkShape> {
  const pairs = new Map<string, ForceGraphLink[]>();
  const keyOf = (link: ForceGraphLink): string => [link.source, link.target].sort().join('\u0000');
  for (const link of links) pairs.set(keyOf(link), [...(pairs.get(keyOf(link)) ?? []), link]);
  const out = new Map<string, LinkShape>();
  for (const link of links) {
    const a = at.get(link.source);
    const b = at.get(link.target);
    if (!a || !b) continue;
    const siblings = pairs.get(keyOf(link)) ?? [link];
    out.set(link.id, linkGeometry(a, b, siblings.indexOf(link), siblings.length, link.source < link.target));
  }
  return out;
}

/** The world rectangle around all positions, padded so captions and the viewer's first fit have room. */
export function contentBounds(points: Iterable<ForcePoint>, padding = NODE_RADIUS + 28): Bounds | null {
  const all = [...points];
  if (!all.length) return null;
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const x = Math.min(...xs) - padding;
  const y = Math.min(...ys) - padding;
  return { x, y, width: Math.max(...xs) + padding - x, height: Math.max(...ys) + padding - y };
}

/** The key of an arrow press. */
export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

/** The node nearest to `from` in the direction of an arrow key among `candidates` (ids), or `null` when nothing lies that way. */
export function nearestNode(from: ForcePoint, key: ArrowKey, candidates: readonly string[], at: ReadonlyMap<string, ForcePoint>, exclude: string): string | null {
  let best: string | null = null;
  let bestScore = Infinity;
  for (const id of candidates) {
    const point = at.get(id);
    if (!point || id === exclude) continue;
    const dx = point.x - from.x;
    const dy = point.y - from.y;
    const along = key === 'ArrowRight' ? dx : key === 'ArrowLeft' ? -dx : key === 'ArrowDown' ? dy : -dy;
    const across = key === 'ArrowRight' || key === 'ArrowLeft' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 0) continue;
    const score = along + across * 2;
    if (score < bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}
