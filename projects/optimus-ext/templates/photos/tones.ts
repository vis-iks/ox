import type { Edit, Frame, Tones } from './model';

const FLAT: Tones = { light: 0, contrast: 0, bright: 0, shadows: 0, warmth: 0, tint: 0, colour: 0, edges: 0 };
export const WHOLE: Frame = { x: 0, y: 0, w: 1, h: 1 };
export const UNTOUCHED: Edit = { ...FLAT, turns: 0, flip: false, lean: 0, frame: WHOLE, look: 'none' };

export const SLIDERS: readonly { readonly id: keyof Tones; readonly name: string; readonly group: 'Light' | 'Colour' }[] = [
  { id: 'light', name: 'Light', group: 'Light' }, { id: 'contrast', name: 'Contrast', group: 'Light' }, { id: 'bright', name: 'Bright parts', group: 'Light' },
  { id: 'shadows', name: 'Dark parts', group: 'Light' }, { id: 'edges', name: 'Darker edges', group: 'Light' },
  { id: 'colour', name: 'Colour', group: 'Colour' }, { id: 'warmth', name: 'Warmth', group: 'Colour' }, { id: 'tint', name: 'Tint', group: 'Colour' },
];
/** A look is a set of sliders on top of your own. */
export const LOOKS: readonly { readonly id: string; readonly name: string; readonly tones: Partial<Tones> }[] = [
  { id: 'none', name: 'Original', tones: {} },
  { id: 'lively', name: 'Lively', tones: { contrast: 18, colour: 38, light: 4 } },
  { id: 'soft', name: 'Soft', tones: { contrast: -26, shadows: 34, light: 10, colour: -12 } },
  { id: 'evening', name: 'Evening', tones: { warmth: 46, contrast: 10, tint: 8, edges: 20 } },
  { id: 'north', name: 'North', tones: { warmth: -40, contrast: 14, colour: -8 } },
  { id: 'faded', name: 'Faded', tones: { shadows: 60, contrast: -34, colour: -28, warmth: 14 } },
  { id: 'deep', name: 'Deep', tones: { contrast: 40, shadows: -22, colour: 12, edges: 34 } },
  { id: 'grey', name: 'Black and white', tones: { colour: -100, contrast: 12 } },
  { id: 'ink', name: 'Ink', tones: { colour: -100, contrast: 58, edges: 24 } },
  { id: 'old', name: 'Old print', tones: { colour: -68, warmth: 58, shadows: 30, contrast: -8, edges: 30 } },
];

const limit = (value: number, most = 100): number => Math.min(most, Math.max(-most, value));
/** The sliders together with the look. */
export function tonesOf(edit: Edit): Tones {
  const look = LOOKS.find(({ id }) => id === edit.look)?.tones ?? {};
  return Object.fromEntries(SLIDERS.map(({ id }) => [id, limit(edit[id] + (look[id] ?? 0))])) as unknown as Tones;
}
export const isTouched = (edit: Edit | undefined): edit is Edit => !!edit && JSON.stringify(edit) !== JSON.stringify(UNTOUCHED);

/** How dark and light parts come out, from black to white in nine steps, as an SVG filter wants it. */
export function curveOf({ light, contrast, bright, shadows }: Tones): string {
  return Array.from({ length: 9 }, (_, at) => {
    const own = at / 8;
    const lifted = own ** (1 / (1 + (light / 100) * (light > 0 ? 0.9 : 0.55)));
    const steep = 0.5 + (lifted - 0.5) * (1 + (contrast / 100) * (contrast > 0 ? 0.9 : 0.6));
    const value = steep + (shadows / 100) * 0.24 * (1 - own) ** 2 + (bright / 100) * 0.24 * own ** 2;
    return Math.min(1, Math.max(0, value)).toFixed(3);
  }).join(' ');
}
/** More or less colour, warmer or colder, greener or redder: the twenty numbers of a colour matrix. */
export function matrixOf({ colour, warmth, tint }: Tones): string {
  const s = 1 + (colour / 100) * (colour > 0 ? 0.9 : 1);
  const [red, green, blue] = [1 + warmth * 0.0022 + tint * 0.0008, 1 - tint * 0.0016, 1 - warmth * 0.0028 + tint * 0.0008];
  const row = (own: number, gain: number): string => [0.2126, 0.7152, 0.0722].map((part, at) => ((part * (1 - s) + (at === own ? s : 0)) * gain).toFixed(4)).join(' ');
  return `${row(0, red)} 0 0 ${row(1, green)} 0 0 ${row(2, blue)} 0 0 0 0 0 1 0`;
}

/** The size after the quarter turns. */
export const turned = (w: number, h: number, turns: number): { readonly w: number; readonly h: number } => (turns % 2 ? { w: h, h: w } : { w, h });
/** The size of what is left after turning and cropping. */
export function sizeAfter(width: number, height: number, edit?: Edit): { readonly width: number; readonly height: number } {
  if (!edit) return { width, height };
  const { w, h } = turned(width, height, edit.turns);
  return { width: Math.max(1, Math.round(w * edit.frame.w)), height: Math.max(1, Math.round(h * edit.frame.h)) };
}
/** How a drawing of `w` by `h` is turned, flipped and levelled, as an SVG transform. Levelling zooms in, so no empty corners show. */
export function placeOf(w: number, h: number, { turns, flip, lean }: Pick<Edit, 'turns' | 'flip' | 'lean'>): string {
  const size = turned(w, h, turns);
  const angle = (Math.abs(lean) * Math.PI) / 180;
  const zoom = Math.cos(angle) + Math.sin(angle) * Math.max(size.w / size.h, size.h / size.w);
  return `translate(${size.w / 2} ${size.h / 2}) scale(${flip ? -zoom : zoom} ${zoom}) rotate(${flip ? -lean : lean}) rotate(${turns * 90}) translate(${-w / 2} ${-h / 2})`;
}
/** The other way: where a point of the original ends up, both as shares. For the boxes around faces. */
export function whereAfter(x: number, y: number, w: number, h: number, edit?: Edit): { readonly x: number; readonly y: number } {
  if (!edit) return { x, y };
  const size = turned(w, h, edit.turns);
  const lean = (edit.lean * Math.PI) / 180;
  const zoom = Math.cos(Math.abs(lean)) + Math.sin(Math.abs(lean)) * Math.max(size.w / size.h, size.h / size.w);
  let [dx, dy] = [(x - 0.5) * w, (y - 0.5) * h];
  for (let at = 0; at < edit.turns; at++) [dx, dy] = [-dy, dx];
  const angle = edit.flip ? -lean : lean;
  [dx, dy] = [(dx * Math.cos(angle) - dy * Math.sin(angle)) * zoom * (edit.flip ? -1 : 1), (dx * Math.sin(angle) + dy * Math.cos(angle)) * zoom];
  return { x: (dx / size.w + 0.5 - edit.frame.x) / edit.frame.w, y: (dy / size.h + 0.5 - edit.frame.y) / edit.frame.h };
}
