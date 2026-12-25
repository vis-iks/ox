/** What every drawn picture is made with: a dice, colours and a few shapes. */

/** Throws the same numbers again for the same seed, so a picture looks the same each time it is drawn. */
export class Dice {
  constructor(private state: number) {}

  /** From 0 up to 1. */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  }
  between(from: number, to: number): number {
    return from + (to - from) * this.next();
  }
  /** A whole number, both ends included. */
  whole(from: number, to: number): number {
    return Math.floor(this.between(from, to + 1));
  }
  chance(share: number): boolean {
    return this.next() < share;
  }
  pick<T>(all: readonly T[]): T {
    return all[Math.floor(this.next() * all.length)];
  }
}

export type Colour = readonly [number, number, number];
const known = new Map<string, Colour>();
/** `#336699` as three numbers. */
export function rgb(hex: string): Colour {
  if (!known.has(hex)) known.set(hex, [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Colour);
  return known.get(hex)!;
}
const limit = (value: number, low = 0, high = 255): number => Math.min(high, Math.max(low, value));
export const hex = (colour: Colour): string => `#${colour.map((part) => limit(Math.round(part)).toString(16).padStart(2, '0')).join('')}`;
/** From `a` at 0 to `b` at 1. */
export const mix = (a: Colour, b: Colour, share: number): Colour => [0, 1, 2].map((at) => a[at] + (b[at] - a[at]) * limit(share, 0, 1)) as unknown as Colour;
export const times = (colour: Colour, by: Colour | number): Colour => [0, 1, 2].map((at) => limit(colour[at] * (typeof by === 'number' ? by : by[at]))) as unknown as Colour;
export const WHITE: Colour = [255, 255, 255];

/** A number as short as a picture needs it. */
export const n = (value: number): string => String(Math.round(value * 10) / 10);
export const range = (many: number): readonly number[] => Array.from({ length: Math.max(0, Math.round(many)) }, (_, at) => at);
export const each = (many: number, draw: (at: number) => string): string => range(many).map(draw).join('');

export const rect = (x: number, y: number, w: number, h: number, fill: string, more = ''): string => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" fill="${fill}" ${more}/>`;
export const disc = (x: number, y: number, r: number, fill: string, more = ''): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.max(0, r))}" fill="${fill}" ${more}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(Math.max(0, rx))}" ry="${n(Math.max(0, ry))}" fill="${fill}" ${more}/>`;
export const shape = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, stroke: string, width: number, more = ''): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const group = (inside: string, more = ''): string => `<g ${more}>${inside}</g>`;
export const moved = (x: number, y: number, scale: number, inside: string, turn = 0): string => `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${scale === 1 ? '' : ` scale(${Math.round(scale * 1000) / 1000})`}">${inside}</g>`;

export type Point = readonly [number, number];
export const poly = (points: readonly Point[]): string => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
/** A soft line through points. */
export function curve(points: readonly Point[]): string {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let at = 1; at < points.length - 1; at++) {
    const [x, y] = points[at];
    const [nextX, nextY] = points[at + 1];
    d += `Q${n(x)} ${n(y)} ${n((x + nextX) / 2)} ${n((y + nextY) / 2)}`;
  }
  const [x, y] = points[points.length - 1];
  return `${d}L${n(x)} ${n(y)}`;
}
/** A line of hills from left to right, closed at the bottom. `rough` makes it a ridge of rock. */
export function hills(dice: Dice, w: number, bottom: number, y: number, tall: number, rough = 0, parts = 6): { readonly d: string; readonly points: readonly Point[] } {
  const start = dice.between(0, 9);
  const points: Point[] = [];
  const steps = Math.round(parts * (rough ? 5 : 3));
  for (let at = 0; at <= steps; at++) {
    const far = (at / steps) * parts;
    const wave = Math.sin(start + far * 1.3) * 0.5 + Math.sin(start * 2.1 + far * 0.6) * 0.5;
    points.push([(at / steps) * w, y - tall * (0.5 + wave * 0.5) - (rough ? dice.between(-rough, rough) * tall : 0)]);
  }
  const top = rough ? `M${points.map(([x, up]) => `${n(x)} ${n(up)}`).join('L')}` : curve(points);
  return { d: `${top}L${n(w)} ${n(bottom)}L0 ${n(bottom)}Z`, points };
}

let made = 0;
/** A name nobody else in the same picture has. */
const fresh = (): string => `a${(made = (made + 1) % 100_000)}`;
/** A gradient, and the address to fill with it. */
export function fade(stops: readonly (readonly [number, string, number?])[], how: { readonly round?: boolean; readonly at?: string } = {}): { readonly def: string; readonly url: string } {
  const id = fresh();
  const inside = stops.map(([at, colour, clear]) => `<stop offset="${Math.round(at * 100) / 100}" stop-color="${colour}"${clear === undefined ? '' : ` stop-opacity="${Math.round(clear * 100) / 100}"`}/>`).join('');
  const kind = how.round ? 'radialGradient' : 'linearGradient';
  return { def: `<${kind} id="${id}" ${how.at ?? (how.round ? '' : 'x2="0" y2="1"')}>${inside}</${kind}>`, url: `url(#${id})` };
}
/** A drawing that is there twice, such as houses and the same houses in the water, without the weight. */
export function twice(drawing: string): { readonly first: string; readonly again: (more: string) => string } {
  const id = fresh();
  return { first: `<g id="${id}">${drawing}</g>`, again: (more) => `<use href="#${id}" ${more}/>` };
}
/** Something soft: out of focus, a glow. */
export function soft(inside: string, by: number): string {
  const id = fresh();
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n(by)}"/></filter><g filter="url(#${id})">${inside}</g>`;
}
/** Only what is inside the shape shows. */
export function inside(d: string, drawing: string): string {
  const id = fresh();
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${drawing}</g>`;
}
