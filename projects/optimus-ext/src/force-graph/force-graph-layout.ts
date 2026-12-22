/**
 * A small force-directed layout, pure and deterministic: nodes repel each other, links pull their
 * ends to a rest length, a weak gravity keeps the drawing together, and pinned nodes stay put.
 * `layoutForces` runs a fixed number of ticks and returns positions — no timers, so the canvas
 * draws the settled result at once (nothing keeps moving on screen).
 */

/** A position in the drawing's own coordinates. */
export interface ForcePoint {
  readonly x: number;
  readonly y: number;
}

/** What `layoutForces` lays out: node ids, the links between them and what is already placed. */
export interface ForceInput {
  readonly ids: readonly string[];
  readonly links: readonly { readonly source: string; readonly target: string }[];
  /** Where nodes already are (from the last layout); new nodes start next to a neighbour. */
  readonly previous?: ReadonlyMap<string, ForcePoint>;
  /** Nodes that do not move. */
  readonly pinned?: ReadonlySet<string>;
  /** 1 lays out from scratch; lower values only settle what changed. */
  readonly energy?: number;
  readonly linkDistance?: number;
}

const REPULSION = 7000;
const SPRING = 0.06;
const GRAVITY = 0.015;
const DAMPING = 0.55;

/** A stable pseudo-random number in [0, 1) for a string, so the same graph lays out the same. */
export function hashUnit(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 4294967296;
}

/** Where each id goes: a fixed number of force ticks from the previous positions, deterministic, settled at once. */
export function layoutForces(input: ForceInput): Map<string, ForcePoint> {
  const ids = input.ids;
  const n = ids.length;
  const index = new Map(ids.map((id, i) => [id, i]));
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const vx = new Float64Array(n);
  const vy = new Float64Array(n);
  const fixed = new Uint8Array(n);
  const neighbours: number[][] = ids.map(() => []);
  const links: [number, number][] = [];
  for (const link of input.links) {
    const a = index.get(link.source);
    const b = index.get(link.target);
    if (a === undefined || b === undefined || a === b) continue;
    links.push([a, b]);
    neighbours[a].push(b);
    neighbours[b].push(a);
  }
  const previous = input.previous ?? new Map<string, ForcePoint>();
  const placed = new Uint8Array(n);
  // Known nodes keep their place; new ones go beside a placed neighbour, else on a spiral.
  ids.forEach((id, i) => {
    const known = previous.get(id);
    if (known) {
      xs[i] = known.x;
      ys[i] = known.y;
      placed[i] = 1;
    }
    if (input.pinned?.has(id) && known) fixed[i] = 1;
  });
  let spiral = 0;
  for (let pass = 0; pass < 2; pass++) {
    ids.forEach((id, i) => {
      if (placed[i]) return;
      const anchor = neighbours[i].find((j) => placed[j]);
      if (anchor === undefined && pass === 0) return;
      const angle = hashUnit(id) * Math.PI * 2;
      if (anchor !== undefined) {
        const r = 60 + hashUnit(`${id}r`) * 40;
        xs[i] = xs[anchor] + Math.cos(angle) * r;
        ys[i] = ys[anchor] + Math.sin(angle) * r;
      } else {
        const r = 40 * Math.sqrt(spiral + 1);
        const theta = spiral * 2.4;
        xs[i] = Math.cos(theta) * r;
        ys[i] = Math.sin(theta) * r;
        spiral++;
      }
      placed[i] = 1;
    });
  }

  const energy = input.energy ?? 1;
  const distance = input.linkDistance ?? 140;
  const ticks = Math.round((n > 250 ? 120 : 260) * Math.max(0.25, energy));
  for (let tick = 0; tick < ticks; tick++) {
    const alpha = energy * (1 - tick / ticks);
    // Repulsion between every pair (n is a few hundred at most on screen).
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        let dx = xs[b] - xs[a];
        let dy = ys[b] - ys[a];
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          dx = hashUnit(`${a}:${b}`) - 0.5;
          dy = hashUnit(`${b}:${a}`) - 0.5;
          d2 = dx * dx + dy * dy + 0.01;
        }
        if (d2 > 640_000) continue;
        const force = (REPULSION * alpha) / d2;
        const d = Math.sqrt(d2);
        const fx = (dx / d) * force;
        const fy = (dy / d) * force;
        vx[a] -= fx;
        vy[a] -= fy;
        vx[b] += fx;
        vy[b] += fy;
      }
    }
    for (const [a, b] of links) {
      const dx = xs[b] - xs[a];
      const dy = ys[b] - ys[a];
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const pull = ((d - distance) / d) * SPRING * alpha;
      vx[a] += dx * pull;
      vy[a] += dy * pull;
      vx[b] -= dx * pull;
      vy[b] -= dy * pull;
    }
    for (let i = 0; i < n; i++) {
      if (fixed[i]) {
        vx[i] = 0;
        vy[i] = 0;
        continue;
      }
      vx[i] -= xs[i] * GRAVITY * alpha;
      vy[i] -= ys[i] * GRAVITY * alpha;
      vx[i] *= DAMPING;
      vy[i] *= DAMPING;
      xs[i] += vx[i];
      ys[i] += vy[i];
    }
  }
  return new Map(ids.map((id, i) => [id, { x: Math.round(xs[i] * 10) / 10, y: Math.round(ys[i] * 10) / 10 }]));
}

/** How the host wants the nodes arranged: by forces, on a circle, or in layers from the most connected node. */
export type GraphLayoutKind = 'force' | 'circular' | 'hierarchical';

const RING_GAP = 44;
const LAYER_GAP = 120;
const COLUMN_GAP = 96;

/** Nodes evenly on one circle, in the order given (the host orders them, e.g. by group). */
export function layoutCircular(ids: readonly string[]): Map<string, ForcePoint> {
  const out = new Map<string, ForcePoint>();
  const radius = Math.max(120, (ids.length * RING_GAP) / (2 * Math.PI));
  ids.forEach((id, i) => {
    const angle = (i / Math.max(1, ids.length)) * 2 * Math.PI - Math.PI / 2;
    out.set(id, { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius) });
  });
  return out;
}

/**
 * Layers by distance from a root (the node with most links, or `root`), each layer a row, spread
 * evenly. Nodes the root does not reach start further layers from their own best-connected node.
 */
export function layoutLayers(ids: readonly string[], links: readonly { readonly source: string; readonly target: string }[], root?: string): Map<string, ForcePoint> {
  const next = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const link of links) {
    if (link.source === link.target || !next.has(link.source) || !next.has(link.target)) continue;
    next.get(link.source)!.push(link.target);
    next.get(link.target)!.push(link.source);
  }
  const degree = (id: string): number => next.get(id)?.length ?? 0;
  const layer = new Map<string, number>();
  const visit = (start: string, base: number): void => {
    layer.set(start, base);
    for (let queue = [start]; queue.length; ) {
      const following: string[] = [];
      for (const id of queue) {
        for (const other of next.get(id) ?? []) {
          if (layer.has(other)) continue;
          layer.set(other, (layer.get(id) ?? base) + 1);
          following.push(other);
        }
      }
      queue = following;
    }
  };
  const order = [...ids].sort((a, b) => degree(b) - degree(a));
  if (root && next.has(root)) visit(root, 0);
  for (const id of root ? order : order) if (!layer.has(id)) visit(id, Math.max(-1, ...layer.values()) + 1);
  const rows = new Map<number, string[]>();
  for (const id of ids) rows.set(layer.get(id) ?? 0, [...(rows.get(layer.get(id) ?? 0) ?? []), id]);
  const out = new Map<string, ForcePoint>();
  for (const [depth, members] of rows) {
    members.forEach((id, i) => out.set(id, { x: Math.round((i - (members.length - 1) / 2) * COLUMN_GAP), y: depth * LAYER_GAP }));
  }
  return out;
}
