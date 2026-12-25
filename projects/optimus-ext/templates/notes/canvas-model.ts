import type { Arrow, CanvasFile, Card, CardColor, CardSide } from './canvas-file';

export interface Point { readonly x: number; readonly y: number }
export interface Rect extends Point { readonly width: number; readonly height: number }
export const SIDES: readonly CardSide[] = ['top', 'right', 'bottom', 'left'];
/** The six colours of the format, in hues of the theme. */
export const CARD_COLORS: readonly { readonly value: CardColor; readonly hue: string; readonly label: string }[] = [
  { value: '1', hue: 'red', label: 'Red' },
  { value: '2', hue: 'orange', label: 'Orange' },
  { value: '3', hue: 'yellow', label: 'Yellow' },
  { value: '4', hue: 'green', label: 'Green' },
  { value: '5', hue: 'cyan', label: 'Cyan' },
  { value: '6', hue: 'violet', label: 'Violet' },
];
export const hueOf = (color?: CardColor): string | null => (color ? `var(--p-${CARD_COLORS.find(({ value }) => value === color)?.hue ?? 'slate'}-500)` : null);
/** Cards line up on a grid that is this wide. */
const GRID = 10;
export const onGrid = (value: number): number => Math.round(value / GRID) * GRID;
export const SMALLEST = { width: 120, height: 60 };

/** The middle of a side. */
export function pointAt({ x, y, width, height }: Rect, side: CardSide): Point {
  if (side === 'top') return { x: x + width / 2, y };
  if (side === 'bottom') return { x: x + width / 2, y: y + height };
  return { x: side === 'left' ? x : x + width, y: y + height / 2 };
}
const OUT: Readonly<Record<CardSide, readonly [number, number]>> = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };
export const across = (side: CardSide): CardSide => ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[side];
/** A line that leaves its card straight, bends, and comes in straight. */
export function curve(from: Point, fromSide: CardSide, to: Point, toSide: CardSide): { readonly path: string; readonly middle: Point } {
  const far = Math.max(30, Math.min(160, Math.hypot(to.x - from.x, to.y - from.y) / 2));
  const one = { x: from.x + OUT[fromSide][0] * far, y: from.y + OUT[fromSide][1] * far };
  const two = { x: to.x + OUT[toSide][0] * far, y: to.y + OUT[toSide][1] * far };
  return { path: `M${from.x} ${from.y} C${one.x} ${one.y} ${two.x} ${two.y} ${to.x} ${to.y}`, middle: { x: (from.x + to.x + 3 * (one.x + two.x)) / 8, y: (from.y + to.y + 3 * (one.y + two.y)) / 8 } };
}
/** The side of a card that is nearest to a point. */
export function nearestSide(card: Rect, point: Point): CardSide {
  const far = (side: CardSide) => Math.hypot(pointAt(card, side).x - point.x, pointAt(card, side).y - point.y);
  return [...SIDES].sort((a, b) => far(a) - far(b))[0];
}
export const contains = (outer: Rect, inner: Rect): boolean => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
/** The top card at a point; a group only when no card is there. */
export function cardAt({ nodes }: CanvasFile, { x, y }: Point): Card | undefined {
  const here = nodes.filter((card) => x >= card.x && y >= card.y && x <= card.x + card.width && y <= card.y + card.height);
  return here.filter(({ type }) => type !== 'group').at(-1) ?? here.at(-1);
}

/** The picked cards and everything that lies in a picked group. */
export function carried({ nodes }: CanvasFile, picked: ReadonlySet<string>): ReadonlySet<string> {
  const groups = nodes.filter(({ id, type }) => type === 'group' && picked.has(id));
  return new Set([...picked, ...nodes.filter((card) => groups.some((group) => group.id !== card.id && contains(group, card))).map(({ id }) => id)]);
}
export function moveCards(canvas: CanvasFile, ids: ReadonlySet<string>, dx: number, dy: number): CanvasFile {
  return { ...canvas, nodes: canvas.nodes.map((card) => (ids.has(card.id) ? { ...card, x: onGrid(card.x + dx), y: onGrid(card.y + dy) } : card)) };
}
/** Makes a card bigger or smaller from one of its edges or corners: `right`, or `bottom right`. */
export function resizeCard(canvas: CanvasFile, id: string, edges: string, dx: number, dy: number): CanvasFile {
  return changeCard(canvas, id, (card) => {
    const width = Math.max(SMALLEST.width, onGrid(card.width + (edges.includes('right') ? dx : 0)));
    const height = Math.max(SMALLEST.height, onGrid(card.height + (edges.includes('bottom') ? dy : 0)));
    return { ...card, width, height };
  });
}
export const changeCard = (canvas: CanvasFile, id: string, how: (card: Card) => Card): CanvasFile => ({ ...canvas, nodes: canvas.nodes.map((card) => (card.id === id ? how(card) : card)) });
export const changeArrow = (canvas: CanvasFile, id: string, more: Partial<Arrow>): CanvasFile => ({ ...canvas, edges: canvas.edges.map((arrow) => (arrow.id === id ? { ...arrow, ...more } : arrow)) });
/** A group lies under the cards, so it goes in front in the list. */
export const addCard = (canvas: CanvasFile, card: Card): CanvasFile => ({ ...canvas, nodes: card.type === 'group' ? [card, ...canvas.nodes] : [...canvas.nodes, card] });
/** Takes cards and arrows away; an arrow does not stay without its cards. */
export function removeAll({ nodes, edges }: CanvasFile, ids: ReadonlySet<string>): CanvasFile {
  return { nodes: nodes.filter(({ id }) => !ids.has(id)), edges: edges.filter(({ id, fromNode, toNode }) => !ids.has(id) && !ids.has(fromNode) && !ids.has(toNode)) };
}
export function boundsOf(cards: readonly Rect[], room = 0): Rect {
  if (!cards.length) return { x: 0, y: 0, width: 600, height: 400 };
  const [x, y] = [Math.min(...cards.map((card) => card.x)) - room, Math.min(...cards.map((card) => card.y)) - room];
  return { x, y, width: Math.max(...cards.map((card) => card.x + card.width)) + room - x, height: Math.max(...cards.map((card) => card.y + card.height)) + room - y };
}
/** Free room for a new card near the middle of what shows: beside what is there already. */
export function freePlace(canvas: CanvasFile, middle: Point, size: { readonly width: number; readonly height: number }): Point {
  let place = { x: onGrid(middle.x - size.width / 2), y: onGrid(middle.y - size.height / 2) };
  const cards = canvas.nodes.filter(({ type }) => type !== 'group');
  const hits = () => cards.find((card) => place.x < card.x + card.width + 20 && place.x + size.width + 20 > card.x && place.y < card.y + card.height + 20 && place.y + size.height + 20 > card.y);
  for (let card = hits(), tries = 0; card && tries < 60; card = hits(), tries++) place = { x: place.x, y: onGrid(card.y + card.height + 30) };
  return place;
}
