/** A dot of the graph, with its place and its speed. */
export interface Body {
  readonly id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly radius: number;
  /** Held by the pointer. */
  held?: boolean;
}
export interface Forces {
  /** How hard all are drawn to the middle, 0 to 1. */
  readonly center: number;
  /** How hard two push each other away. */
  readonly repel: number;
  /** How hard a line pulls. */
  readonly pull: number;
  /** How long a line would like to be. */
  readonly distance: number;
}
export const FORCES: Forces = { center: 0.45, repel: 0.5, pull: 0.55, distance: 110 };

/** Puts new dots on a spiral, so nobody starts on top of another. The same dots always start the same. */
export function startBodies(ids: readonly { readonly id: string; readonly radius: number }[], before: ReadonlyMap<string, Body>): Body[] {
  return ids.map(({ id, radius }, at) => {
    const own = before.get(id);
    const angle = at * 2.399963;
    const far = 26 * Math.sqrt(at + 1);
    return { id, radius, x: own?.x ?? Math.cos(angle) * far, y: own?.y ?? Math.sin(angle) * far, vx: 0, vy: 0 };
  });
}

/** One step of the dots: they push each other away, lines pull them together, and the middle keeps them from drifting. `heat` goes from 1 to 0 as they come to rest. */
export function step(bodies: readonly Body[], lines: readonly (readonly [number, number])[], forces: Forces, heat: number): void {
  const push = 2400 * forces.repel;
  for (let a = 0; a < bodies.length; a++) {
    const one = bodies[a];
    for (let b = a + 1; b < bodies.length; b++) {
      const other = bodies[b];
      const dx = other.x - one.x || 0.1 * (a % 2 ? 1 : -1);
      const dy = other.y - one.y || 0.1;
      const square = dx * dx + dy * dy;
      if (square > 360_000) continue;
      let strength = (push * heat) / Math.max(square, 60);
      const near = one.radius + other.radius + 6;
      // Two that touch are pushed apart, also when the rest is nearly still.
      if (square < near * near) strength += (near - Math.sqrt(square)) * 0.02;
      one.vx -= dx * strength * 0.12;
      one.vy -= dy * strength * 0.12;
      other.vx += dx * strength * 0.12;
      other.vy += dy * strength * 0.12;
    }
  }
  const degree = new Array<number>(bodies.length).fill(0);
  for (const [a, b] of lines) {
    degree[a]++;
    degree[b]++;
  }
  for (const [a, b] of lines) {
    const [one, other] = [bodies[a], bodies[b]];
    const dx = other.x - one.x;
    const dy = other.y - one.y;
    const length = Math.hypot(dx, dy) || 1;
    // A note with many links is not dragged along by each of them.
    const strength = ((length - forces.distance) / length) * forces.pull * heat * (1 / Math.min(degree[a], degree[b]));
    const share = degree[a] / (degree[a] + degree[b]);
    one.vx += dx * strength * (1 - share);
    one.vy += dy * strength * (1 - share);
    other.vx -= dx * strength * share;
    other.vy -= dy * strength * share;
  }
  for (const body of bodies) {
    body.vx = (body.vx - body.x * forces.center * 0.05 * heat) * 0.6;
    body.vy = (body.vy - body.y * forces.center * 0.05 * heat) * 0.6;
    if (body.held) body.vx = body.vy = 0;
    body.x += body.vx;
    body.y += body.vy;
  }
}
/** The dots after so many steps, for a graph that is at rest when it opens. */
export function settle(bodies: readonly Body[], lines: readonly (readonly [number, number])[], forces: Forces, steps = 260): void {
  for (let at = 0; at < steps; at++) step(bodies, lines, forces, Math.max(0.03, 1 - at / steps));
}
